import asyncio
import json
import logging
import os
import websockets

logger = logging.getLogger(__name__)

FINNHUB_SYMBOLS = {
    "OANDA:XAU_USD": {"symbol": "XAUUSD", "name": "Gold", "category": "metals"},
    "OANDA:XAG_USD": {"symbol": "XAGUSD", "name": "Silver", "category": "metals"},
    "ETF:SPY": {"symbol": "SPY", "name": "S&P 500 ETF", "category": "indices"},
    "ETF:QQQ": {"symbol": "QQQ", "name": "Nasdaq 100 ETF", "category": "indices"},
}

# Fallback snapshot (updated on last known trade price)
_last_known: dict = {}


class FinnhubWSClient:
    def __init__(self, on_price_update, api_key: str):
        self.on_price_update = on_price_update
        self.api_key = api_key
        self.running = False
        self.max_retries = 5
        self.backoff = 2

    async def connect(self):
        self.running = True
        retries = 0
        delay = self.backoff
        url = f"wss://ws.finnhub.io?token={self.api_key}"

        while self.running and retries < self.max_retries:
            try:
                logger.info("Connecting to Finnhub WebSocket...")
                async with websockets.connect(url) as ws:
                    logger.info("✅ Finnhub WS connected")
                    for fh_symbol in FINNHUB_SYMBOLS:
                        await ws.send(json.dumps({"type": "subscribe", "symbol": fh_symbol}))

                    retries = 0
                    delay = self.backoff

                    async for raw in ws:
                        if not self.running:
                            break
                        msg = json.loads(raw)
                        if msg.get("type") == "trade":
                            for trade in msg.get("data", []):
                                fh_symbol = trade.get("s")
                                meta = FINNHUB_SYMBOLS.get(fh_symbol)
                                if not meta:
                                    continue
                                price = float(trade.get("p", 0))
                                sym = meta["symbol"]
                                prev_price = _last_known.get(sym, {}).get("price", price)
                                open_price = _last_known.get(sym, {}).get("open", price)
                                change_pct = ((price - open_price) / open_price) * 100 if open_price else 0
                                price_data = {
                                    "symbol": sym,
                                    "name": meta["name"],
                                    "category": meta["category"],
                                    "price": price,
                                    "open": open_price,
                                    "high": max(price, _last_known.get(sym, {}).get("high", price)),
                                    "low": min(price, _last_known.get(sym, {}).get("low", price)),
                                    "volume": float(trade.get("v", 0)),
                                    "change_pct": change_pct,
                                    "timestamp": trade.get("t", 0),
                                }
                                _last_known[sym] = price_data
                                await self.on_price_update(price_data)
            except Exception as e:
                retries += 1
                logger.warning(f"Finnhub WS error (retry {retries}/{self.max_retries}): {e}")
                if retries < self.max_retries:
                    await asyncio.sleep(delay)
                    delay = min(delay * 2, 60)

        logger.error("Finnhub WS max retries reached. Giving up.")

    def stop(self):
        self.running = False
