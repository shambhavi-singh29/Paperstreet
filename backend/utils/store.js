import mongoose from "mongoose";
import Portfolio from "../models/Portfolio.js";
import { createInitialDemoState } from "../data/stocks.js";

let useMongo = false;
let memoryPortfolio = createInitialDemoState();

export async function initStore() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.log("Running in instant in-memory demo mode (no MONGODB_URI set).");
    useMongo = false;
    return;
  }

  try {
    await mongoose.connect(uri);
    useMongo = true;
    console.log("Connected to MongoDB.");
  } catch (err) {
    console.warn("MongoDB connection failed; falling back to in-memory mode:", err.message);
    useMongo = false;
  }
}

export function getStorageMode() {
  return useMongo ? "mongodb" : "in-memory";
}

export async function getPortfolio(accountId = "demo") {
  if (!useMongo) {
    return memoryPortfolio;
  }

  let doc = await Portfolio.findOne({ accountId }).lean();
  if (!doc) {
    const seed = createInitialDemoState();
    const created = await Portfolio.create({ accountId, ...seed });
    doc = created.toObject();
  }
  return doc;
}

export async function savePortfolio(updated, accountId = "demo") {
  if (!useMongo) {
    memoryPortfolio = {
      startingCapital: updated.startingCapital,
      cashBalance: updated.cashBalance,
      holdings: updated.holdings,
      orders: updated.orders,
      alerts: updated.alerts
    };
    return memoryPortfolio;
  }

  const doc = await Portfolio.findOneAndUpdate(
    { accountId },
    {
      startingCapital: updated.startingCapital,
      cashBalance: updated.cashBalance,
      holdings: updated.holdings,
      orders: updated.orders,
      alerts: updated.alerts,
      updatedAt: new Date()
    },
    { new: true, upsert: true }
  ).lean();

  return doc;
}

export async function resetPortfolio(accountId = "demo") {
  const fresh = createInitialDemoState();
  return savePortfolio(fresh, accountId);
}