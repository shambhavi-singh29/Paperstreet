import express from "express";
import { STRATEGIES } from "../data/stocks.js";
import {
  getMarketQuotes,
  getQuote,
  tickMarket,
  evaluateAlerts,
  computePortfolioSnapshot
} from "../utils/marketEngine.js";
import {
  getPortfolio,
  savePortfolio,
  resetPortfolio,
  getStorageMode
} from "../utils/store.js";

const router = express.Router();

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

function parseOptionalPositive(val) {
  if (val === "" || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? round2(n) : null;
}

// Health & metadata
router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    storage: getStorageMode(),
    strategies: STRATEGIES
  });
});

// Live market quotes + alert check
router.get("/market", async (req, res) => {
  try {
    const portfolio = await getPortfolio();
    const newlyTriggeredAlerts = evaluateAlerts(portfolio);
    if (newlyTriggeredAlerts.length > 0) {
      await savePortfolio(portfolio);
    }

    res.json({
      quotes: getMarketQuotes(),
      strategies: STRATEGIES,
      newlyTriggeredAlerts
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load market quotes." });
  }
});

// Manual market tick (handy for demoing live price changes & alerts)
router.post("/market/tick", async (req, res) => {
  try {
    tickMarket();
    const portfolio = await getPortfolio();
    const newlyTriggeredAlerts = evaluateAlerts(portfolio);
    if (newlyTriggeredAlerts.length > 0) {
      await savePortfolio(portfolio);
    }

    res.json({
      quotes: getMarketQuotes(),
      newlyTriggeredAlerts
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to advance market prices." });
  }
});

// Full portfolio snapshot (holdings, P&L, risk, journal, stress test)
router.get("/portfolio", async (req, res) => {
  try {
    const shock = req.query.shock !== undefined ? Number(req.query.shock) : -15;
    const portfolio = await getPortfolio();
    const newlyTriggeredAlerts = evaluateAlerts(portfolio);
    if (newlyTriggeredAlerts.length > 0) {
      await savePortfolio(portfolio);
    }

    const snapshot = computePortfolioSnapshot(portfolio, shock);
    res.json({
      ...snapshot,
      storage: getStorageMode(),
      strategies: STRATEGIES,
      newlyTriggeredAlerts
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to compute portfolio snapshot." });
  }
});

// Place a BUY or SELL order with Trade Journal metadata
router.post("/orders", async (req, res) => {
  try {
    const {
      symbol,
      side,
      orderType = "MARKET",
      quantity,
      limitPrice,
      strategy = "Swing",
      thesis = "",
      targetPrice,
      stopLoss,
      shock = -15
    } = req.body;

    const normalizedSymbol = String(symbol || "").toUpperCase().trim();
    const normalizedSide = String(side || "").toUpperCase().trim();
    const normalizedType = String(orderType || "MARKET").toUpperCase().trim();
    const qty = Number(quantity);

    const quote = getQuote(normalizedSymbol);
    if (!quote) {
      return res.status(400).json({ error: "Invalid stock symbol." });
    }
    if (!["BUY", "SELL"].includes(normalizedSide)) {
      return res.status(400).json({ error: "Order side must be BUY or SELL." });
    }
    if (!["MARKET", "LIMIT"].includes(normalizedType)) {
      return res.status(400).json({ error: "Order type must be MARKET or LIMIT." });
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({ error: "Quantity must be a positive whole number." });
    }

    let execPrice = quote.price;
    if (normalizedType === "LIMIT") {
      const parsedLimit = Number(limitPrice);
      if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
        return res.status(400).json({ error: "Enter a valid positive limit price." });
      }
      execPrice = round2(parsedLimit);
    }

    const total = round2(execPrice * qty);
    const portfolio = await getPortfolio();
    const holdings = [...(portfolio.holdings || [])];
    const orders = [...(portfolio.orders || [])];
    let cashBalance = round2(portfolio.cashBalance);
    let realizedPnL = null;

    const holdingIdx = holdings.findIndex((h) => h.symbol === normalizedSymbol);

    if (normalizedSide === "BUY") {
      if (cashBalance < total) {
        return res.status(400).json({
          error: `Insufficient virtual cash. Needed ₹${total.toLocaleString("en-IN")}, available ₹${cashBalance.toLocaleString("en-IN")}.`
        });
      }

      cashBalance = round2(cashBalance - total);

      if (holdingIdx === -1) {
        holdings.push({
          symbol: normalizedSymbol,
          quantity: qty,
          avgPrice: execPrice
        });
      } else {
        const existing = holdings[holdingIdx];
        const newQty = existing.quantity + qty;
        const newAvg = round2(
          (existing.quantity * existing.avgPrice + qty * execPrice) / newQty
        );
        holdings[holdingIdx] = {
          symbol: normalizedSymbol,
          quantity: newQty,
          avgPrice: newAvg
        };
      }
    } else {
      if (holdingIdx === -1 || holdings[holdingIdx].quantity < qty) {
        const owned = holdingIdx === -1 ? 0 : holdings[holdingIdx].quantity;
        return res.status(400).json({
          error: `Not enough shares to sell. You hold ${owned} share(s) of ${normalizedSymbol}.`
        });
      }

      const existing = holdings[holdingIdx];
      realizedPnL = round2((execPrice - existing.avgPrice) * qty);
      cashBalance = round2(cashBalance + total);

      const remainingQty = existing.quantity - qty;
      if (remainingQty === 0) {
        holdings.splice(holdingIdx, 1);
      } else {
        holdings[holdingIdx] = {
          ...existing,
          quantity: remainingQty
        };
      }
    }

    const newOrder = {
      id: `ord_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      symbol: normalizedSymbol,
      side: normalizedSide,
      orderType: normalizedType,
      quantity: qty,
      price: execPrice,
      total,
      strategy: String(strategy || "Swing").trim() || "Swing",
      thesis: String(thesis || "").trim().slice(0, 300),
      targetPrice: parseOptionalPositive(targetPrice),
      stopLoss: parseOptionalPositive(stopLoss),
      realizedPnL,
      timestamp: new Date().toISOString()
    };

    orders.push(newOrder);

    const updatedPortfolio = {
      ...portfolio,
      cashBalance,
      holdings,
      orders
    };

    const newlyTriggeredAlerts = evaluateAlerts(updatedPortfolio);
    await savePortfolio(updatedPortfolio);

    const snapshot = computePortfolioSnapshot(updatedPortfolio, Number(shock) || -15);

    res.status(201).json({
      order: newOrder,
      snapshot,
      newlyTriggeredAlerts
    });
  } catch (err) {
    res.status(500).json({ error: "Order execution failed." });
  }
});

// Dedicated stress-test endpoint
router.get("/stress-test", async (req, res) => {
  try {
    const shock = req.query.shock !== undefined ? Number(req.query.shock) : -15;
    const portfolio = await getPortfolio();
    const snapshot = computePortfolioSnapshot(portfolio, shock);

    res.json({
      stressTest: snapshot.stressTest,
      portfolioBeta: snapshot.summary.portfolioBeta,
      riskWarnings: snapshot.riskWarnings
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to run stress test." });
  }
});

// Create a watchlist price alert
router.post("/alerts", async (req, res) => {
  try {
    const { symbol, condition, targetPrice } = req.body;
    const normalizedSymbol = String(symbol || "").toUpperCase().trim();
    const normalizedCondition = String(condition || "").toUpperCase().trim();
    const parsedTarget = Number(targetPrice);

    if (!getQuote(normalizedSymbol)) {
      return res.status(400).json({ error: "Invalid stock symbol." });
    }
    if (!["ABOVE", "BELOW"].includes(normalizedCondition)) {
      return res.status(400).json({ error: "Condition must be ABOVE or BELOW." });
    }
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      return res.status(400).json({ error: "Enter a valid positive target price." });
    }

    const portfolio = await getPortfolio();
    const alerts = [...(portfolio.alerts || [])];

    const newAlert = {
      id: `alt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      symbol: normalizedSymbol,
      condition: normalizedCondition,
      targetPrice: round2(parsedTarget),
      triggered: false,
      triggeredAt: null
    };

    alerts.push(newAlert);
    const updatedPortfolio = { ...portfolio, alerts };
    const newlyTriggeredAlerts = evaluateAlerts(updatedPortfolio);
    await savePortfolio(updatedPortfolio);

    res.status(201).json({
      alert: newAlert,
      alerts: updatedPortfolio.alerts,
      newlyTriggeredAlerts
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create alert." });
  }
});

// Delete a price alert
router.delete("/alerts/:id", async (req, res) => {
  try {
    const portfolio = await getPortfolio();
    const alerts = (portfolio.alerts || []).filter((a) => a.id !== req.params.id);
    const updatedPortfolio = { ...portfolio, alerts };
    await savePortfolio(updatedPortfolio);

    res.json({ alerts });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete alert." });
  }
});

// Reset demo account back to starter capital & seeded trades
router.post("/portfolio/reset", async (req, res) => {
  try {
    const shock = req.body?.shock !== undefined ? Number(req.body.shock) : -15;
    const fresh = await resetPortfolio();
    const snapshot = computePortfolioSnapshot(fresh, shock);
    res.json({ ...snapshot, storage: getStorageMode(), strategies: STRATEGIES });
  } catch (err) {
    res.status(500).json({ error: "Failed to reset portfolio." });
  }
});

export default router;