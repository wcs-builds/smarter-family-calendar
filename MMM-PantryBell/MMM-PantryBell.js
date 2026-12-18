/* MMM-PantryBell: timed full-screen takeover + sound, driven by node_helper. */
Module.register("MMM-PantryBell", {
  defaults: { alarms: [] },
  getStyles() { return ["MMM-PantryBell.css"]; },
  start() { this.active = null; this.lines = []; this.sendSocketNotification("PB_CONFIG", this.config); },
  socketNotificationReceived(n, a) {
    if (n !== "PB_RING") return;
    clearTimeout(this.t1); clearTimeout(this.t2);
    this.active = a; this.lines = a.lines || []; this.updateDom();
    if (a.lines2) this.t1 = setTimeout(() => { this.lines = a.lines2; this.updateDom(); }, (a.lines2At || 0) * 1000);
    this.t2 = setTimeout(() => { this.active = null; this.updateDom(); }, (a.seconds || 12) * 1000);
  },
  getDom() {
    const w = document.createElement("div");
    if (!this.active) { w.className = "pb-hidden"; return w; }
    w.className = "pb-overlay";
    this.lines.forEach((t) => { const d = document.createElement("div"); d.className = "pb-line"; d.textContent = t; w.appendChild(d); });
    return w;
  }
});
