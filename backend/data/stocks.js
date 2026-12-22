export const STOCKS_CATALOG = [
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", basePrice: 4120.5, beta: 0.84 },
  { symbol: "INFY", name: "Infosys Ltd", sector: "IT", basePrice: 1895.0, beta: 0.92 },
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy", basePrice: 2940.0, beta: 1.12 },
  { symbol: "HDFCBANK", name: "HDFC Bank Ltd", sector: "Banking", basePrice: 1710.25, beta: 1.05 },
  { symbol: "ICICIBANK", name: "ICICI Bank Ltd", sector: "Banking", basePrice: 1285.4, beta: 1.14 },
  { symbol: "BAJFINANCE", name: "Bajaj Finance Ltd", sector: "Finance", basePrice: 7240.0, beta: 1.48 },
  { symbol: "TATAMOTORS", name: "Tata Motors Ltd", sector: "Auto", basePrice: 965.8, beta: 1.56 },
  { symbol: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Pharma", basePrice: 1845.6, beta: 0.72 },
  { symbol: "ITC", name: "ITC Ltd", sector: "FMCG", basePrice: 492.3, beta: 0.64 },
  { symbol: "BHARTIARTL", name: "Bharti Airtel Ltd", sector: "Telecom", basePrice: 1620.0, beta: 0.88 },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Infra", basePrice: 3680.0, beta: 1.24 },
  { symbol: "TITAN", name: "Titan Company Ltd", sector: "Consumer", basePrice: 3490.0, beta: 1.08 }
];

export const STRATEGIES = [
  "Breakout",
  "Swing",
  "Value Dip",
  "Earnings Play",
  "Momentum",
  "Long-Term Core"
];

export function createInitialDemoState() {
  const now = Date.now();
  return {
    startingCapital: 1000000,
    cashBalance: 378450,
    holdings: [
      { symbol: "TCS", quantity: 35, avgPrice: 3980.0 },
      { symbol: "HDFCBANK", quantity: 80, avgPrice: 1650.0 },
      { symbol: "RELIANCE", quantity: 45, avgPrice: 2860.0 },
      { symbol: "TATAMOTORS", quantity: 110, avgPrice: 995.0 },
      { symbol: "SUNPHARMA", quantity: 40, avgPrice: 1780.0 },
      { symbol: "BAJFINANCE", quantity: 12, avgPrice: 7050.0 }
    ],
    orders: [
      {
        id: "ord_101",
        symbol: "TCS",
        side: "BUY",
        orderType: "MARKET",
        quantity: 35,
        price: 3980.0,
        total: 139300,
        strategy: "Long-Term Core",
        thesis: "Strong deal pipeline & defensive IT beta heading into Q4.",
        targetPrice: 4350,
        stopLoss: 3820,
        realizedPnL: null,
        timestamp: new Date(now - 1000 * 60 * 60 * 72).toISOString()
      },
      {
        id: "ord_102",
        symbol: "INFY",
        side: "BUY",
        orderType: "MARKET",
        quantity: 60,
        price: 1810.0,
        total: 108600,
        strategy: "Breakout",
        thesis: "Cleared 50-day resistance on strong volume.",
        targetPrice: 1920,
        stopLoss: 1765,
        realizedPnL: null,
        timestamp: new Date(now - 1000 * 60 * 60 * 60).toISOString()
      },
      {
        id: "ord_103",
        symbol: "INFY",
        side: "SELL",
        orderType: "MARKET",
        quantity: 60,
        price: 1905.0,
        total: 114300,
        strategy: "Breakout",
        thesis: "Booked profit near target resistance zone.",
        targetPrice: 1920,
        stopLoss: 1765,
        realizedPnL: 5700,
        timestamp: new Date(now - 1000 * 60 * 60 * 44).toISOString()
      },
      {
        id: "ord_104",
        symbol: "ICICIBANK",
        side: "BUY",
        orderType: "MARKET",
        quantity: 70,
        price: 1240.0,
        total: 86800,
        strategy: "Swing",
        thesis: "Pullback to rising 20-EMA support after earnings.",
        targetPrice: 1310,
        stopLoss: 1210,
        realizedPnL: null,
        timestamp: new Date(now - 1000 * 60 * 60 * 36).toISOString()
      },
      {
        id: "ord_105",
        symbol: "ICICIBANK",
        side: "SELL",
        orderType: "MARKET",
        quantity: 70,
        price: 1292.0,
        total: 90440,
        strategy: "Swing",
        thesis: "Momentum slowed near intraday high; locked in gain.",
        targetPrice: 1310,
        stopLoss: 1210,
        realizedPnL: 3640,
        timestamp: new Date(now - 1000 * 60 * 60 * 22).toISOString()
      },
      {
        id: "ord_106",
        symbol: "TATAMOTORS",
        side: "BUY",
        orderType: "MARKET",
        quantity: 110,
        price: 995.0,
        total: 109450,
        strategy: "Momentum",
        thesis: "EV sales growth momentum; watching high beta risk.",
        targetPrice: 1080,
        stopLoss: 940,
        realizedPnL: null,
        timestamp: new Date(now - 1000 * 60 * 60 * 14).toISOString()
      },
      {
        id: "ord_107",
        symbol: "LT",
        side: "BUY",
        orderType: "MARKET",
        quantity: 25,
        price: 3740.0,
        total: 93500,
        strategy: "Momentum",
        thesis: "Chased infra breakout after capex news.",
        targetPrice: 3900,
        stopLoss: 3660,
        realizedPnL: null,
        timestamp: new Date(now - 1000 * 60 * 60 * 10).toISOString()
      },
      {
        id: "ord_108",
        symbol: "LT",
        side: "SELL",
        orderType: "MARKET",
        quantity: 25,
        price: 3665.0,
        total: 91625,
        strategy: "Momentum",
        thesis: "Stopped out — entered too late above breakout candle.",
        targetPrice: 3900,
        stopLoss: 3660,
        realizedPnL: -1875,
        timestamp: new Date(now - 1000 * 60 * 60 * 5).toISOString()
      }
    ],
    alerts: [
      {
        id: "alt_1",
        symbol: "TCS",
        condition: "ABOVE",
        targetPrice: 4135,
        triggered: false,
        triggeredAt: null
      },
      {
        id: "alt_2",
        symbol: "TATAMOTORS",
        condition: "BELOW",
        targetPrice: 955,
        triggered: false,
        triggeredAt: null
      }
    ]
  };
}