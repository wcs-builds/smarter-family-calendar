/* MMM-PhotoFrame node_helper: refreshes the photo folder from iCloud and sends the file list. */
const NodeHelper = require("node_helper");
const { execFile, spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

module.exports = NodeHelper.create({
  start() { this.dir = path.join(__dirname, "photos"); this.cfg = null; },
  /* Listen for Samsung remote presses over HDMI-CEC (Anynet+).  Monitor mode needs root (passwordless sudo). */
  cec() {
    const dev = this.cfg.cecDevice || "/dev/cec0";
    execFile("cec-ctl", ["-d", dev, "--playback", "--osd-name", "MagicMirror"], () => {
      const child = spawn("sudo", ["-n", "stdbuf", "-oL", "cec-ctl", "-d", dev, "-m"]);
      this.cecChild = child; let buf = "";
      child.stdout.on("data", (d) => {
        buf += d; const lines = buf.split("\n"); buf = lines.pop();
        lines.forEach((l) => { if (l.includes("USER_CONTROL_PRESSED")) { console.log("[MMM-PhotoFrame] remote button"); this.sendSocketNotification("PF_WAKE", {}); } });
      });
      child.stderr.on("data", (d) => console.log("[MMM-PhotoFrame] cec:", String(d).trim()));
      child.on("exit", (c) => { console.log("[MMM-PhotoFrame] cec listener exited " + c + "; retrying in 60 s"); setTimeout(() => this.cec(), 60000); });
      console.log("[MMM-PhotoFrame] listening for remote on " + dev);
    });
  },
  stop() { if (this.cecChild) this.cecChild.kill(); },
  list() {
    let files = [];
    try { files = fs.readdirSync(this.dir).filter((f) => /\.jpe?g$/i.test(f)); } catch (e) {}
    this.sendSocketNotification("PF_LIST", files);
  },
  fetch() {
    if (!this.cfg || !this.cfg.albumUrl) { console.log("[MMM-PhotoFrame] no albumUrl in config"); return; }
    execFile("python3", [path.join(__dirname, "fetch.py"), this.cfg.albumUrl], { timeout: 15 * 60 * 1000 },
      (err, out, errOut) => {
        (out + errOut).trim().split("\n").forEach((l) => l && console.log(l));
        if (err) console.log("[MMM-PhotoFrame] fetch failed:", err.message);
        this.list();
      });
  },
  socketNotificationReceived(n, cfg) {
    if (n !== "PF_CONFIG") return;
    const first = !this.cfg; this.cfg = cfg;
    this.list();
    if (first) {
      this.fetch();                                   // at every MagicMirror start (6:00 am daily)
      setInterval(() => this.fetch(), (cfg.refreshHours || 6) * 3600 * 1000);
      this.cec();
      console.log("[MMM-PhotoFrame] armed: days " + cfg.days + " " + cfg.start + "-" + cfg.end);
    }
  }
});
