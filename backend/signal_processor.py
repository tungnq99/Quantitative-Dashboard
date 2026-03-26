import logging
import math
import statistics

logger = logging.getLogger(__name__)

class SignalProcessor:
    @staticmethod
    def calculate_metrics(candles):
        """
        Pure Python implementation (No pandas/numpy needed)
        Input: list of candles [{time, open, high, low, close, volume}]
        Output: dict with RSI, Trend, Z-Score
        """
        if not candles or len(candles) < 20:
            return None
            
        try:
            # Extract closing prices
            closes = [float(c['close']) for c in candles]
            
            # 1. RSI (14) - Wilder's smoothing
            def calculate_rsi(prices, period=14):
                if len(prices) < period + 1: return 50
                gains = []
                losses = []
                for i in range(1, len(prices)):
                    diff = prices[i] - prices[i-1]
                    gains.append(max(diff, 0))
                    losses.append(max(-diff, 0))
                
                avg_gain = sum(gains[:period]) / period
                avg_loss = sum(losses[:period]) / period
                
                for i in range(period, len(gains)):
                    avg_gain = (avg_gain * (period - 1) + gains[i]) / period
                    avg_loss = (avg_loss * (period - 1) + losses[i]) / period
                
                if avg_loss == 0: return 100
                rs = avg_gain / avg_loss
                return 100 - (100 / (1 + rs))

            rsi_val = calculate_rsi(closes)
            
            # 2. EMA (20 and 50)
            def calculate_ema(prices, period):
                if len(prices) < period: return prices[-1]
                multiplier = 2 / (period + 1)
                ema = sum(prices[:period]) / period # Start with SMA
                for p in prices[period:]:
                    ema = (p - ema) * multiplier + ema
                return ema

            ema20 = calculate_ema(closes, 20)
            ema50 = calculate_ema(closes, 50)
            
            # 3. Z-Score (Anomaly) - Last 50 changes
            z_score = 0
            is_anomaly = False
            if len(closes) >= 50:
                pct_changes = []
                for i in range(1, len(closes)):
                    pct_changes.append((closes[i] - closes[i-1]) / closes[i-1])
                
                recent_changes = pct_changes[-50:]
                mean_chg = statistics.mean(recent_changes)
                std_chg = statistics.stdev(recent_changes) if len(recent_changes) > 1 else 1
                
                last_chg = recent_changes[-1]
                z_score = (last_chg - mean_chg) / std_chg if std_chg != 0 else 0
                is_anomaly = abs(z_score) > 3

            # Logic
            rsi_label = "Neutral"
            if rsi_val > 70: rsi_label = "Overbought"
            elif rsi_val < 30: rsi_label = "Oversold"
            
            trend = "Sideways"
            if ema20 > ema50: trend = "Bullish"
            elif ema20 < ema50: trend = "Bearish"
            
            return {
                "rsi": round(rsi_val, 2),
                "rsi_label": rsi_label,
                "trend": trend,
                "z_score": round(z_score, 2),
                "is_anomaly": is_anomaly,
                "price": closes[-1]
            }
            
        except Exception as e:
            logger.error(f"Error in SignalProcessor (Pure Python): {e}")
            return None
