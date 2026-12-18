Module.register("MMM-KidStocks", {
  defaults: { updateInterval: 5 * 60 * 1000, stocks: [] },
  start() { this.quotes = {}; this.sendSocketNotification("KS_CONFIG", this.config); },
  getStyles() { return ["MMM-KidStocks.css"]; },
  socketNotificationReceived(n, p) { if (n === "KS_QUOTES") { this.quotes = p; this.updateDom(500); } },
  money(n, d) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); },
  gain(cell, g) {
    const z = Math.abs(g) < 0.005;
    cell.textContent = (z ? "" : g > 0 ? "+" : "\u2212") + this.money(Math.abs(g), 2);
    cell.classList.add(z ? "ks-flat" : g > 0 ? "ks-up" : "ks-down");
  },
  spark(vals) {
    const w = 60, h = 18, min = Math.min(...vals), max = Math.max(...vals), rng = (max - min) || 1;
    const pts = vals.map((v, i) => (i * (w / (vals.length - 1))).toFixed(1) + "," + (h - 1 - (v - min) / rng * (h - 2)).toFixed(1)).join(" ");
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", w); svg.setAttribute("height", h); svg.setAttribute("class", "ks-spark");
    const pl = document.createElementNS(ns, "polyline");
    pl.setAttribute("points", pts); pl.setAttribute("fill", "none"); pl.setAttribute("stroke-width", "1.5");
    pl.setAttribute("stroke", vals[vals.length - 1] >= vals[0] ? "#5cd65c" : "#ff6b6b");
    svg.appendChild(pl);
    return svg;
  },
  getDom() {
    const wrap = document.createElement("div");
    const t = document.createElement("table");
    t.className = "ks-table small";
    const head = t.insertRow();
    ["Ticker", "Per Share", "P/E", "Basis", "Gain"].forEach((h, i) => { const c = head.insertCell(); c.textContent = h; c.className = "ks-head" + (i ? " ks-num" : " ks-name"); if (i === 0) { const sp = document.createElement("span"); sp.className = "ks-head-spark"; sp.textContent = "12mo. Spark"; c.appendChild(sp); } });
    let tg = 0, any = false;
    const tb = this.config.stocks.reduce((a, x) => a + x.cost, 0);
    this.config.stocks.forEach(s => {
      const r = t.insertRow();
      const q = this.quotes[s.symbol];
      const nc = r.insertCell(); nc.textContent = s.name || s.symbol; nc.className = "ks-name";
      if (q && Array.isArray(q.spark) && q.spark.length > 1) nc.appendChild(this.spark(q.spark));
      const pc = r.insertCell(); pc.className = "ks-num";
      const pec = r.insertCell(); pec.className = "ks-num ks-pe"; pec.textContent = (q && typeof q.pe === "number") ? q.pe.toFixed(1) : "\u2014"; const bc = r.insertCell(); bc.className = "ks-num"; bc.textContent = this.money(s.cost, 0);
      const gc = r.insertCell(); gc.className = "ks-num";
      if (!q || typeof q.price !== "number") { pc.textContent = "\u2026"; return; }
      pc.textContent = this.money(q.price, 2);
      const g = q.price * s.quantity + (s.cash || 0) - s.cost;
      tg += g; any = true;
      this.gain(gc, g);
    });
    if (any) {
      const r = t.insertRow(); r.className = "ks-total";
      const nc = r.insertCell(); nc.textContent = "Total"; nc.className = "ks-name";
      r.insertCell().className = "ks-num";
      r.insertCell().className = "ks-num"; const bc = r.insertCell(); bc.className = "ks-num"; bc.textContent = this.money(tb, 0);
      const gc = r.insertCell(); gc.className = "ks-num"; this.gain(gc, tg);
    }
    const b = this.config.benchmark, bq = b && this.quotes[b.symbol];
    if (b && bq && typeof bq.price === "number") {
      const r = t.insertRow(); r.className = "ks-bench";
      const nc = r.insertCell(); nc.textContent = b.label || b.symbol; nc.className = "ks-name";
      if (Array.isArray(bq.spark) && bq.spark.length > 1) nc.appendChild(this.spark(bq.spark));
      r.insertCell().className = "ks-num";
      const pec = r.insertCell(); pec.className = "ks-num ks-pe"; pec.textContent = (typeof bq.pe === "number") ? bq.pe.toFixed(1) : "\u2014"; const bc = r.insertCell(); bc.className = "ks-num"; bc.textContent = this.money(tb, 0);
      const gc = r.insertCell(); gc.className = "ks-num"; this.gain(gc, tb * (bq.price / b.buyPrice - 1));
    }
    wrap.appendChild(t);
    return wrap;
  }
});
