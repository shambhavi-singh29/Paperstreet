import { STOCKS_CATALOG } from "../data/stocks.js";

const marketState = new Map();

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

// Initialize quotes with a realistic 20-point intraday history for sparklines
function initMarket() {
  for (const stock of STOCKS_CATALOG) {
    const history = [];
    let p = stock.basePrice * (1 + (Math.random() - 0.5) * 0.012);
    for (let i = 0; i < 20; i++) {
      const step = (Math.random() - 0.49) * 0.004 * stock.beta;
      p = Math.max(stock.basePrice * 0.9, p * (1 + step));
      history.push(round2(p));
    }
    const current = history[history.length - 1];
    const open = stock.basePrice;
    const high = Math.max(open, ...history);
    const low = Math.min(open, ...history);
    const change = round2(current - open);
    const changePercent = round2((change / open) * 100);

    marketState.set(stock.symbol, {
      ...stock,
      open: round2(open),
      price: current,
      high: round2(high),
      low: round2(low),
      change,
      changePercent,
      history
    });
  }
}

initMarket();

export function tickMarket() {
  for (const [symbol, q] of marketState.entries()) {
    // Mean-reverting random walk scaled by stock beta
    const drift = ((q.basePrice - q.price) / q.basePrice) * 0.05;
    const noise = (Math.random() - 0.5) * 0.0045 * q.beta;
    const nextPrice = round2(Math.max(q.basePrice * 0.75, q.price * (1 + drift + noise)));

    const history = [...q.history.slice(-29), nextPrice];
    const high = round2(Math.max(q.high, nextPrice));
    const low = round2(Math.min(q.low, nextPrice));
    const change = round2(nextPrice - q.open);
    const changePercent = round2((change / q.open) * 100);

    marketState.set(symbol, {
      ...q,
      price: nextPrice,
      high,
      low,
      change,
      changePercent,
      history
    });
  }
}

let tickerHandle = null;

export function startMarketSimulation(intervalMs = 3000) {
  if (tickerHandle) return;
  tickerHandle = setInterval(tickMarket, intervalMs);
}

export function getMarketQuotes() {
  return Array.from(marketState.values());
}

export function getQuote(symbol) {
  return marketState.get(String(symbol || "").toUpperCase()) || null;
}

export function evaluateAlerts(portfolio) {
  const newlyTriggered = [];
  for (const alert of portfolio.alerts || []) {
    if (alert.triggered) continue;
    const quote = getQuote(alert.symbol);
    if (!quote) continue;

    const hitAbove = alert.condition === "ABOVE" && quote.price >= alert.targetPrice;
    const hitBelow = alert.condition === "BELOW" && quote.price <= alert.targetPrice;

    if (hitAbove || hitBelow) {
      alert.triggered = true;
      alert.triggeredAt = new Date().toISOString();
      newlyTriggered.push({ ...alert, currentPrice: quote.price });
    }
  }
  return newlyTriggered;
}

export function computeStressTest(enrichedHoldings, cashBalance, shockPercent = -15) {
  const clampedShock = Math.max(-50, Math.min(0, Number(shockPercent) || 0));
  const totalCurrentHoldings = enrichedHoldings.reduce((sum, h) => sum + h.currentValue, 0);
  const currentEquity = round2(totalCurrentHoldings + cashBalance);

  const breakdown = enrichedHoldings.map((h) => {
    const betaAdjustedDropPct = Math.max(-95, round2(clampedShock * h.beta));
    const stressedPrice = round2(h.currentPrice * (1 + betaAdjustedDropPct / 100));
    const stressedValue = round2(stressedPrice * h.quantity);
    const projectedLoss = round2(stressedValue - h.currentValue);

    return {
      symbol: h.symbol,
      name: h.name,
      sector: h.sector,
      beta: h.beta,
      currentValue: h.currentValue,
      betaAdjustedDropPct,
      stressedPrice,
      stressedValue,
      projectedLoss
    };
  });

  breakdown.sort((a, b) => a.projectedLoss - b.projectedLoss);

  const stressedHoldingsValue = round2(breakdown.reduce((sum, b) => sum + b.stressedValue, 0));
  const totalProjectedLoss = round2(stressedHoldingsValue - totalCurrentHoldings);
  const stressedEquity = round2(stressedHoldingsValue + cashBalance);
  const equityDrawdownPct = currentEquity > 0 ? round2((totalProjectedLoss / currentEquity) * 100) : 0;

  let severity = "LOW";
  if (Math.abs(equityDrawdownPct) >= 20) severity = "CRITICAL";
  else if (Math.abs(equityDrawdownPct) >= 10) severity = "ELEVATED";

  return {
    shockPercent: clampedShock,
    currentEquity,
    stressedEquity,
    totalProjectedLoss,
    equityDrawdownPct,
    severity,
    worstHit: breakdown[0] || null,
    breakdown
  };
}

