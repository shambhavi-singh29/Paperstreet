<div align="center">

# PaperStreet

**Full-Stack NSE Paper-Trading & Portfolio Risk Analytics Terminal**

Simulate equity trades with ₹10,00,000 virtual capital, stress-test beta-weighted portfolio drawdowns against market crashes, audit sector concentration risk, and track strategy win rates in real time.

<p>
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=0b0e14" alt="React + Vite" />
  <img src="https://img.shields.io/badge/Node.js-Express-10B981?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js + Express" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB + Mongoose" />
  <img src="https://img.shields.io/badge/UI-Dark%20Terminal-181F2E?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Dark Terminal UI" />
</p>

</div>

---

## Screenshots

### Trading Terminal & Live Holdings
<p align="center">
  <img src="assets/terminal-holdings.png" alt="PaperStreet live NSE watchlist, KPI strip, holdings table, and order ticket" width="100%" />
</p>

### Market-Crash Stress-Test Simulator
<p align="center">
  <img src="assets/stress-test.png" alt="PaperStreet beta-weighted market-crash stress-test simulator showing projected equity drawdown" width="100%" />
</p>

### Strategy Trade Journal & Order Ticket
<table>
  <tr>
    <td width="63%" valign="top">
      <img src="assets/strategy-journal.png" alt="PaperStreet strategy performance cards and filterable trade journal ledger" width="100%" />
    </td>
    <td width="37%" valign="top">
      <img src="assets/order-ticket.png" alt="PaperStreet buy order ticket with strategy tag, target, stop-loss, and trade thesis" width="100%" />
    </td>
  </tr>
</table>

---

## Key Capabilities

| Module | What It Does |
| :--- | :--- |
| **Live NSE Market Feed** | Simulates live ticking quotes across 12 NSE equities using a beta-scaled mean-reverting random walk, rendered with inline SVG sparklines, pause/resume controls, and manual tick triggers. |
| **Order Desk & P&L Engine** | Executes **Market** and **Limit** BUY/SELL orders with cash and share-quantity validation, automatic weighted-average cost basis recalculation, and live unrealized, realized, and intraday P&L. |
| **Market-Crash Stress Simulator** | Interactive `0%` to `-35%` crash slider (plus `-5%`, `-10%`, `-20%`, `-35%` presets) that projects beta-adjusted price drops per stock, total equity drawdown, worst-hit position, and severity rating. |
| **Portfolio Risk Monitor** | Computes weighted portfolio beta and sector allocation bars, automatically flagging single-sector concentration (`>35%`), single-stock overexposure (`>25%`), and elevated volatility (`β > 1.2`). |
| **Strategy Trade Journal** | Tags every trade with a strategy, thesis note, and optional target/stop-loss—auto-calculating planned **Risk:Reward** on entry and live **Win Rate**, **Net P&L**, and **Profit Factor** on exit. |
| **Watchlist Price Alerts** | Evaluates `ABOVE` / `BELOW` price thresholds on every market tick and fires real-time toast notifications when triggered. |

---

## System Architecture

```mermaid
flowchart LR
    UI["React + Vite Terminal<br/>(Watchlist · Holdings · Crash Sim · Journal)"]
    API["Express REST API<br/>(/api/market · /orders · /stress-test · /alerts)"]
    ENG["Market & Risk Engine<br/>(Beta Tick Sim · Weighted P&L · Drawdown Math)"]
    STORE["Dual-Mode Persistence<br/>(MongoDB via Mongoose + In-Memory Fallback)"]

    UI <-->|JSON / Polling| API
    API <--> ENG
    API <--> STORE
```

---

## Tech Stack

- **Frontend:** React, Vite, Lucide React, Custom Institutional Dark-Mode CSS (`Inter` + `JetBrains Mono` tabular figures)
- **Backend:** Node.js, Express, CORS, dotenv
- **Database:** MongoDB (Mongoose schema) with automatic zero-config in-memory demo fallback when `MONGODB_URI` is unset

---

## REST API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check, active storage mode, and available strategy tags |
| `GET` | `/api/market` | Live NSE quotes, intraday sparkline history, and newly triggered alerts |
| `POST` | `/api/market/tick` | Advances simulated market prices by one step and evaluates alerts |
| `GET` | `/api/portfolio?shock=-15` | Full portfolio snapshot: summary KPIs, holdings, sector risk, journal analytics, and stress test |
| `POST` | `/api/orders` | Validates and executes a `BUY` or `SELL` order with trade journal metadata |
| `GET` | `/api/stress-test?shock=-20` | Recomputes beta-weighted drawdown breakdown for a custom market shock |
| `POST` | `/api/alerts` | Creates an `ABOVE` or `BELOW` price trigger for any tracked stock |
| `DELETE` | `/api/alerts/:id` | Removes an existing watchlist price alert |
| `POST` | `/api/portfolio/reset` | Resets the demo account to ₹10,00,000 starter capital and seeded positions |

---

## Local Setup

### 1. Clone the repository

```bash
git clone [https://github.com/shambhavi-singh29/Paperstreet.git](https://github.com/shambhavi-singh29/Paperstreet.git)
cd Paperstreet
```

### 2. Start the Backend

```bash
cd backend
npm install
npm run dev
```

Runs on **`http://localhost:8080`** in instant in-memory demo mode by default. To persist portfolios in MongoDB, add `MONGODB_URI=<your_connection_string>` inside `backend/.env`.

### 3. Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Project Structure

```text
paperstreet/
├── assets/
│   ├── terminal-holdings.png     # Live watchlist, KPI strip & holdings screenshot
│   ├── stress-test.png           # Market-crash simulator screenshot
│   ├── strategy-journal.png      # Strategy analytics & trade ledger screenshot
│   └── order-ticket.png          # Order execution & trade thesis ticket screenshot
├── backend/
│   ├── data/stocks.js            # 12-stock NSE catalog (sectors, base prices, betas) & demo seed
│   ├── models/Portfolio.js       # Mongoose schema for holdings, orders, and alerts
│   ├── routes/api.js             # Trading, market feed, stress-test, and alert endpoints
│   ├── utils/marketEngine.js     # Live tick simulator, P&L, risk alerts, and crash math
│   ├── utils/store.js            # MongoDB + in-memory fallback adapter
│   └── server.js                 # Express server entry point
└── frontend/
    └── src/
        ├── api.js                # Frontend API client
        ├── App.jsx               # Main 3-column terminal shell & KPI strip
        ├── index.css             # Institutional dark-mode styling
        └── components/
            ├── Sparkline.jsx         # Inline SVG intraday trend line
            ├── OrderTicket.jsx       # Order execution, trade journal form & price alerts
            ├── StressTestPanel.jsx   # Crash slider, drawdown table & sector risk bars
            └── StrategyJournal.jsx   # Strategy win-rate cards & filterable trade ledger
```
