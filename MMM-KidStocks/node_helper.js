const NodeHelper = require("node_helper");
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36" };
const num = (t) => { const m = t && t.match(/([0-9]+\.[0-9]+)/); return m ? parseFloat(m[1]) : null; };
module.exports = NodeHelper.create({
  start() { this.timer = null; this.peCache = {}; },
  socketNotificationReceived(n, cfg) {
    if (n !== "KS_CONFIG") return;
    this.cfg = cfg;
    this.fetchAll();
    if (!this.timer) this.timer = setInterval(() => this.fetchAll(), cfg.updateInterval);
  },
  // P/E (ttm) from Finviz's quote page; refreshed at most every 6 hours per symbol.
  async finvizPE(sym) {
    const c = this.peCache[sym];
    if (c && Date.now() - c.at < 6 * 3600 * 1000) return c.v;
    try {
      const html = await (await fetch("https://finviz.com/quote.ashx?t=" + encodeURIComponent(sym), { headers: UA, redirect: "follow" })).text();
      const i = html.indexOf(">P/E<");
      const v = i < 0 ? null : num(html.slice(i, i + 400).replace(/<[^>]*>/g, " "));
      this.peCache[sym] = { v, at: Date.now() };
      return v;
    } catch (e) { console.error("MMM-KidStocks finviz", sym, e.message); return c ? c.v : null; }
  },
  // S&P 500 P/E from multpl.com (index-level, not the ETF's).
  async spPE() {
    const c = this.peCache["^SP"];
    if (c && Date.now() - c.at < 6 * 3600 * 1000) return c.v;
    try {
      const html = await (await fetch("https://www.multpl.com/s-p-500-pe-ratio", { headers: UA })).text();
      const m = html.match(/Current S&P 500 PE Ratio is ([0-9.]+)/i);
      const v = m ? parseFloat(m[1]) : null;
      this.peCache["^SP"] = { v, at: Date.now() };
      return v;
    } catch (e) { console.error("MMM-KidStocks multpl", e.message); return c ? c.v : null; }
  },
  async fetchAll() {
    const out = {};
    const all = this.cfg.stocks.concat(this.cfg.benchmark ? [this.cfg.benchmark] : []);
    for (const s of all) {
      try {
        const r = await fetch("https://query1.finance.yahoo.com/v8/finance/chart/" + encodeURIComponent(s.symbol) + "?interval=1wk&range=1y", { headers: UA });
        const res = (await r.json()).chart.result[0];
        const price = res.meta.regularMarketPrice;
        if (typeof price !== "number") continue;
        const spark = ((res.indicators.quote[0] || {}).close || []).filter(v => typeof v === "number");
        const pe = (this.cfg.benchmark && s.symbol === this.cfg.benchmark.symbol) ? await this.spPE() : await this.finvizPE(s.symbol);
        out[s.symbol] = { price, spark, pe };
      } catch (e) { console.error("MMM-KidStocks", s.symbol, e.message); }
    }
    if (Object.keys(out).length) this.sendSocketNotification("KS_QUOTES", out);
  }
});