export function computeStrategyAnalytics(orders = []) {
  const map = new Map();

  for (const order of orders) {
    const key = order.strategy || "Untagged";
    if (!map.has(key)) {
      map.set(key, {
        strategy: key,
        totalOrders: 0,
        closedTrades: 0,
        wins: 0,
        losses: 0,
        grossProfit: 0,
        grossLoss: 0,
        netPnL: 0,
        plannedRRSum: 0,
        plannedRRCount: 0
      });
    }
    const stat = map.get(key);
    stat.totalOrders += 1;

    if (order.side === "BUY" && order.targetPrice && order.stopLoss && order.price > order.stopLoss) {
      const reward = order.targetPrice - order.price;
      const risk = order.price - order.stopLoss;
      if (risk > 0 && reward > 0) {
        stat.plannedRRSum += reward / risk;
        stat.plannedRRCount += 1;
      }
    }

    if (order.side === "SELL" && typeof order.realizedPnL === "number") {
      stat.closedTrades += 1;
      stat.netPnL = round2(stat.netPnL + order.realizedPnL);
      if (order.realizedPnL >= 0) {
        stat.wins += 1;
        stat.grossProfit = round2(stat.grossProfit + order.realizedPnL);
      } else {
        stat.losses += 1;
        stat.grossLoss = round2(stat.grossLoss + Math.abs(order.realizedPnL));
      }
    }
  }

  return Array.from(map.values())
    .map((s) => ({
      strategy: s.strategy,
      totalOrders: s.totalOrders,
      closedTrades: s.closedTrades,
      wins: s.wins,
      losses: s.losses,
      winRate: s.closedTrades > 0 ? round2((s.wins / s.closedTrades) * 100) : null,
      netPnL: s.netPnL,
      profitFactor:
        s.grossLoss > 0 ? round2(s.grossProfit / s.grossLoss) : s.grossProfit > 0 ? 99 : null,
      avgPlannedRR: s.plannedRRCount > 0 ? round2(s.plannedRRSum / s.plannedRRCount) : null
    }))
    .sort((a, b) => b.netPnL - a.netPnL);
}

