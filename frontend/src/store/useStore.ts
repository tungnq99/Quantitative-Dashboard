import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AssetPrice {
  symbol: string;
  name: string;
  category: "crypto" | "metals" | "indices";
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  change_pct: number;
  timestamp: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface QuantMetrics {
  rsi: number;
  rsi_label: string;
  trend: "Bullish" | "Bearish" | "Sideways";
  z_score: number;
  is_anomaly: boolean;
  price: number;
}

interface QuantStore {
  prices: Record<string, AssetPrice>;
  candles: Record<string, Candle[]>;
  selectedSymbol: string;
  timeframe: string;
  watchlist: string[];
  signals: Record<string, QuantMetrics>;

  setPrices: (prices: Record<string, AssetPrice>) => void;
  updatePrice: (data: AssetPrice) => void;
  setSignals: (signals: Record<string, QuantMetrics>) => void;
  updateSignal: (symbol: string, metrics: QuantMetrics) => void;
  setSelectedSymbol: (symbol: string) => void;
  setTimeframe: (tf: string) => void;
  toggleWatchlist: (symbol: string) => void;
  fetchHistory: (symbol: string, timeframe: string) => Promise<void>;
}

const MAX_CANDLES = 500;

export const useStore = create<QuantStore>()(
  persist(
    (set) => ({
      prices: {},
      candles: {},
      selectedSymbol: "BTCUSDT",
      timeframe: "1m",
      watchlist: [],
      signals: {},

      setPrices: (prices) => set({ prices }),
      setSignals: (signals) => set({ signals }),

      updateSignal: (symbol, metrics) =>
        set((state) => ({
          signals: { ...state.signals, [symbol]: metrics },
        })),

      updatePrice: (data) =>
        set((state) => {
          const tfMsMap: Record<string, number> = {
            "1m": 60000,
            "5m": 300000,
            "15m": 900000,
            "1h": 3600000,
            "1d": 86400000,
          };
          const tfMs = tfMsMap[state.timeframe] || 60000;
          const candleTime = Math.floor(data.timestamp / tfMs) * (tfMs / 1000);

          const cacheKey = `${data.symbol}-${state.timeframe}`;
          const existing = state.candles[cacheKey] ?? [];
          const last = existing[existing.length - 1];

          let updated: Candle[];
          if (last && last.time === candleTime) {
            updated = [
              ...existing.slice(0, -1),
              {
                ...last,
                close: data.price,
                high: Math.max(last.high, data.price),
                low: Math.min(last.low, data.price),
              },
            ];
          } else {
            const newCandle: Candle = {
              time: candleTime,
              open: data.price,
              high: data.price,
              low: data.price,
              close: data.price,
              volume: 0,
            };
            updated = [...existing, newCandle].slice(-MAX_CANDLES);
          }
          return {
            prices: { ...state.prices, [data.symbol]: data },
            candles: { ...state.candles, [cacheKey]: updated },
          };
        }),

      setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),

      setTimeframe: (tf) => set({ timeframe: tf }),

      toggleWatchlist: (symbol) =>
        set((state) => ({
          watchlist: state.watchlist.includes(symbol)
            ? state.watchlist.filter((s) => s !== symbol)
            : [...state.watchlist, symbol],
        })),

      fetchHistory: async (symbol, timeframe) => {
        console.log("Fetching history for", symbol, "with timeframe", timeframe);
        try {
          const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
          const res = await fetch(`${BACKEND_URL}/api/history?symbol=${encodeURIComponent(symbol)}&resolution=${timeframe}`);
          if (!res.ok) return;
          const data = await res.json();
          const cacheKey = `${symbol}-${timeframe}`;
          set((state) => ({
            candles: { ...state.candles, [cacheKey]: data },
          }));
        } catch (error) {
          console.error("Failed to fetch history", error);
        }
      },
    }),
    {
      name: "quant-dash-store",
      partialize: (state) => ({
        watchlist: state.watchlist,
        selectedSymbol: state.selectedSymbol,
        timeframe: state.timeframe,

      }),
    }
  )
);
