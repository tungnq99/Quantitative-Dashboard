"use client";

import { AssetPrice, useStore } from "@/store/useStore";
// Inline star icon — no extra dep needed
function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill={filled ? "#fbbf24" : "none"} stroke={filled ? "#fbbf24" : "#3f3f46"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
import { useMemo, useState } from "react";

type Category = "all" | "crypto" | "metals" | "indices" | "watchlist";

const TABS: { key: Category; label: string }[] = [
  { key: "all", label: "All" },
  { key: "crypto", label: "Crypto" },
  { key: "metals", label: "Metals" },
  { key: "indices", label: "Indices" },
  { key: "watchlist", label: "★ Watchlist" },
];

export default function AssetList() {
  const { prices, selectedSymbol, watchlist, setSelectedSymbol, toggleWatchlist, signals } =
    useStore();
  const [activeTab, setActiveTab] = useState<Category>("all");

  const filteredAssets = useMemo(() => {
    const allAssets = Object.values(prices) as AssetPrice[];
    if (activeTab === "watchlist")
      return allAssets.filter((a) => watchlist.includes(a.symbol));
    if (activeTab === "all") return allAssets;
    return allAssets.filter((a) => a.category === activeTab);
  }, [prices, activeTab, watchlist]);

  return (
    <aside className="w-72 flex-shrink-0 flex flex-col border-r border-zinc-800 bg-zinc-950 h-screen">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-800">
        <h2 className="text-sm font-semibold text-zinc-100 tracking-widest uppercase font-mono">
          Assets
        </h2>
      </div>

      {/* Tabs */}
      <div className="flex bg-zinc-900 border-b border-zinc-800 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-shrink-0 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === tab.key
                ? "text-emerald-400 border-b-2 border-emerald-400"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Asset rows */}
      <div className="flex-1 overflow-y-auto">
        {filteredAssets.length === 0 && Object.keys(prices).length > 0 ? (
          <div className="p-4 text-xs text-zinc-600 text-center">No assets</div>
        ) : null}

        {filteredAssets.map((asset) => (
          <AssetRow
            key={asset.symbol}
            asset={asset}
            isSelected={selectedSymbol === asset.symbol}
            isWatched={watchlist.includes(asset.symbol)}
            signal={signals[asset.symbol]}
            onSelect={() => setSelectedSymbol(asset.symbol)}
            onToggleWatch={() => toggleWatchlist(asset.symbol)}
          />
        ))}

        {/* Loading skeleton */}
        {Object.keys(prices).length === 0 &&
          Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800/50 animate-pulse"
            >
              <div className="flex-1">
                <div className="h-3 bg-zinc-800 rounded w-16 mb-1" />
                <div className="h-2 bg-zinc-800/60 rounded w-12" />
              </div>
              <div className="h-3 bg-zinc-800 rounded w-20" />
            </div>
          ))}
      </div>
    </aside>
  );
}

function AssetRow({
  asset,
  isSelected,
  isWatched,
  onSelect,
  onToggleWatch,
  signal,
}: {
  asset: AssetPrice;
  isSelected: boolean;
  isWatched: boolean;
  onSelect: () => void;
  onToggleWatch: () => void;
  signal?: any;
}) {
  const isPositive = asset.change_pct >= 0;

  const formatPrice = (price: number) => {
    if (price >= 1000)
      return price.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    if (price >= 1) return price.toFixed(4);
    return price.toFixed(6);
  };
  return (
    <div
      onClick={onSelect}
      className={`w-full flex items-center gap-2 px-4 py-3 border-b border-zinc-800/50 text-left transition-colors cursor-pointer hover:bg-zinc-800/40 ${
        isSelected ? "bg-zinc-800/60 border-l-2 border-l-emerald-500" : ""
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="text-xs font-semibold text-zinc-100 font-mono">
          {asset.symbol}
        </div>
        <div className="text-[10px] text-zinc-500 truncate">{asset.name}</div>
      </div>
      <div className="text-right">
        <div className="text-xs font-mono text-zinc-200">
          ${formatPrice(asset.price)}
        </div>
        <div
          className={`text-[10px] font-mono flex items-center justify-end gap-1 ${
            isPositive ? "text-emerald-400" : "text-red-400"
          }`}
        >
          {signal?.is_anomaly && (
            <span className="text-[8px] px-1 py-0 rounded-sm font-black tracking-tighter bg-amber-500/20 text-amber-500 animate-pulse">
              ANOMALY!
            </span>
          )}
          <span>
            {isPositive ? "+" : ""}
            {asset.change_pct.toFixed(2)}%
          </span>
        </div>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleWatch();
        }}
        className="ml-1 shrink-0"
        aria-label="Toggle watchlist"
      >
        <StarIcon filled={isWatched} />
      </button>
    </div>
  );
}
