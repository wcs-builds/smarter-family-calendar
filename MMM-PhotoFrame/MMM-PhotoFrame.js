/* MMM-PhotoFrame: full-screen photo slideshow during set hours (weekday school hours). */
Module.register("MMM-PhotoFrame", {
  defaults: { albumUrl: "", days: [1, 2, 3, 4, 5], start: "09:00", end: "15:00",
              seconds: 30, refreshHours: 6, forceOn: false,
              wakeMinutes: 10, cecDevice: "/dev/cec0" },
  getStyles() { return ["MMM-PhotoFrame.css"]; },
  start() {
    this.files = []; this.order = []; this.snoozeUntil = 0; this.idx = -1; this.on = false; this.front = 0;
    this.sendSocketNotification("PF_CONFIG", this.config);
    setInterval(() => this.check(), 5000);
  },
  socketNotificationReceived(n, files) {
    if (n === "PF_WAKE") {                       // TV remote button: show the calendar for wakeMinutes
      if (this.on || Date.now() < this.snoozeUntil) { this.snoozeUntil = Date.now() + this.config.wakeMinutes * 60000; this.check(); }
      return;
    }
    if (n !== "PF_LIST") return;
    this.files = files; this.order = files.slice().sort(() => Math.random() - 0.5); this.idx = -1;
    this.check();
  },
  inWindow() {
    if (Date.now() < this.snoozeUntil) return false;
    if (this.config.forceOn) return true;
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    const toM = (s) => { const [h, mm] = s.split(":").map(Number); return h * 60 + mm; };
    return this.config.days.includes(d.getDay()) && m >= toM(this.config.start) && m < toM(this.config.end);
  },
  check() {
    if (!this.wrap) return;
    const want = this.inWindow() && this.files.length > 0;
    if (want === this.on) return;
    this.on = want; clearInterval(this.timer);
    this.wrap.className = want ? "pf-overlay" : "pf-hidden";
    if (want) { this.next(); this.timer = setInterval(() => this.next(), this.config.seconds * 1000); }
  },
  next() {
    if (!this.order.length) return;
    this.idx = (this.idx + 1) % this.order.length;
    if (this.idx === 0) this.order.sort(() => Math.random() - 0.5);
    const back = this.imgs[1 - this.front];
    back.onload = () => { back.classList.add("pf-show"); this.imgs[this.front].classList.remove("pf-show"); this.front = 1 - this.front; };
    back.src = this.file("photos/" + this.order[this.idx]);
  },
  getDom() {
    if (!this.wrap) {
      this.wrap = document.createElement("div"); this.wrap.className = "pf-hidden";
      this.imgs = [0, 1].map(() => { const i = document.createElement("img"); i.className = "pf-img"; this.wrap.appendChild(i); return i; });
    }
    return this.wrap;
  }
});
