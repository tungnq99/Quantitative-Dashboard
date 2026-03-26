"use client";

import { getSocket } from "@/lib/socket";
import { AssetPrice, useStore } from "@/store/useStore";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import AssetList from "@/components/AssetList";
import QuantStats from "@/components/QuantStats";
import AnalyticsPanel from "@/components/AnalyticsPanel";

const PriceChart = dynamic(() => import("@/components/PriceChart"), { ssr: false });

export default function DashboardPage() {
  const { setPrices, updatePrice, setSignals, updateSignal } = useStore();

  useEffect(() => {
    const socket = getSocket();

    socket.on("initial_prices", (data: Record<string, AssetPrice>) => {
      setPrices(data);
    });

    socket.on("price_update", (data: AssetPrice) => {
      updatePrice(data);
    });

    socket.on("initial_signals", (data: Record<string, any>) => {
      setSignals(data);
    });

    socket.on("signal_update", (data: { symbol: string; metrics: any }) => {
      updateSignal(data.symbol, data.metrics);
    });

    socket.on("connect", () => console.log("✓ Socket connected"));
    socket.on("disconnect", () => console.warn("⚠️ Socket disconnected"));
    socket.on("connect_error", (err) => console.error("Socket error:", err.message));

    return () => {
      socket.off("initial_prices");
      socket.off("price_update");
      socket.off("initial_signals");
      socket.off("signal_update");
      socket.off("connect");
      socket.off("disconnect");
      socket.off("connect_error");
    };
  }, [setPrices, updatePrice, setSignals, updateSignal]);

  return (
    <main className="flex h-screen bg-zinc-950 text-zinc-100 font-mono">
      <AssetList />
      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex flex-col gap-6 px-6 py-6">
          <header className="flex flex-col gap-2">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">QuantDash</p>
                <h1 className="text-3xl md:text-4xl font-semibold text-zinc-50">Multi-Asset Insights</h1>
              </div>
              <div className="text-xs text-zinc-400">
                Cập nhật trực tiếp từ Binance + Finnhub · Tổng hợp tín hiệu & cảnh báo
              </div>
            </div>
          </header>

          <div className="flex-1 flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr] min-h-[480px]">
              <div className="bg-zinc-900/30 border border-zinc-800 rounded-3xl shadow-[0_0_40px_rgba(15,23,42,0.8)] p-4 flex flex-col min-h-[420px]">
                <PriceChart />
              </div>
              <div className="space-y-6 h-full">
                <QuantStats />
              </div>
            </div>

            <AnalyticsPanel />
          </div>
        </div>
      </div>
    </main>
  );
}
