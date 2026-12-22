import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  BookOpen,
  Briefcase,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
  X
} from "lucide-react";
import { api } from "./api";
import Sparkline from "./components/Sparkline";
import OrderTicket from "./components/OrderTicket";
import StressTestPanel from "./components/StressTestPanel";
import StrategyJournal from "./components/StrategyJournal";

const formatINR = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

export default function App() {
  const [quotes, setQuotes] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [selectedSymbol, setSelectedSymbol] = useState("TCS");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("holdings");
  const [shock, setShock] = useState(-15);
  const [liveFeed, setLiveFeed] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState([]);

  const shockRef = useRef(shock);
  shockRef.current = shock;

  const pushToast = useCallback((message, type = "info") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const announceAlerts = useCallback(
    (triggered = []) => {
      triggered.forEach((a) => {
        pushToast(
          `Alert triggered: ${a.symbol} hit ${formatINR(a.currentPrice)} (${a.condition} ${formatINR(a.targetPrice)})`,
          "alert"
        );
      });
    },
    [pushToast]
  );

  const syncAll = useCallback(
    async (shockVal = shockRef.current) => {
      try {
        const [marketData, portfolioData] = await Promise.all([
          api.getMarket(),
          api.getPortfolio(shockVal)
        ]);
        setQuotes(marketData.quotes || []);
        setPortfolio(portfolioData);
        setError("");
        announceAlerts([
          ...(marketData.newlyTriggeredAlerts || []),
          ...(portfolioData.newlyTriggeredAlerts || [])
        ]);
      } catch (err) {
        setError(err.message || "Could not connect to PaperStreet backend on port 8080.");
      } finally {
        setLoading(false);
      }
    },
    [announceAlerts]
  );

  useEffect(() => {
    syncAll(shockRef.current);
  }, [syncAll]);

  useEffect(() => {
    if (!liveFeed) return;
    const id = setInterval(() => {
      syncAll(shockRef.current);
    }, 3500);
    return () => clearInterval(id);
  }, [liveFeed, syncAll]);

  async function handleManualTick() {
    try {
      const tickRes = await api.tickMarket();
      announceAlerts(tickRes.newlyTriggeredAlerts || []);
      await syncAll(shockRef.current);
    } catch (err) {
      pushToast(err.message || "Tick failed.", "error");
    }
  }

  async function handleShockChange(nextShock) {
    setShock(nextShock);
    try {
      const res = await api.getStressTest(nextShock);
      setPortfolio((prev) =>
        prev
          ? {
              ...prev,
              stressTest: res.stressTest,
              riskWarnings: res.riskWarnings
            }
          : prev
      );
    } catch {
      // Keep UI responsive; next poll syncs
    }
  }

  async function handlePlaceOrder(payload) {
    try {
      const res = await api.placeOrder({ ...payload, shock: shockRef.current });
      setPortfolio((prev) => ({
        ...(prev || {}),
        ...res.snapshot
      }));
      announceAlerts(res.newlyTriggeredAlerts || []);
      const ord = res.order;
      pushToast(
        `${ord.side} ${ord.quantity} ${ord.symbol} @ ${formatINR(ord.price)} logged under "${ord.strategy}"`,
        "success"
      );
    } catch (err) {
      pushToast(err.message || "Order rejected.", "error");
    }
  }

  async function handleCreateAlert(payload) {
    try {
      const res = await api.createAlert(payload);
      setPortfolio((prev) => (prev ? { ...prev, alerts: res.alerts } : prev));
      announceAlerts(res.newlyTriggeredAlerts || []);
      pushToast(
        `Alert set: ${payload.symbol} ${payload.condition} ${formatINR(payload.targetPrice)}`,
        "success"
      );
    } catch (err) {
      pushToast(err.message || "Could not create alert.", "error");
    }
  }

  async function handleDeleteAlert(id) {
    try {
      const res = await api.deleteAlert(id);
      setPortfolio((prev) => (prev ? { ...prev, alerts: res.alerts } : prev));
    } catch (err) {
      pushToast(err.message || "Could not delete alert.", "error");
    }
  }

  async function handleResetDemo() {
    try {
      const fresh = await api.resetPortfolio(shockRef.current);
      setPortfolio(fresh);
      pushToast("Demo account reset to ₹10,00,000 starter portfolio.", "info");
    } catch (err) {
      pushToast(err.message || "Reset failed.", "error");
    }
  }

  const filteredQuotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quotes;
    return quotes.filter(
      (s) =>
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
    );
  }, [quotes, search]);

  const selectedQuote =
    quotes.find((q) => q.symbol === selectedSymbol) || quotes[0] || null;
  const selectedHolding =
    portfolio?.holdings?.find((h) => h.symbol === selectedQuote?.symbol) || null;

  const summary = portfolio?.summary;
  const holdings = portfolio?.holdings || [];

  return (
    <div className="terminal-shell">
      {/* Top Navbar */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <TrendingUp size={18} />
          </div>
          <div>
            <h1>PaperStreet</h1>
            <span className="brand-sub">NSE Paper-Trading &amp; Portfolio Risk Terminal</span>
          </div>
          <span className="live-pill">
            <span className="live-dot" style={{ opacity: liveFeed ? 1 : 0.35 }} />
            {liveFeed ? "LIVE SIM" : "PAUSED"}
          </span>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setLiveFeed((v) => !v)}
          >
            {liveFeed ? <Pause size={14} /> : <Play size={14} />}
            {liveFeed ? "Pause Feed" : "Resume Feed"}
          </button>
          <button type="button" className="btn" onClick={handleManualTick}>
            <RefreshCw size={14} />
            Tick Prices
          </button>
          <button type="button" className="btn" onClick={handleResetDemo}>
            <RotateCcw size={14} />
            Reset Demo
          </button>
        </div>
      </header>

      {/* Error Banner */}
      {error && (
        <div style={{ padding: "12px 20px 0" }}>
          <div className="warning-card high" style={{ marginBottom: 0 }}>
            <strong>Connection issue:</strong> {error} — Make sure{" "}
            <code className="mono">npm run dev</code> is running in{" "}
            <code className="mono">paperstreet/backend</code>.
          </div>
        </div>
      )}

      {/* Top KPI Strip */}
      <section className="kpi-strip">
        <div className="kpi-card">
          <div className="kpi-label">Total Equity</div>
          <div className="kpi-value mono">{summary ? formatINR(summary.totalEquity) : "—"}</div>
          <div
            className={`kpi-sub mono ${
              (summary?.netPnL || 0) >= 0 ? "text-green" : "text-red"
            }`}
          >
            {summary
              ? `${summary.netPnL >= 0 ? "+" : ""}${formatINR(summary.netPnL)} (${
                  summary.netPnLPercent >= 0 ? "+" : ""
                }${summary.netPnLPercent.toFixed(2)}%)`
              : "Loading..."}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Available Cash</div>
          <div className="kpi-value mono">{summary ? formatINR(summary.cashBalance) : "—"}</div>
          <div className="kpi-sub text-muted mono">
            {summary ? `${summary.cashRatio.toFixed(1)}% cash buffer` : "—"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Unrealized P&amp;L</div>
          <div
            className={`kpi-value mono ${
              (summary?.totalUnrealizedPnL || 0) >= 0 ? "text-green" : "text-red"
            }`}
          >
            {summary
              ? `${summary.totalUnrealizedPnL >= 0 ? "+" : ""}${formatINR(
                  summary.totalUnrealizedPnL
                )}`
              : "—"}
          </div>
          <div className="kpi-sub text-muted mono">
            {summary
              ? `Invested ${formatINR(summary.totalInvested)}`
              : "—"}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Realized P&amp;L</div>
          <div
            className={`kpi-value mono ${
              (summary?.totalRealizedPnL || 0) >= 0 ? "text-green" : "text-red"
            }`}
          >
            {summary
              ? `${summary.totalRealizedPnL >= 0 ? "+" : ""}${formatINR(
                  summary.totalRealizedPnL
                )}`
              : "—"}
          </div>
          <div className="kpi-sub text-muted mono">
            Day P&amp;L:{" "}
            <span className={(summary?.totalDayPnL || 0) >= 0 ? "text-green" : "text-red"}>
              {summary
                ? `${summary.totalDayPnL >= 0 ? "+" : ""}${formatINR(summary.totalDayPnL)}`
                : "—"}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Portfolio Beta</div>
          <div className="kpi-value mono">
            {summary ? `${summary.portfolioBeta.toFixed(2)}x` : "—"}
          </div>
          <div className="kpi-sub text-muted">
            {summary
              ? summary.portfolioBeta > 1.2
                ? "High volatility"
                : summary.portfolioBeta >= 0.9
                ? "Market-aligned"
                : "Defensive tilt"
              : "—"}
          </div>
        </div>
      </section>

      {/* Main 3-Column Terminal Workspace */}
      <main className="workspace-grid">
        {/* Left Column: Live Market Watchlist */}
        <aside className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Activity size={15} className="text-green" />
              NSE Watchlist
            </h2>
            <span className="badge badge-blue mono">{filteredQuotes.length}</span>
          </div>
          <div style={{ padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
            <input
              type="text"
              className="search-input"
              placeholder="Search symbol or sector..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="watchlist-scroll">
            {loading && quotes.length === 0 ? (
              <div className="panel-body text-muted">Loading live NSE feed...</div>
            ) : (
              filteredQuotes.map((q) => {
                const isUp = q.changePercent >= 0;
                const isSelected = selectedQuote?.symbol === q.symbol;
                return (
                  <button
                    key={q.symbol}
                    type="button"
                    className={`quote-row ${isSelected ? "selected" : ""}`}
                    onClick={() => setSelectedSymbol(q.symbol)}
                  >
                    <div>
                      <div className="quote-symbol">
                        <span className="mono">{q.symbol}</span>
                        <span className="sector-tag">{q.sector}</span>
                      </div>
                      <div className="quote-name">{q.name}</div>
                    </div>
                    <Sparkline data={q.history} positive={isUp} />
                    <div className="quote-price mono">
                      {formatINR(q.price)}
                      <span className={`quote-change ${isUp ? "text-green" : "text-red"}`}>
                        {isUp ? "+" : ""}
                        {q.changePercent.toFixed(2)}%
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Center Column: Holdings / Risk Stress Test / Strategy Journal */}
        <section className="panel">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${activeTab === "holdings" ? "active" : ""}`}
              onClick={() => setActiveTab("holdings")}
            >
              <Briefcase size={15} />
              Holdings ({holdings.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "stress" ? "active" : ""}`}
              onClick={() => setActiveTab("stress")}
            >
              <ShieldAlert size={15} />
              Risk &amp; Crash Simulator
              {(portfolio?.riskWarnings?.length || 0) > 0 && (
                <span className="badge badge-amber">{portfolio.riskWarnings.length}</span>
              )}
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "journal" ? "active" : ""}`}
              onClick={() => setActiveTab("journal")}
            >
              <BookOpen size={15} />
              Strategy Journal ({portfolio?.orders?.length || 0})
            </button>
          </div>

          <div className="panel-body">
            {activeTab === "holdings" && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Stock</th>
                      <th>Sector</th>
                      <th className="num">Qty</th>
                      <th className="num">Avg Cost</th>
                      <th className="num">LTP</th>
                      <th className="num">Current Val</th>
                      <th className="num">P&amp;L</th>
                      <th className="num">Weight</th>
                      <th className="num">Beta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="text-muted"
                          style={{ textAlign: "center", padding: 24 }}
                        >
                          No open holdings. Select any stock from the watchlist to place your first
                          paper trade.
                        </td>
                      </tr>
                    ) : (
                      holdings.map((h) => {
                        const isPos = h.unrealizedPnL >= 0;
                        return (
                          <tr
                            key={h.symbol}
                            style={{ cursor: "pointer" }}
                            onClick={() => setSelectedSymbol(h.symbol)}
                            title={`Click to load ${h.symbol} in Order Ticket`}
                          >
                            <td>
                              <strong className="mono">{h.symbol}</strong>
                            </td>
                            <td>
                              <span className="sector-tag">{h.sector}</span>
                            </td>
                            <td className="num mono">{h.quantity}</td>
                            <td className="num mono">{formatINR(h.avgPrice)}</td>
                            <td className="num mono">{formatINR(h.currentPrice)}</td>
                            <td className="num mono">{formatINR(h.currentValue)}</td>
                            <td
                              className={`num mono ${isPos ? "text-green" : "text-red"}`}
                              style={{ fontWeight: 600 }}
                            >
                              {isPos ? "+" : ""}
                              {formatINR(h.unrealizedPnL)}{" "}
                              <span style={{ fontSize: 11 }}>
                                ({isPos ? "+" : ""}
                                {h.unrealizedPnLPercent.toFixed(2)}%)
                              </span>
                            </td>
                            <td className="num mono">{h.weight.toFixed(1)}%</td>
                            <td className="num mono">{h.beta.toFixed(2)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "stress" && (
              <StressTestPanel
                stressTest={portfolio?.stressTest}
                sectorAllocation={portfolio?.sectorAllocation || []}
                riskWarnings={portfolio?.riskWarnings || []}
                portfolioBeta={summary?.portfolioBeta || 0}
                shock={shock}
                onShockChange={handleShockChange}
              />
            )}

            {activeTab === "journal" && (
              <StrategyJournal
                strategyAnalytics={portfolio?.strategyAnalytics || []}
                orders={portfolio?.orders || []}
              />
            )}
          </div>
        </section>

        {/* Right Column: Order Execution + Trade Journal Ticket + Price Alerts */}
        <aside className="order-column">
          <OrderTicket
            quote={selectedQuote}
            holding={selectedHolding}
            cashBalance={summary?.cashBalance ?? 0}
            strategies={portfolio?.strategies || []}
            alerts={portfolio?.alerts || []}
            onPlaceOrder={handlePlaceOrder}
            onCreateAlert={handleCreateAlert}
            onDeleteAlert={handleDeleteAlert}
          />
        </aside>
      </main>

      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div className="toast-stack">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.type}`}>
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--muted)",
                  cursor: "pointer",
                  padding: 0
                }}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}