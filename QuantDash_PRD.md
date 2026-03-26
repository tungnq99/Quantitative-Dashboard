# QuantDash — Multi-Asset Quantitative Dashboard
## Product Requirements Document · v1.1 · 2025

| Field    | Value                                                              |
|----------|--------------------------------------------------------------------|
| Product  | QuantDash — Multi-Asset Quant Dashboard                            |
| Owner    | Nguyen Quang Tung (Frontend Developer)                             |
| Version  | 1.1                                                                |
| Status   | In Development                                                     |
| Target   | Solo Portfolio Project — 2025                                      |
| Stack    | Next.js 14 · Node.js · Socket.io · Python FastAPI                  |

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Required Skills](#2-required-skills)
3. [System Architecture](#3-system-architecture)
4. [Feature Requirements](#4-feature-requirements)
5. [API Specification](#5-api-specification)
6. [Non-Functional Requirements](#6-non-functional-requirements)
7. [Development Milestones](#7-development-milestones)
8. [Risks & Mitigations](#8-risks--mitigations)
9. [Future Scope](#9-future-scope)
10. [Appendix](#appendix-external-api-reference)

---

## 1. Product Overview

### 1.1 Problem Statement

Financial data is scattered across platforms — crypto on Binance, gold/silver on commodity sites, indices on Bloomberg. No single free tool aggregates all asset classes with real-time quant analysis for individual developers and retail traders.

### 1.2 Solution

QuantDash is a real-time, multi-asset financial dashboard that aggregates live price data across Crypto, Precious Metals, and US Indices — enriched with:

- **Algorithmic Trading Signals** (Bollinger Bands, RSI, MACD)
- **Anomaly Detection** using Isolation Forest (scikit-learn)

### 1.3 Target Users

| Persona           | Background                          | Primary Need                          |
|-------------------|-------------------------------------|---------------------------------------|
| Retail Trader     | Self-directed investor              | All assets in one place with signals  |
| Developer/Builder | Frontend/fullstack engineer         | Demonstrate real-time WebSocket skills|
| Quant Enthusiast  | Understands algo strategies         | Raw signals: RSI, MACD, Z-score       |

### 1.4 Goals

- Ship a production-quality portfolio project demonstrating WebSocket and ML integration
- Aggregate real-time prices for 10+ assets across 3 asset classes
- Provide actionable algo signals computed server-side every 30 data points
- Detect anomalous price/volume behavior using Isolation Forest
- Deploy publicly on Vercel (frontend) + Render (backend)

---

## 2. Required Skills

To successfully implement this project, the following skill sets (mapped to existing agent personas) are required:

### 2.1 Frontend Developer Skills
- **Framework & Routing**: React, Next.js 14 (App Router), Server-Side Rendering (SSR).
- **State Management**: Zustand for global UI state and watchlist persistence.
- **Real-time Comms**: `socket.io-client` for handling high-frequency data streams.
- **Data Visualization**: TradingView Lightweight Charts for rendering high-performance candlestick charts.
- **Styling**: Tailwind CSS for responsive, accessible, dark-mode terminal aesthetics.

### 2.2 Backend & Data Engineer Skills
- **Framework & API Design**: Python, FastAPI for building robust async REST APIs.
- **Real-time Server**: `python-socketio`, Asyncio for broadcasting messages to multiple clients.
- **Data Ingestion**: Handling external WebSocket streams (Binance WS, Finnhub WS), auto-reconnection algorithms, debouncing.

### 2.3 Quant / Machine Learning Engineer Skills
- **Data Processing**: Pandas, NumPy for high-performance array operations.
- **Technical Analysis**: `pandas-ta` for calculating momentum and mean-reversion indicators (Bollinger Bands, RSI, MACD).
- **Machine Learning**: `scikit-learn` (specifically Isolation Forest) for unsupervised anomaly detection in time-series data (volume/price spikes).

### 2.4 DevOps / Infrastructure Skills
- **Deployment**: Vercel (Next.js), Railway/Docker (Python FastAPI).
- **Performance Optimization**: Managing memory/state for continuous WebSocket connections, fallback mechanisms, caching.

---

## 3. System Architecture

### 3.1 High-Level Architecture

```text
Binance WS ──────┐
                 ▼
Finnhub WS ──► FastAPI + Socket.io Server ──► Next.js Client
```

The system is split into two independently deployable services:
- **Frontend** — Next.js 14 (App Router), deployed on Vercel
- **Backend** — Python FastAPI + python-socketio, deployed on Render

### 3.2 Data Flow

| # | Source                  | Transport                  | Consumer              |
|---|-------------------------|----------------------------|-----------------------|
| 1 | Binance WebSocket API   | WSS stream (miniTicker)    | FastAPI backend       |
| 2 | Finnhub WebSocket API   | WSS stream (trades)        | FastAPI backend       |
| 3 | FastAPI backend         | Socket.io emit             | Next.js frontend      |
| 4 | Isolation Forest model  | In-memory computation      | `/api/anomaly`        |

### 3.3 Tech Stack

| Layer              | Technology            | Rationale                                              |
|--------------------|-----------------------|--------------------------------------------------------|
| Frontend UI        | Next.js 14            | App Router, SSR + client components, Vercel deploy     |
| State Management   | Zustand               | Lightweight, persisted watchlist & UI state            |
| Real-time Client   | Socket.io-client      | Reliable reconnection, room-based subscriptions        |
| Charting           | Lightweight Charts    | TradingView-quality candlestick charts, performant     |
| Styling            | Tailwind CSS          | Utility-first, dark terminal aesthetic                 |
| Backend            | Python FastAPI        | Async, fast, integrates well with ML libs              |
| WebSocket Server   | python-socketio       | Broadcasts to all connected clients                    |
| Algo Signals       | pandas + pandas-ta    | Industry-standard technical indicator library          |
| Anomaly Detection  | scikit-learn          | Isolation Forest, no training data needed              |
| Crypto Data        | Binance WebSocket     | Free, no auth, true streaming prices                   |
| Indices & Metals   | Finnhub WebSocket     | Free tier, covers XAU, XAG, SPY                        |

---

## 4. Feature Requirements

### 4.1 Live Price Feed

**Description:** Real-time streaming price data for all supported assets, displayed in a filterable sidebar.

**Assets Covered:**

| Crypto              | Precious Metals          | US Indices   | Forex (future)   |
|---------------------|--------------------------|--------------|------------------|
| BTC, ETH, BNB, SOL  | Gold (XAU), Silver (XAG) | SPY, QQQ     | USD/JPY, EUR/USD |

**Acceptance Criteria:**
- Price updates delivered via Socket.io within 500ms of Binance/Finnhub event
- Displays: current price, 24h change %, open, high, low, volume
- Color coded: green for positive change, red for negative
- Category filter tabs: All / Crypto / Metals / Indices
- Watchlist with star toggle, persisted via Zustand

---

### 4.2 Real-time Candlestick Chart

**Description:** TradingView-quality candlestick chart powered by Lightweight Charts, updating live as new price ticks arrive from Socket.io.

**Acceptance Criteria:**
- Chart renders on asset selection, clears on symbol change
- Candlestick series: green (up), red (down), wick colors match body
- Displays OHLV header above chart, updating with each tick
- Chart auto-fits content on initial load
- Responsive resize via ResizeObserver
- Stores last 500 candles per symbol in Zustand

---

### 4.3 Algorithmic Trading Signals

**Description:** Server-side quant analysis using three indicators aggregated with weighted scoring.

| Indicator       | Strategy           | Signal Rule                               | Weight |
|-----------------|--------------------|-------------------------------------------|--------|
| Bollinger Bands | Mean Reversion     | Price < Lower Band AND Z-score < -1.5 → BUY | 35%  |
| RSI (14)        | Momentum           | RSI < 30 → BUY · RSI > 70 → SELL         | 30%    |
| MACD (12/26/9)  | Momentum Crossover | Histogram crosses zero → BUY/SELL        | 35%    |

**Acceptance Criteria:**
- Requires minimum 30 candles before computing
- Recalculates every 30 new data points (debounced)
- Returns: final signal (BUY/SELL/NEUTRAL), strength %, per-indicator breakdown
- Raw values displayed: RSI, Z-score, MACD histogram
- Color coded: emerald = BUY, red = SELL, yellow = NEUTRAL

---

### 4.4 Anomaly Detection

**Description:** Isolation Forest is fitted on historical price/volume data and scores each new incoming tick. Anomalies trigger real-time Socket.io alerts.

**Feature Engineering:**
- Price return: `(price[t] - price[t-1]) / price[t-1]`
- Volume change: `(volume[t] - volume[t-1]) / volume[t-1]`
- Absolute return: `|price_return|` (volatility signal)

**Anomaly Types:**

| Type                 | Condition                                        |
|----------------------|--------------------------------------------------|
| `PRICE_VOLUME_SPIKE` | \|price_return\| > 2% AND volume_change > 100%   |
| `PRICE_SPIKE`        | \|price_return\| > 3%                            |
| `VOLUME_SPIKE`       | volume_change > 200%                             |
| `PATTERN_ANOMALY`    | Isolation Forest score < threshold               |

**Acceptance Criteria:**
- Requires minimum 20 candles before running
- Runs automatically every 50 new ticks per symbol
- Anomaly alerts delivered via Socket.io `anomaly_alert` event
- Frontend displays up to 20 recent alerts with type icon, symbol, score, description, timestamp
- Alert panel has clear button

---

## 5. API Specification

### 5.1 REST Endpoints

| Method | Path                      | Auth     | Description                                     |
|--------|---------------------------|----------|-------------------------------------------------|
| GET    | `/api/prices`             | None     | Current price snapshot for all assets           |
| POST   | `/api/signals/{symbol}`   | None     | Compute algo signals from candle array in body  |
| POST   | `/api/anomaly/{symbol}`   | None     | Run Isolation Forest anomaly check on candles   |

### 5.2 Socket.io Events

| Direction      | Event             | Payload                                                              |
|----------------|-------------------|----------------------------------------------------------------------|
| Server→Client  | `initial_prices`  | `Record<symbol, { price, change_pct, ... }>`                        |
| Server→Client  | `price_update`    | `{ symbol, price, open, high, low, volume, change_pct, timestamp }` |
| Server→Client  | `anomaly_alert`   | `{ symbol, is_anomaly, score, type, description }`                  |
| Client→Server  | `subscribe_asset` | `{ symbol: string }`                                                 |

### 5.3 Request / Response Examples

**POST `/api/signals/BTCUSDT`**
```json
// Request body
[{ "price": 84000, "open": 83200, "high": 84500, "low": 82900, "volume": 1200 }, ...]

// Response
{
  "symbol": "BTCUSDT",
  "signal": "BUY",
  "strength": 65,
  "breakdown": [
    { "name": "Bollinger", "signal": "BUY",     "weight": 0.35 },
    { "name": "RSI",       "signal": "BUY",     "weight": 0.30 },
    { "name": "MACD",      "signal": "NEUTRAL", "weight": 0.35 }
  ],
  "indicators": { "rsi": 28.4, "z_score": -1.8, "macd_histogram": 0.0023,
                  "bollinger_upper": 85200, "bollinger_lower": 81400 }
}
```

---

## 6. Non-Functional Requirements

| Category     | Requirement                          | Target                              |
|--------------|--------------------------------------|-------------------------------------|
| Performance  | Price update latency (WS → UI)       | < 500ms end-to-end                  |
| Performance  | Chart render on asset select         | < 200ms                             |
| Reliability  | WebSocket auto-reconnect             | Max 5 attempts, 2s backoff          |
| Reliability  | Backend uptime                       | 99% (Render free tier)              |
| Scalability  | Concurrent users (MVP)               | 10–50 users (portfolio use)         |
| Security     | API keys                             | Server-side only, never to client   |
| UX           | Theme                                | Dark terminal, JetBrains Mono font  |
| UX           | Responsive layout                    | Desktop-first (1280px+)             |

---

## 7. Development Milestones

| Phase | Name            | Deliverables                                                           | Duration | Status         |
|-------|-----------------|------------------------------------------------------------------------|----------|----------------|
| 1     | Foundation      | Project scaffold, Next.js + FastAPI, env config, CI/CD                | 3 days   | ✅ Done        |
| 2     | Live Prices     | Binance WS + Finnhub WS, Socket.io broadcast, AssetList, PriceChart   | 4 days   | 🔄 In Progress |
| 3     | Algo Signals    | pandas BB/RSI/MACD, `/api/signals`, SignalPanel UI                    | 3 days   | ⬜ Todo        |
| 4     | Anomaly         | Isolation Forest, `anomaly_alert` event, AnomalyFeed UI               | 2 days   | ⬜ Todo        |
| 5     | Polish + Deploy | Error states, loading skeletons, Vercel + Render deploy, public demo | 3 days   | ⬜ Todo        |

> **Total estimated time:** ~15 working days (solo developer, part-time)

---

## 8. Risks & Mitigations

| Risk                                          | Severity | Mitigation                                                   |
|-----------------------------------------------|----------|--------------------------------------------------------------|
| Finnhub free tier rate limit (60 calls/min)   | Medium   | Cache last known price, use polling fallback for metals      |
| Binance WS connection drops                   | Medium   | Auto-reconnect with exponential backoff in `BinanceWSClient` |
| Isolation Forest false positives              | Low      | Tune `contamination`; require score > 60 before alerting     |
| Render free tier sleep (15 min inactivity)    | Medium   | Add health-check ping from frontend every 10 minutes         |

---

## 9. Future Scope

- **Correlation Heatmap** — cross-asset correlation matrix (D3.js)
- **Backtesting Engine** — test algo signals on historical data
- **Portfolio Tracker** — input holdings, track real-time P&L
- **Price Alerts** — push notifications when price crosses threshold
- **User Auth** — NextAuth.js, save personal watchlists to DB
- **Redis Cache** — replace in-memory store for multi-instance scaling
- **Mobile Responsive** — full responsive layout for tablet/mobile

---

## 10. Appendix: External API Reference

| API                | Use Case               | Free Tier            | Docs                   |
|--------------------|------------------------|----------------------|------------------------|
| Binance WebSocket  | Crypto live prices     | No auth required     | binance-docs.github.io |
| Finnhub WS + REST  | Metals, Indices, Forex | 60 calls/min         | finnhub.io/docs        |

---

*Confidential — Internal Use Only*