export function computePortfolioSnapshot(portfolio, shockPercent = -15) {
  const enrichedHoldings = (portfolio.holdings || [])
    .filter((h) => h.quantity > 0)
    .map((h) => {
      const quote = getQuote(h.symbol);
      const currentPrice = quote ? quote.price : h.avgPrice;
      const investedValue = round2(h.quantity * h.avgPrice);
      const currentValue = round2(h.quantity * currentPrice);
      const unrealizedPnL = round2(currentValue - investedValue);
      const unrealizedPnLPercent =
        investedValue > 0 ? round2((unrealizedPnL / investedValue) * 100) : 0;
      const dayPnL = quote ? round2((quote.price - quote.open) * h.quantity) : 0;

      return {
        symbol: h.symbol,
        name: quote?.name || h.symbol,
        sector: quote?.sector || "Other",
        beta: quote?.beta ?? 1.0,
        quantity: h.quantity,
        avgPrice: round2(h.avgPrice),
        currentPrice,
        investedValue,
        currentValue,
        unrealizedPnL,
        unrealizedPnLPercent,
        dayPnL,
        weight: 0
      };
    });

  const totalInvested = round2(enrichedHoldings.reduce((s, h) => s + h.investedValue, 0));
  const currentHoldingsValue = round2(enrichedHoldings.reduce((s, h) => s + h.currentValue, 0));
  const totalUnrealizedPnL = round2(currentHoldingsValue - totalInvested);
  const totalDayPnL = round2(enrichedHoldings.reduce((s, h) => s + h.dayPnL, 0));
  const totalRealizedPnL = round2(
    (portfolio.orders || []).reduce(
      (s, o) => s + (typeof o.realizedPnL === "number" ? o.realizedPnL : 0),
      0
    )
  );

  const cashBalance = round2(portfolio.cashBalance);
  const totalEquity = round2(cashBalance + currentHoldingsValue);
  const netPnL = round2(totalEquity - portfolio.startingCapital);
  const netPnLPercent =
    portfolio.startingCapital > 0 ? round2((netPnL / portfolio.startingCapital) * 100) : 0;

  let weightedBeta = 0;
  const sectorMap = new Map();

  for (const h of enrichedHoldings) {
    h.weight = currentHoldingsValue > 0 ? round2((h.currentValue / currentHoldingsValue) * 100) : 0;
    weightedBeta += (h.weight / 100) * h.beta;

    const prev = sectorMap.get(h.sector) || { sector: h.sector, value: 0, holdingsCount: 0 };
    prev.value = round2(prev.value + h.currentValue);
    prev.holdingsCount += 1;
    sectorMap.set(h.sector, prev);
  }

  const sectorAllocation = Array.from(sectorMap.values())
    .map((sec) => ({
      ...sec,
      weight: currentHoldingsValue > 0 ? round2((sec.value / currentHoldingsValue) * 100) : 0
    }))
    .sort((a, b) => b.weight - a.weight);

  const portfolioBeta = round2(weightedBeta);

  const riskWarnings = [];
  for (const sec of sectorAllocation) {
    if (sec.weight > 35) {
      riskWarnings.push({
        level: "HIGH",
        title: `Sector Concentration: ${sec.sector} (${sec.weight}%)`,
        detail: `Exceeds the 35% single-sector threshold. Consider diversifying into defensive sectors.`
      });
    }
  }
  for (const h of enrichedHoldings) {
    if (h.weight > 25) {
      riskWarnings.push({
        level: "MEDIUM",
        title: `Single-Stock Exposure: ${h.symbol} (${h.weight}%)`,
        detail: `More than 25% of invested equity is tied to one stock.`
      });
    }
  }
  if (portfolioBeta > 1.2) {
    riskWarnings.push({
      level: "MEDIUM",
      title: `Elevated Volatility (Beta ${portfolioBeta})`,
      detail: `Your holdings swing ~${Math.round((portfolioBeta - 1) * 100)}% harder than the broader NIFTY market.`
    });
  }

  return {
    summary: {
      startingCapital: portfolio.startingCapital,
      cashBalance,
      totalInvested,
      currentHoldingsValue,
      totalEquity,
      totalUnrealizedPnL,
      totalUnrealizedPnLPercent:
        totalInvested > 0 ? round2((totalUnrealizedPnL / totalInvested) * 100) : 0,
      totalRealizedPnL,
      totalDayPnL,
      netPnL,
      netPnLPercent,
      portfolioBeta,
      cashRatio: totalEquity > 0 ? round2((cashBalance / totalEquity) * 100) : 100
    },
    holdings: enrichedHoldings,
    sectorAllocation,
    riskWarnings,
    strategyAnalytics: computeStrategyAnalytics(portfolio.orders),
    stressTest: computeStressTest(enrichedHoldings, cashBalance, shockPercent),
    orders: [...(portfolio.orders || [])].sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    ),
    alerts: portfolio.alerts || []
  };
}