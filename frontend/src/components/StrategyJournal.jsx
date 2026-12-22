import { useState } from "react";
import { BookOpen, Filter } from "lucide-react";

const formatINR = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function StrategyJournal({ strategyAnalytics = [], orders = [] }) {
  const [selectedStrategy, setSelectedStrategy] = useState("ALL");

  const strategyNames = Array.from(
    new Set(orders.map((o) => o.strategy || "Untagged"))
  );

  const filteredOrders =
    selectedStrategy === "ALL"
      ? orders
      : orders.filter((o) => (o.strategy || "Untagged") === selectedStrategy);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Strategy Performance Cards */}
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
            flexWrap: "wrap",
            gap: 8
          }}
        >
          <h3 className="panel-title">
            <BookOpen size={15} className="text-muted" />
            Strategy Performance Breakdown
          </h3>
          <span className="text-muted" style={{ fontSize: 12 }}>
            Win rates &amp; profit factor update automatically when you close (SELL) positions
          </span>
        </div>

        {strategyAnalytics.length === 0 ? (
          <div className="stress-box" style={{ marginBottom: 0 }}>
            <p className="text-muted" style={{ margin: 0, fontSize: 13 }}>
              Place your first tagged trade to start tracking strategy analytics.
            </p>
          </div>
        ) : (
          <div className="strategy-grid" style={{ marginBottom: 0 }}>
            {strategyAnalytics.map((stat) => {
              const pnlPositive = stat.netPnL >= 0;
              return (
                <div
                  key={stat.strategy}
                  className="strategy-card"
                  style={{
                    cursor: "pointer",
                    borderColor:
                      selectedStrategy === stat.strategy ? "var(--accent)" : "var(--border)"
                  }}
                  onClick={() =>
                    setSelectedStrategy((prev) =>
                      prev === stat.strategy ? "ALL" : stat.strategy
                    )
                  }
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8
                    }}
                  >
                    <strong style={{ fontSize: 13.5 }}>{stat.strategy}</strong>
                    <span className="badge badge-blue mono">{stat.totalOrders} orders</span>
                  </div>

                  <div
                    className={`mono ${
                      stat.closedTrades === 0
                        ? "text-muted"
                        : pnlPositive
                        ? "text-green"
                        : "text-red"
                    }`}
                    style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}
                  >
                    {stat.closedTrades === 0
                      ? "Open positions"
                      : `${pnlPositive ? "+" : ""}${formatINR(stat.netPnL)}`}
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 6,
                      fontSize: 11.5
                    }}
                  >
                    <div>
                      <span className="text-muted">Win Rate</span>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {stat.winRate !== null ? `${stat.winRate.toFixed(0)}%` : "—"}
                        {stat.closedTrades > 0 && (
                          <span className="text-muted">
                            {" "}
                            ({stat.wins}W/{stat.losses}L)
                          </span>
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-muted">Planned R:R</span>
                      <div className="mono" style={{ fontWeight: 600 }}>
                        {stat.avgPlannedRR !== null ? `1 : ${stat.avgPlannedRR}` : "—"}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <span
          className="text-muted"
          style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, marginRight: 4 }}
        >
          <Filter size={13} />
          Filter Log:
        </span>
        <button
          type="button"
          className={`btn ${selectedStrategy === "ALL" ? "btn-accent" : ""}`}
          style={{ padding: "4px 10px", fontSize: 11.5 }}
          onClick={() => setSelectedStrategy("ALL")}
        >
          All ({orders.length})
        </button>
        {strategyNames.map((name) => (
          <button
            key={name}
            type="button"
            className={`btn ${selectedStrategy === name ? "btn-accent" : ""}`}
            style={{ padding: "4px 10px", fontSize: 11.5 }}
            onClick={() => setSelectedStrategy(name)}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Trade Journal Ledger */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Stock</th>
              <th>Side</th>
              <th>Strategy</th>
              <th className="num">Qty</th>
              <th className="num">Exec Price</th>
              <th className="num">Realized P&amp;L</th>
              <th>Thesis / Notes</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-muted" style={{ textAlign: "center", padding: 18 }}>
                  No trades match this filter yet.
                </td>
              </tr>
            ) : (
              filteredOrders.map((ord) => (
                <tr key={ord.id}>
                  <td className="mono text-muted" style={{ fontSize: 11.5 }}>
                    {formatDateTime(ord.timestamp)}
                  </td>
                  <td>
                    <strong className="mono">{ord.symbol}</strong>
                  </td>
                  <td>
                    <span
                      className={`badge ${ord.side === "BUY" ? "badge-green" : "badge-red"}`}
                    >
                      {ord.side}
                    </span>
                  </td>
                  <td>
                    <span className="sector-tag">{ord.strategy || "Untagged"}</span>
                  </td>
                  <td className="num mono">{ord.quantity}</td>
                  <td className="num mono">{formatINR(ord.price)}</td>
                  <td className="num mono">
                    {typeof ord.realizedPnL === "number" ? (
                      <span
                        className={ord.realizedPnL >= 0 ? "text-green" : "text-red"}
                        style={{ fontWeight: 600 }}
                      >
                        {ord.realizedPnL >= 0 ? "+" : ""}
                        {formatINR(ord.realizedPnL)}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td
                    style={{
                      whiteSpace: "normal",
                      minWidth: 210,
                      maxWidth: 320,
                      fontSize: 12,
                      color: "var(--muted)"
                    }}
                  >
                    {ord.thesis || "—"}
                    {(ord.targetPrice || ord.stopLoss) && (
                      <div className="mono" style={{ fontSize: 11, marginTop: 3 }}>
                        {ord.targetPrice ? `T: ₹${ord.targetPrice} ` : ""}
                        {ord.stopLoss ? `SL: ₹${ord.stopLoss}` : ""}
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}