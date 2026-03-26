import asyncio
import httpx
import os
from dotenv import load_dotenv

load_dotenv()

async def test_history():
    symbol = "XAUUSD"
    resolution = "1m"
    api_key = os.getenv("FINNHUB_API_KEY", "")
    print(f"Testing {symbol} with API Key: {api_key[:5]}...")
    
    finnhub_res_map = {"1m": "1", "5m": "5", "15m": "15", "1h": "60", "1d": "D"}
    res_minutes_map = {"1m": 1, "5m": 5, "15m": 15, "1h": 60, "1d": 1440}
    
    async with httpx.AsyncClient() as client:
        fh_symbol = "GLD" if "XAU" in symbol else "SLV"
        import time
        end_time = int(time.time())
        minutes_back = res_minutes_map[resolution] * 300
        start_time = end_time - (minutes_back * 60)
        fh_res = finnhub_res_map[resolution]
        
        url = f"https://finnhub.io/api/v1/stock/candle"
        params = {
            "symbol": fh_symbol,
            "resolution": fh_res,
            "from": start_time,
            "to": end_time,
            "token": api_key
        }
        print(f"Requesting: {url} with {params}")
        res = await client.get(url, params=params)
        print(f"Status: {res.status_code}")
        print(f"Response: {res.text}")

if __name__ == "__main__":
    asyncio.run(test_history())
