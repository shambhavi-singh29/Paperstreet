import express from "express";
import cors from "cors";
import "dotenv/config";
import apiRoutes from "./routes/api.js";
import { initStore } from "./utils/store.js";
import { startMarketSimulation } from "./utils/marketEngine.js";

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    app: "PaperStreet API",
    status: "running",
    endpoints: ["/api/health", "/api/market", "/api/portfolio", "/api/orders", "/api/stress-test", "/api/alerts"]
  });
});

app.use("/api", apiRoutes);

async function start() {
  await initStore();
  startMarketSimulation(3000);

  app.listen(PORT, () => {
    console.log(`PaperStreet backend running on http://localhost:${PORT}`);
  });
}

start();