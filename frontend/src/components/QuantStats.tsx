"use client";

import { useStore } from "@/store/useStore";

const rsiBadges: Record<string, string> = {
  Overbought: "Quá mua",
  Oversold: "Quá bán",
  Neutral: "Cân bằng",
};

const trendLabels: Record<string, string> = {
  Bullish: "Tăng",
  Bearish: "Giảm",
  Sideways: "Đi ngang",
};

export default function QuantStats() {
  const { selectedSymbol, signals, prices } = useStore();
  const metrics = signals[selectedSymbol];
  const priceData = prices[selectedSymbol];

  if (!metrics || !priceData) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-zinc-900/50 rounded-2xl border border-zinc-800 border-dashed animate-pulse">
        <p className="text-zinc-500">Đang tính toán dữ liệu định lượng cho {selectedSymbol}...</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex flex-col items-center gap-3">
        <h3 className="text-sm font-semibold text-zinc-400 tracking-widest uppercase">RSI</h3>
        <div className="relative w-48 h-24 overflow-hidden">
          <div className="absolute inset-0 w-48 h-48 rounded-full border-[12px] border-zinc-800 border-b-transparent rotate-45"></div>
          <div className="absolute inset-0 w-48 h-48 rounded-full border-[12px] border-transparent border-t-emerald-500/30 -rotate-45 clip-path-left"></div>
          <div className="absolute inset-0 w-48 h-48 rounded-full border-[12px] border-transparent border-r-rose-500/30 rotate-45 clip-path-right"></div>
          <div
            className="absolute bottom-0 left-1/2 w-1 h-20 bg-white origin-bottom rounded-full transition-transform duration-1000 ease-out"
            style={{ transform: `translateX(-50%) rotate(${(metrics.rsi / 100) * 180 - 90}deg)` }}
          >
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"></div>
          </div>
        </div>
        <div className="text-3xl font-bold text-white">{metrics.rsi.toFixed(1)}</div>
        <div
          className={`text-xs font-semibold px-3 py-1 rounded-full ${metrics.rsi_label === "Overbought"
              ? "bg-rose-500/20 text-rose-400"
              : metrics.rsi_label === "Oversold"
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-zinc-800 text-zinc-400"
            }`}
        >
          {rsiBadges[metrics.rsi_label] ?? metrics.rsi_label}
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-zinc-400 tracking-widest uppercase">Biến động</h3>
        <div className="flex justify-between items-end">
          <div>
            <div className="text-[11px] text-zinc-500 uppercase tracking-[0.2em]">Z-Score</div>
            <div className={`text-4xl font-black ${metrics.is_anomaly ? "text-rose-500 animate-pulse" : "text-zinc-100"}`}>
              {metrics.z_score.toFixed(2)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-zinc-500 uppercase tracking-[0.2em]">Trạng thái</div>
            <div className={metrics.is_anomaly ? "text-rose-400 font-semibold" : "text-emerald-400 font-semibold"}>
              {metrics.is_anomaly ? "BẤT THƯỜNG" : "ỔN ĐỊNH"}
            </div>
          </div>
        </div>
        <div className="relative h-3 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`absolute top-0 bottom-0 transition-all duration-1000 ${metrics.is_anomaly ? "bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.5)]" : "bg-sky-500"
              }`}
            style={{
              width: `${Math.min(Math.abs(metrics.z_score / 5) * 100, 100)}%`,
              left: metrics.z_score >= 0 ? "50%" : undefined,
              right: metrics.z_score < 0 ? "50%" : undefined,
            }}
          ></div>
          <div className="absolute inset-y-0 left-1/2 w-[1px] bg-zinc-700"></div>
        </div>
        <div className="flex justify-between text-[10px] text-zinc-600 uppercase tracking-[0.2em]">
          <span>Bearish</span>
          <span>Bullish</span>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-zinc-400 tracking-widest uppercase">Tổng quan</h3>
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-[11px] text-zinc-500 uppercase tracking-[0.2em]">Xu hướng</p>
            <p
              className={`text-2xl font-black ${metrics.trend === "Bullish"
                  ? "text-emerald-400"
                  : metrics.trend === "Bearish"
                    ? "text-rose-400"
                    : "text-zinc-400"
                }`}
            >
              {trendLabels[metrics.trend] ?? metrics.trend}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 uppercase tracking-[0.2em]">Độ ổn định</p>
            <p className="text-sm text-zinc-400">{metrics.is_anomaly ? "Mất cân bằng" : "Ổn định"}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-zinc-800 flex justify-between items-center">
          <div>
            <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em]">Tài sản</p>
            <p className="text-lg font-semibold text-zinc-100">{selectedSymbol}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em]">Giá hiện tại</p>
            <p className="font-mono text-lg font-bold text-white">
              {priceData.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
