"use client";

import { useMemo } from "react";
import { useStore, QuantMetrics } from "@/store/useStore";

const rsiDescriptors: Record<string, string> = {
  Overbought: "Quá mua",
  Oversold: "Quá bán",
  Neutral: "Cân bằng",
};

const trendBadges: Record<string, string> = {
  Bullish: "Tăng",
  Bearish: "Giảm",
  Sideways: "Đi ngang",
};

type SignalRow = {
  symbol: string;
  metrics: QuantMetrics;
  price: number | null;
};

export default function AnalyticsPanel() {
  const { signals, prices } = useStore();

  const signalRows = useMemo<SignalRow[]>(() => {
    return Object.entries(signals)
      .map(([symbol, metrics]) => ({
        symbol,
        metrics,
        price: prices[symbol]?.price ?? null,
      }))
      .sort((a, b) => b.metrics.rsi - a.metrics.rsi);
  }, [signals, prices]);

  const anomalies = signalRows
    .filter((row) => row.metrics.is_anomaly)
    .sort((a, b) => Math.abs(b.metrics.z_score) - Math.abs(a.metrics.z_score))
    .slice(0, 4);

  return (
    <section className="bg-zinc-900/30 border border-zinc-800 rounded-3xl p-6 shadow-[0_0_30px_rgba(15,23,42,0.6)] flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-zinc-400">Phân tích</p>
          <h2 className="text-xl font-semibold text-zinc-50 mt-1">Chỉ báo & cảnh báo</h2>
        </div>
        <span className="text-xs text-emerald-300 font-mono tracking-wide">
          {signalRows.length} tài sản được theo dõi
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-[0.4em]">Tín hiệu kỹ thuật</h3>
            <span className="text-[10px] text-zinc-500 font-semibold tracking-widest">RSI · MA · Z</span>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 max-h-64 overflow-y-auto custom-scrollbar">
            {signalRows.length === 0 ? (
              <div className="p-4 text-xs text-zinc-500 italic">Chưa có dữ liệu tín hiệu.</div>
            ) : (
              <div className="space-y-2 px-4 py-3">
                {signalRows.map((row) => (
                  <div
                    key={row.symbol}
                    className="flex items-center justify-between gap-4 px-3 py-2 text-[13px] font-medium rounded-xl bg-zinc-950/60 border border-zinc-800 transition hover:border-emerald-500/40"
                  >
                    <div>
                      <div className="text-sm font-semibold text-zinc-100">{row.symbol}</div>
                      <div className="text-[11px] text-zinc-500">{rsiDescriptors[row.metrics.rsi_label] ?? row.metrics.rsi_label}</div>
                    </div>
                    <div className="text-xs text-zinc-400 text-right space-y-0.5">
                      <div>
                        RSI {row.metrics.rsi.toFixed(1)}
                      </div>
                      <div className="text-xs font-semibold">
                        <span
                          className={`px-2 py-[2px] rounded-full text-[10px] ${
                            row.metrics.trend === "Bullish"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : row.metrics.trend === "Bearish"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-zinc-800 text-zinc-400"
                          }`}
                        >
                          {trendBadges[row.metrics.trend]}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500">Z {row.metrics.z_score.toFixed(2)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-[0.4em]">Feed bất thường</h3>
            <span className="text-[10px] text-zinc-500 font-semibold tracking-widest">Z-Score · Anomaly</span>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 min-h-[240px]">
            {anomalies.length === 0 ? (
              <div className="p-5 text-xs text-zinc-500 italic">
                Chưa phát hiện tâm lý bất thường. Hệ thống sẽ cảnh báo khi Z-Score vượt ngưỡng 3.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800">
                {anomalies.map((row) => (
                  <div key={row.symbol} className="px-5 py-4 flex gap-3 items-start">
                    <span
                      className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                        row.metrics.z_score >= 0
                          ? "bg-rose-500/20 text-rose-400"
                          : "bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {row.metrics.z_score >= 0 ? "Bearish" : "Bullish"}
                    </span>
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-zinc-100">{row.symbol}</div>
                      <div className="text-[11px] text-zinc-500">
                        RSI {row.metrics.rsi.toFixed(1)} · Z-Score {row.metrics.z_score.toFixed(2)}
                      </div>
                      {row.price !== null && (
                        <div className="text-[11px] text-zinc-400 font-mono">
                          Giá {row.price.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-500 tracking-wide">
                      {row.metrics.is_anomaly ? "XAI" : "Normal"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
