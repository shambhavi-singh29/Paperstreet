import mongoose from "mongoose";

const HoldingSchema = new mongoose.Schema(
  {
    symbol: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    avgPrice: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    symbol: { type: String, required: true },
    side: { type: String, enum: ["BUY", "SELL"], required: true },
    orderType: { type: String, enum: ["MARKET", "LIMIT"], default: "MARKET" },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true },
    strategy: { type: String, default: "Swing" },
    thesis: { type: String, default: "" },
    targetPrice: { type: Number, default: null },
    stopLoss: { type: Number, default: null },
    realizedPnL: { type: Number, default: null },
    timestamp: { type: String, required: true }
  },
  { _id: false }
);

const AlertSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    symbol: { type: String, required: true },
    condition: { type: String, enum: ["ABOVE", "BELOW"], required: true },
    targetPrice: { type: Number, required: true },
    triggered: { type: Boolean, default: false },
    triggeredAt: { type: String, default: null }
  },
  { _id: false }
);

const PortfolioSchema = new mongoose.Schema({
  accountId: { type: String, required: true, unique: true, default: "demo" },
  startingCapital: { type: Number, default: 1000000 },
  cashBalance: { type: Number, default: 1000000 },
  holdings: { type: [HoldingSchema], default: [] },
  orders: { type: [OrderSchema], default: [] },
  alerts: { type: [AlertSchema], default: [] },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model("Portfolio", PortfolioSchema);