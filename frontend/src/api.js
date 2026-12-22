const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8080/api";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getMarket: () => request("/market"),
  tickMarket: () => request("/market/tick", { method: "POST" }),
  getPortfolio: (shock = -15) => request(`/portfolio?shock=${encodeURIComponent(shock)}`),
  placeOrder: (payload) =>
    request("/orders", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  getStressTest: (shock = -15) => request(`/stress-test?shock=${encodeURIComponent(shock)}`),
  createAlert: (payload) =>
    request("/alerts", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  deleteAlert: (id) =>
    request(`/alerts/${encodeURIComponent(id)}`, {
      method: "DELETE"
    }),
  resetPortfolio: (shock = -15) =>
    request("/portfolio/reset", {
      method: "POST",
      body: JSON.stringify({ shock })
    })
};