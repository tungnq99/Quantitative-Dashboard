import asyncio
import logging
import os
import time
from contextlib import asynccontextmanager

import httpx
import socketio
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from ws_clients.binance_client import BinanceWSClient
from ws_clients.finnhub_client import FinnhubWSClient
from signal_processor import SignalProcessor

load_dotenv()
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

# ─── In-memory state ───────────────────────────────────────────────────────
prices: dict[str, dict] = {}
candles_cache: dict[str, list] = {}  # Store 300 candles per symbol for signals
latest_signals: dict[str, dict] = {}
history_cache: dict[str, list] = {}

# ─── Socket.io setup ───────────────────────────────────────────────────────
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
    logger=False,
    engineio_logger=False,
)


async def on_price_update(data: dict):
    """Callback used by both WS clients to push new ticks."""
    symbol = data["symbol"]
    prices[symbol] = data
    
    # 1. Update the local candle cache (1m timeframe for signals)
    timestamp = data["timestamp"]
    price = data["price"]
    candle_time = (timestamp // 60000) * 60 # Start of the minute in seconds
    
    cache = candles_cache.get(symbol, [])
    if cache:
        last = cache[-1]
        if last["time"] == candle_time:
            # Update current candle
            last["close"] = price
            last["high"] = max(last["high"], price)
            last["low"] = min(last["low"], price)
        else:
            # New candle
            cache.append({
                "time": candle_time,
                "open": price, "high": price, "low": price, "close": price, "volume": 0
            })
            if len(cache) > 300: cache.pop(0)
    else:
        # Initial candle
        candles_cache[symbol] = [{
            "time": candle_time,
            "open": price, "high": price, "low": price, "close": price, "volume": 0
        }]

    # 2. Calculate and broadcast signals (throttle if needed, but 10 assets is fine)
    metrics = SignalProcessor.calculate_metrics(candles_cache[symbol])
    if metrics:
        latest_signals[symbol] = metrics
        await sio.emit("signal_update", {"symbol": symbol, "metrics": metrics})

    # 3. Broadcast price to UI
    await sio.emit("price_update", data)


@sio.event
async def connect(sid, environ, auth):
    logger.info(f"Client connected: {sid}")
    if prices:
        await sio.emit("initial_prices", prices, to=sid)
    if latest_signals:
        await sio.emit("initial_signals", latest_signals, to=sid)


@sio.event
async def disconnect(sid):
    logger.info(f"Client disconnected: {sid}")


# ─── Lifespan — start WS clients ───────────────────────────────────────────
binance_client = BinanceWSClient(on_price_update)
finnhub_client = FinnhubWSClient(
    on_price_update, api_key=os.getenv("FINNHUB_API_KEY", "")
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Pre-populate history for signals on startup
    symbols = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XAUUSD", "XAGUSD", "SPY", "QQQ"]
    logger.info("Pre-populating candle cache for signals...")
    for s in symbols:
        try:
            # We call our own history logic (reusing it as a function)
            hist = await get_history(s, "1m")
            candles_cache[s] = hist[-300:] if len(hist) > 300 else hist
            logger.info(f"Cached {len(candles_cache[s])} candles for {s}")
        except Exception as e:
            logger.error(f"Failed to pre-populate {s}: {e}")

    tasks = []
    tasks.append(asyncio.create_task(binance_client.connect()))
    api_key = os.getenv("FINNHUB_API_KEY", "")
    if api_key and api_key != "your_finnhub_api_key_here":
        tasks.append(asyncio.create_task(finnhub_client.connect()))
    else:
        logger.warning("⚠️  FINNHUB_API_KEY not set — skipping Finnhub WS")
    yield
    binance_client.stop()
    finnhub_client.stop()
    for t in tasks:
        t.cancel()


# ─── FastAPI app ────────────────────────────────────────────────────────────
api_app = FastAPI(title="QuantDash API", lifespan=lifespan)

api_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@api_app.get("/api/prices")
async def get_prices():
    """Snapshot of the latest price for every tracked asset."""
    return prices


@api_app.get("/api/history")
async def get_history(symbol: str, resolution: str = "1m"):
    """Fetch recent historical candles for a symbol (max 500).
    Support resolution: 1m, 5m, 15m, 1h, 1d
    """
    candles = []
    
    # Map to Finnhub resolutions
    finnhub_res_map = {
        "1m": "1",
        "5m": "5",
        "15m": "15",
        "1h": "60",
        "1d": "D"
    }
    
    # Map to minutes for Finnhub start_time calculation
    res_minutes_map = {
        "1m": 1,
        "5m": 5,
        "15m": 15,
        "1h": 60,
        "1d": 1440
    }
    
    if resolution not in finnhub_res_map:
        resolution = "1m"

    async with httpx.AsyncClient() as client:
        try:
            # Crypto (Binance) or Gold (PAXG)
            if symbol.endswith("USDT") or symbol == "XAUUSD":
                binance_symbol = "PAXGUSDT" if symbol == "XAUUSD" else symbol
                res = await client.get(
                    "https://api.binance.com/api/v3/klines",
                    params={"symbol": binance_symbol, "interval": resolution, "limit": 500}
                )
                res.raise_for_status()
                data = res.json()
                for kline in data:
                    candles.append({
                        "time": int(kline[0]) // 1000,
                        "open": float(kline[1]),
                        "high": float(kline[2]),
                        "low": float(kline[3]),
                        "close": float(kline[4]),
                        "volume": float(kline[5])
                    })
                if candles:
                    history_cache[symbol] = candles.copy()
            # Metals/Indices (Finnhub)
            else:
                api_key = os.getenv("FINNHUB_API_KEY", "")
                if not api_key:
                    raise HTTPException(status_code=500, detail="FINNHUB_API_KEY missing")
                
                # Calculate from and to (unix timestamps in seconds)
                end_time = int(time.time())
                minutes_back = res_minutes_map[resolution] * 300
                start_time = end_time - (minutes_back * 60)
                fh_res = finnhub_res_map[resolution]
                
                # Map symbol to endpoint
                fh_symbol = symbol
                endpoint_type = "stock"
                
                if "XAU" in symbol or "XAG" in symbol:
                    # Finnhub FREE tier often restricts history for OANDA FX pairs (403).
                    # A smart work-around is using highly liquid ETFs like GLD (Gold) and SLV (Silver)
                    # which track the spot price very closely and are available on Stock/Candle free API.
                    fh_symbol = "GLD" if "XAU" in symbol else "SLV"
                    endpoint_type = "stock"
                elif symbol in ["SPY", "QQQ"]:
                    fh_symbol = symbol
                    endpoint_type = "stock"
                
                endpoint_url = f"https://finnhub.io/api/v1/{endpoint_type}/candle"
                
                res = await client.get(
                    endpoint_url,
                    params={
                        "symbol": fh_symbol,
                        "resolution": fh_res,
                        "from": start_time,
                        "to": end_time,
                        "token": api_key
                    }
                )
                
                if res.status_code != 200:
                    logger.warning(f"Finnhub API error for {symbol}: {res.text}")
                    cached = history_cache.get(symbol)
                    if cached:
                        logger.info(f"Returning cached history for {symbol} after Finnhub error")
                        return cached
                    return []
                
                data = res.json()
                if data.get("s") == "ok":
                    for i in range(len(data.get("t", []))):
                        candles.append({
                            "time": int(data["t"][i]),
                            "open": float(data["o"][i]),
                            "high": float(data["h"][i]),
                            "low": float(data["l"][i]),
                            "close": float(data["c"][i]),
                            "volume": float(data["v"][i])
                        })
                    if candles:
                        history_cache[symbol] = candles.copy()
                else:
                    logger.warning(f"No history data for {symbol}: {data.get('s')}")

        except httpx.HTTPError as e:
            logger.error(f"HTTP error fetching history for {symbol}: {e}")
            cached = history_cache.get(symbol)
            if cached:
                logger.info(f"Returning cached history for {symbol} after HTTP error")
                return cached
            raise HTTPException(status_code=500, detail=f"Data provider error: {str(e)}")
        except Exception as e:
            logger.error(f"Error fetching history for {symbol}: {e}")
            cached = history_cache.get(symbol)
            if cached:
                logger.info(f"Returning cached history for {symbol} after exception")
                return cached
            raise HTTPException(status_code=500, detail=str(e))
                
    return candles


@api_app.get("/api/health")
async def health():
    return {"status": "ok", "assets_tracked": len(prices)}


# ─── Mount Socket.io over FastAPI (ASGI) ───────────────────────────────────
app = socketio.ASGIApp(sio, other_asgi_app=api_app)
