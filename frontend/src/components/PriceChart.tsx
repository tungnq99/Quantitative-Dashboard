"use client";

import { useStore } from "@/store/useStore";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickData,
  UTCTimestamp,
  CandlestickSeries,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";

export default function PriceChart() {
  const { selectedSymbol, candles, prices, fetchHistory, timeframe, setTimeframe } = useStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const [timeLeft, setTimeLeft] = useState("");

  // Initialise chart once on mount
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: "#09090b" },
        textColor: "#a1a1aa",
        fontFamily: "'JetBrains Mono', monospace",
      },
      grid: {
        vertLines: { color: "#18181b" },
        horzLines: { color: "#18181b" },
      },
      crosshair: { mode: 1 },
      rightPriceScale: { borderColor: "#27272a" },
      timeScale: { borderColor: "#27272a", timeVisible: true, secondsVisible: false },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#10b981",
      downColor: "#ef4444",
      borderUpColor: "#10b981",
      borderDownColor: "#ef4444",
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        chart.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  // Fetch history when symbol or timeframe changes
  useEffect(() => {
    if (selectedSymbol) {
      const cacheKey = `${selectedSymbol}-${timeframe}`;
      if (!candles[cacheKey] || candles[cacheKey].length < 100) {
        fetchHistory(selectedSymbol, timeframe);
      }
    }
  }, [selectedSymbol, timeframe, fetchHistory]);

  // Keep track of the last view we fitted content to
  const lastViewRef = useRef<{ symbol: string; timeframe: string } | null>(null);

  // Sync candles when symbol or data changes
  useEffect(() => {
    if (!seriesRef.current) return;
    const cacheKey = `${selectedSymbol}-${timeframe}`;
    const symbolCandles = candles[cacheKey] ?? [];
    
    // Clear chart immediately on switch if we don't have enough history yet
    // This prevents the "1 live candle" flicker.
    if (symbolCandles.length < 100) {
      seriesRef.current.setData([]);
      return;
    }

    const chartData: CandlestickData[] = symbolCandles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
    seriesRef.current.setData(chartData);

    // If we have actual data and we just switched symbol/timeframe, auto-zoom to fit it!
    if (chartData.length > 0) {
      const view = lastViewRef.current;
      if (!view || view.symbol !== selectedSymbol || view.timeframe !== timeframe) {
        chartRef.current?.timeScale().fitContent();
        lastViewRef.current = { symbol: selectedSymbol, timeframe };
      }
    }
  }, [selectedSymbol, timeframe, candles]);

  const currentPrice = prices[selectedSymbol];
  const isPositive = currentPrice ? currentPrice.change_pct >= 0 : true;

  const formatPrice = (price: number) => {
    if (price >= 1000)
      return price.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(6);
  };

  // Candle Countdown logic
  useEffect(() => {
    const tfMsMap: Record<string, number> = {
      "1m": 60000,
      "5m": 300000,
      "15m": 900000,
      "1h": 3600000,
      "1d": 86400000,
    };

    const updateCountdown = () => {
      const ms = tfMsMap[timeframe] || 60000;
      const now = Date.now();
      const remainingMs = ms - (now % ms);
      
      const parts = [];
      const totalSecs = Math.floor(remainingMs / 1000);
      
      const hours = Math.floor(totalSecs / 3600);
      const mins = Math.floor((totalSecs % 3600) / 60);
      const secs = totalSecs % 60;

      if (hours > 0) parts.push(hours.toString().padStart(2, "0"));
      parts.push(mins.toString().padStart(2, "0"));
      parts.push(secs.toString().padStart(2, "0"));
      
      setTimeLeft(parts.join(":"));
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [timeframe]);

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-zinc-950">
      {/* OHLV Header */}
      <div className="flex items-center gap-6 px-6 py-3 border-b border-zinc-800 shrink-0 flex-wrap">
        <div>
          <span className="text-base font-bold text-zinc-100 font-mono">
            {selectedSymbol}
          </span>
          <span className="ml-2 text-xs text-zinc-500">{currentPrice?.name}</span>
        </div>

        {/* Timeframe selector */}
        <div className="flex bg-zinc-900 rounded p-0.5 ml-4 items-center">
          {["1m", "5m", "15m", "1h", "1d"].map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1 text-xs font-mono rounded transition-colors ${timeframe === tf
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-500 hover:text-zinc-300"
                }`}
            >
              {tf.toUpperCase()}
            </button>
          ))}
          <div className="mx-2 w-[1px] h-3 bg-zinc-800" />
          <span className="px-2 text-[10px] font-mono text-zinc-400 tabular-nums">
            {timeLeft}
          </span>
        </div>

        {currentPrice ? (
          <>
            <span
              className={`text-lg font-mono font-semibold ${isPositive ? "text-emerald-400" : "text-red-400"
                }`}
            >
              ${formatPrice(currentPrice.price)}
            </span>
            <span
              className={`text-sm font-mono ${isPositive ? "text-emerald-500" : "text-red-500"
                }`}
            >
              {isPositive ? "+" : ""}
              {currentPrice.change_pct.toFixed(2)}%
            </span>
            <div className="flex gap-4 text-xs font-mono text-zinc-500">
              <span>
                O <span className="text-zinc-300">{formatPrice(currentPrice.open)}</span>
              </span>
              <span>
                H <span className="text-emerald-400">{formatPrice(currentPrice.high)}</span>
              </span>
              <span>
                L <span className="text-red-400">{formatPrice(currentPrice.low)}</span>
              </span>
              <span>
                V{" "}
                <span className="text-zinc-300">
                  {currentPrice.volume.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                </span>
              </span>
            </div>
          </>
        ) : (
          <span className="text-xs text-zinc-600 animate-pulse">
            Connecting to data stream...
          </span>
        )}
      </div>

      {/* Chart canvas */}
      <div ref={containerRef} className="flex-1 min-h-0" />
    </div>
  );
}
