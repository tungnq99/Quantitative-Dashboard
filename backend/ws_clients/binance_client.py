import asyncio
import json
import logging
import websockets

logger = logging.getLogger(__name__)

SYMBOLS = ["btcusdt", "ethusdt", "bnbusdt", "solusdt"]
BINANCE_WS_URL = f"wss://stream.binance.com/stream?streams=" + "/".join(
    [f"{s}@miniTicker" for s in SYMBOLS]
)

SYMBOL_MAP = {
    "BTCUSDT": {"name": "Bitcoin", "category": "crypto"},
    "ETHUSDT": {"name": "Ethereum", "category": "crypto"},
    "BNBUSDT": {"name": "BNB", "category": "crypto"},
    "SOLUSDT": {"name": "Solana", "category": "crypto"},
}


class BinanceWSClient:
    def __init__(self, on_price_update):
        self.on_price_update = on_price_update
        self.running = False
        self.max_retries = 5
        self.backoff = 2

    async def connect(self):
        self.running = True
        retries = 0
        delay = self.backoff

        while self.running and retries < self.max_retries:
            try:
                logger.info("Connecting to Binance WebSocket...")
                async with websockets.connect(BINANCE_WS_URL) as ws:
                    logger.info("✅ Binance WS connected")
                    retries = 0
                    delay = self.backoff
                    async for raw in ws:
                        if not self.running:
                            break
                        data = json.loads(raw)
                        ticker = data.get("data", {})
                        symbol = ticker.get("s", "")
                        if symbol in SYMBOL_MAP:
                            price_data = {
                                "symbol": symbol,
                                "name": SYMBOL_MAP[symbol]["name"],
                                "category": SYMBOL_MAP[symbol]["category"],
                                "price": float(ticker.get("c", 0)),
                                "open": float(ticker.get("o", 0)),
                                "high": float(ticker.get("h", 0)),
                                "low": float(ticker.get("l", 0)),
                                "volume": float(ticker.get("v", 0)),
                                "change_pct": (
                                    (float(ticker.get("c", 0)) - float(ticker.get("o", 0)))
                                    / float(ticker.get("o", 1))
                                )
                                * 100,
                                "timestamp": ticker.get("E", 0),
                            }
                            await self.on_price_update(price_data)
            except Exception as e:
                retries += 1
                logger.warning(f"Binance WS error (retry {retries}/{self.max_retries}): {e}")
                if retries < self.max_retries:
                    await asyncio.sleep(delay)
                    delay = min(delay * 2, 60)

        logger.error("Binance WS max retries reached. Giving up.")

    def stop(self):
        self.running = False
