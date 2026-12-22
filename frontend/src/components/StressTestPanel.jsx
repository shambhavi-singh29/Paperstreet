import { AlertTriangle, CheckCircle2, PieChart, ShieldAlert } from "lucide-react";

const formatINR = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const PRESET_SHOCKS = [-5, -10, -20, -35];

function getSeverityBadge(severity) {
  if (severity === "CRITICAL") return "badge-red";
  if (severity === "ELEVATED") return "badge-amber";
  return "badge-green";
}

export default function StressTestPanel({
  stressTest,
  sectorAllocation = [],
  riskWarnings = [],
  portfolioBeta = 0,
  shock = -15,
  onShockChange
}) {
  const breakdown = stressTest?.breakdown || [];
  const worstHit = stressTest?.worstHit;
  const severity = stressTest?.severity || "LOW";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Interactive Market-Crash Stress-Test Simulator */}
      <div className="stress-box">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap"
          }}
        >
          <div>
            <h3 className="panel-title" style={{ fontSize: 14.5 }}>
              <ShieldAlert size={16} className="text-red" />
              Market-Crash Stress Test
            </h3>
            <p className="text-muted" style={{ fontSize: 12, margin: "4px 0 0" }}>
              Simulates a broader market drop scaled by each stock&apos;s beta (volatility sensitivity).
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="badge badge-blue mono">Portfolio β {Number(portfolioBeta).toFixed(2)}</span>
            <span className={`badge ${getSeverityBadge(severity)}`}>{severity} RISK</span>
          </div>
        </div>

        <div className="slider-row">
          <span className="mono text-red" style={{ fontSize: 12.5, fontWeight: 700, minWidth: 44 }}>
            -35%
          </span>
          <input
            type="range"
            min="-35"
            max="0"
            step="1"
            value={shock}
            onChange={(e) => onShockChange(Number(e.target.value))}
            aria-label="Market shock percentage"
          />
          <span className="mono text-green" style={{ fontSize: 12.5, fontWeight: 700, minWidth: 26 }}>
            0%
          </span>
          <strong className="mono text-red" style={{ fontSize: 16, minWidth: 54, textAlign: "right" }}>
            {shock}%
          </strong>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {PRESET_SHOCKS.map((val) => (
            <button
              key={val}
              type="button"
              className={`btn ${shock === val ? "btn-sell" : ""}`}
              style={{ padding: "4px 10px", fontSize: 11.5 }}
              onClick={() => onShockChange(val)}
            >
              {val}% Shock
            </button>
          ))}
        </div>

        <div className="stress-metrics">
          <div className="mini-card">
            <div className="text-muted" style={{ fontSize: 11, textTransform: "uppercase" }}>
              Projected Equity
            </div>
            <div className="mono" style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
              {formatINR(stressTest?.stressedEquity)}
            </div>
            <div className="text-muted mono" style={{ fontSize: 11, marginTop: 3 }}>
              From {formatINR(stressTest?.currentEquity)}
            </div>
          </div>

          <div className="mini-card">
            <div className="text-muted" style={{ fontSize: 11, textTransform: "uppercase" }}>
              Projected Drawdown
            </div>
            <div className="mono text-red" style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
              {formatINR(stressTest?.totalProjectedLoss)}
            </div>
            <div className="mono text-red" style={{ fontSize: 11, marginTop: 3 }}>
              {Number(stressTest?.equityDrawdownPct || 0).toFixed(2)}% of total equity
            </div>
          </div>

          <div className="mini-card">
            <div className="text-muted" style={{ fontSize: 11, textTransform: "uppercase" }}>
              Worst-Hit Holding
            </div>
            {worstHit ? (
              <>
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                  {worstHit.symbol}
                </div>
                <div className="mono text-red" style={{ fontSize: 11, marginTop: 3 }}>
                  {formatINR(worstHit.projectedLoss)} ({worstHit.betaAdjustedDropPct}%)
                </div>
              </>
            ) : (
              <div className="text-muted" style={{ fontSize: 12.5, marginTop: 6 }}>
                No active holdings
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Per-Holding Shock Impact Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Stock</th>
              <th>Sector</th>
              <th className="num">Beta</th>
              <th className="num">Current Value</th>
              <th className="num">β-Adj. Drop</th>
              <th className="num">Stressed Price</th>
              <th className="num">Est. Impact</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-muted" style={{ textAlign: "center", padding: 18 }}>
                  Buy stocks to simulate portfolio drawdowns.
                </td>
              </tr>
            ) : (
              breakdown.map((row) => (
                <tr key={row.symbol}>
                  <td>
                    <strong className="mono">{row.symbol}</strong>
                  </td>
                  <td>
                    <span className="sector-tag">{row.sector}</span>
                  </td>
                  <td className="num mono">{Number(row.beta).toFixed(2)}</td>
                  <td className="num mono">{formatINR(row.currentValue)}</td>
                  <td className="num mono text-red">{Number(row.betaAdjustedDropPct).toFixed(2)}%</td>
                  <td className="num mono">{formatINR(row.stressedPrice)}</td>
                  <td className="num mono text-red" style={{ fontWeight: 600 }}>
                    {formatINR(row.projectedLoss)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Sector Concentration + Active Risk Warnings */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 14
        }}
      >
        <div className="stress-box" style={{ marginBottom: 0 }}>
          <h4 className="panel-title" style={{ marginBottom: 12 }}>
            <PieChart size={15} className="text-muted" />
            Sector Concentration
          </h4>
          {sectorAllocation.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 12.5, margin: 0 }}>
              No sector exposure yet.
            </p>
          ) : (
            <div className="sector-bar-list">
              {sectorAllocation.map((sec) => {
                const isOverweight = sec.weight > 35;
                return (
                  <div key={sec.sector}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12.5
                      }}
                    >
                      <span>
                        <strong>{sec.sector}</strong>{" "}
                        <span className="text-muted">({sec.holdingsCount})</span>
                      </span>
                      <span className={`mono ${isOverweight ? "text-amber" : ""}`}>
                        {Number(sec.weight).toFixed(1)}% · {formatINR(sec.value)}
                      </span>
                    </div>
                    <div className="sector-bar-track">
                      <div
                        className={`sector-bar-fill ${isOverweight ? "warn" : ""}`}
                        style={{ width: `${Math.min(100, sec.weight)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="stress-box" style={{ marginBottom: 0 }}>
          <h4 className="panel-title" style={{ marginBottom: 12 }}>
            <AlertTriangle size={15} className="text-amber" />
            Risk Alerts ({riskWarnings.length})
          </h4>
          {riskWarnings.length === 0 ? (
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                padding: 10,
                borderRadius: 8,
                background: "var(--green-soft)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                fontSize: 12.5
              }}
            >
              <CheckCircle2 size={16} className="text-green" style={{ flexShrink: 0, marginTop: 1 }} />
              <span>
                No concentration or high-beta alerts triggered. Sector weights are under 35% and
                single-stock exposure is under 25%.
              </span>
            </div>
          ) : (
            riskWarnings.map((w, idx) => (
              <div
                key={`${w.title}-${idx}`}
                className={`warning-card ${w.level === "HIGH" ? "high" : ""}`}
              >
                <div style={{ fontWeight: 700, marginBottom: 3 }}>{w.title}</div>
                <div className="text-muted" style={{ fontSize: 12 }}>
                  {w.detail}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}