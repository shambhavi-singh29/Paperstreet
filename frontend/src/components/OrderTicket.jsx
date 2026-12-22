import { useEffect, useState } from "react";
import { Bell, Plus, Trash2, ArrowUpRight, ArrowDownRight } from "lucide-react";

const formatINR = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

export default function OrderTicket({
  quote,
  holding,
  cashBalance,
  strategies = [],
  alerts = [],
  onPlaceOrder,
  onCreateAlert,
  onDeleteAlert
}) {
  const [side, setSide] = useState("BUY");
  const [orderType, setOrderType] = useState("MARKET");
  const [quantity, setQuantity] = useState(10);
  const [limitPrice, setLimitPrice] = useState("");
  const [strategy, setStrategy] = useState("Breakout");
  const [targetPrice, setTargetPrice] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [thesis, setThesis] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [alertCondition, setAlertCondition] = useState("ABOVE");
  const [alertPrice, setAlertPrice] = useState("");
  const [savingAlert, setSavingAlert] = useState(false);

  useEffect(() => {
    if (!quote) return;
    setLimitPrice(String(quote.price));
    setAlertPrice(String(Math.round(quote.price * 1.01 * 100) / 100));
  }, [quote?.symbol]);

  if (!quote) {
    return (
      <div className="panel">
        <div className="panel-body text-muted">Select a stock from the watchlist to trade.</div>
      </div>
    );
  }

  const execPrice =
    orderType === "LIMIT" && Number(limitPrice) > 0 ? Number(limitPrice) : quote.price;
  const qtyNum = Math.max(0, parseInt(quantity, 10) || 0);
  const orderValue = execPrice * qtyNum;
  const ownedQty = holding?.quantity || 0;

  let plannedRR = null;
  const tNum = Number(targetPrice);
  const sNum = Number(stopLoss);
  if (side === "BUY" && tNum > execPrice && sNum > 0 && sNum < execPrice) {
    plannedRR = ((tNum - execPrice) / (execPrice - sNum)).toFixed(2);
  }

  async function handleSubmitOrder(e) {
    e.preventDefault();
    if (qtyNum <= 0) return;

    setSubmitting(true);
    try {
      await onPlaceOrder({
        symbol: quote.symbol,
        side,
        orderType,
        quantity: qtyNum,
        limitPrice: orderType === "LIMIT" ? Number(limitPrice) : undefined,
        strategy,
        thesis,
        targetPrice: targetPrice ? Number(targetPrice) : null,
        stopLoss: stopLoss ? Number(stopLoss) : null
      });
      setThesis("");
      setTargetPrice("");
      setStopLoss("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddAlert(e) {
    e.preventDefault();
    const parsed = Number(alertPrice);
    if (!parsed || parsed <= 0) return;

    setSavingAlert(true);
    try {
      await onCreateAlert({
        symbol: quote.symbol,
        condition: alertCondition,
        targetPrice: parsed
      });
    } finally {
      setSavingAlert(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Order Execution + Trade Journal Panel */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">
              {quote.symbol}
              <span className="sector-tag">β {quote.beta.toFixed(2)}</span>
            </h3>
            <span className="text-muted" style={{ fontSize: 11.5 }}>
              {quote.name}
            </span>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="mono" style={{ fontWeight: 700, fontSize: 15 }}>
              {formatINR(quote.price)}
            </div>
            <div
              className={`mono ${quote.changePercent >= 0 ? "text-green" : "text-red"}`}
              style={{ fontSize: 11.5 }}
            >
              {quote.changePercent >= 0 ? "+" : ""}
              {quote.changePercent.toFixed(2)}%
            </div>
          </div>
        </div>

        <form className="panel-body" onSubmit={handleSubmitOrder}>
          <div className="side-toggle">
            <button
              type="button"
              className={`side-btn ${side === "BUY" ? "active-buy" : ""}`}
              onClick={() => setSide("BUY")}
            >
              BUY
            </button>
            <button
              type="button"
              className={`side-btn ${side === "SELL" ? "active-sell" : ""}`}
              onClick={() => setSide("SELL")}
            >
              SELL
            </button>
          </div>

          <div className="form-grid">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Quantity</label>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Order Type</label>
              <select value={orderType} onChange={(e) => setOrderType(e.target.value)}>
                <option value="MARKET">Market</option>
                <option value="LIMIT">Limit</option>
              </select>
            </div>
          </div>

          {orderType === "LIMIT" && (
            <div className="field">
              <label>Limit Price (₹)</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
                required
              />
            </div>
          )}

          <div className="field">
            <label>Strategy Tag (Trade Journal)</label>
            <select value={strategy} onChange={(e) => setStrategy(e.target.value)}>
              {(strategies.length ? strategies : ["Breakout", "Swing", "Value Dip", "Momentum"]).map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="form-grid">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Target (₹ opt.)</label>
              <input
                type="number"
                step="0.5"
                placeholder={String(Math.round(quote.price * 1.06))}
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Stop-Loss (₹ opt.)</label>
              <input
                type="number"
                step="0.5"
                placeholder={String(Math.round(quote.price * 0.96))}
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>Trade Thesis (optional)</label>
            <textarea
              rows={2}
              placeholder="Why are you taking this trade?"
              value={thesis}
              onChange={(e) => setThesis(e.target.value)}
            />
          </div>

          <div className="summary-box">
            <div className="summary-row">
              <span className="text-muted">Est. Order Value</span>
              <strong className="mono">{formatINR(orderValue)}</strong>
            </div>
            {side === "BUY" ? (
              <div className="summary-row">
                <span className="text-muted">Available Cash</span>
                <span className={`mono ${cashBalance < orderValue ? "text-red" : "text-green"}`}>
                  {formatINR(cashBalance)}
                </span>
              </div>
            ) : (
              <div className="summary-row">
                <span className="text-muted">Shares Held</span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="mono">{ownedQty}</span>
                  {ownedQty > 0 && (
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: "2px 7px", fontSize: 11 }}
                      onClick={() => setQuantity(ownedQty)}
                    >
                      Max
                    </button>
                  )}
                </div>
              </div>
            )}
            {plannedRR && (
              <div className="summary-row">
                <span className="text-muted">Planned Risk : Reward</span>
                <span className="badge badge-blue mono">1 : {plannedRR}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || qtyNum <= 0}
            className={`btn ${side === "BUY" ? "btn-buy" : "btn-sell"}`}
            style={{ width: "100%", padding: "10px 12px" }}
          >
            {side === "BUY" ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
            {submitting ? "Executing..." : `${side} ${qtyNum} ${quote.symbol}`}
          </button>
        </form>
      </div>

      {/* Price Alerts Panel */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">
            <Bell size={15} className="text-amber" />
            Watchlist Alerts
          </h3>
          <span className="badge badge-amber mono">{alerts.length}</span>
        </div>

        <div className="panel-body">
          <form onSubmit={handleAddAlert} style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            <select
              value={alertCondition}
              onChange={(e) => setAlertCondition(e.target.value)}
              style={{
                background: "var(--bg)",
                border: "1px solid var(--border)",
                color: "var(--text)",
                borderRadius: 8,
                padding: "6px 8px",
                fontSize: 12
              }}
            >
              <option value="ABOVE">Above</option>
              <option value="BELOW">Below</option>
            </select>
            <input
              type="number"
              step="0.5"
              value={alertPrice}
              onChange={(e) => setAlertPrice(e.target.value)}
              placeholder="Target ₹"
              style={{
                flex: 1,
                minWidth: 0,
                background: "var(--bg)",
                border: "1px solid var(--border)",
                color: "var(--text)",
                borderRadius: 8,
                padding: "6px 8px",
                fontSize: 12.5
              }}
              required
            />
            <button
              type="submit"
              className="btn btn-accent"
              disabled={savingAlert}
              title={`Add alert for ${quote.symbol}`}
            >
              <Plus size={14} />
            </button>
          </form>

          {alerts.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
              No alerts yet. Add a price trigger for {quote.symbol} above.
            </p>
          ) : (
            alerts.map((a) => (
              <div key={a.id} className={`alert-item ${a.triggered ? "triggered" : ""}`}>
                <div>
                  <strong className="mono">{a.symbol}</strong>{" "}
                  <span className="text-muted">{a.condition === "ABOVE" ? "≥" : "≤"}</span>{" "}
                  <span className="mono">{formatINR(a.targetPrice)}</span>
                  <div style={{ marginTop: 3 }}>
                    <span className={`badge ${a.triggered ? "badge-amber" : "badge-blue"}`}>
                      {a.triggered ? "TRIGGERED" : "WATCHING"}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: 6 }}
                  onClick={() => onDeleteAlert(a.id)}
                  aria-label="Delete alert"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}