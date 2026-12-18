const NodeHelper = require("node_helper");
const { spawn } = require("child_process");
const path = require("path");

module.exports = NodeHelper.create({
  start() { this.fired = {}; },
  socketNotificationReceived(n, config) {
    if (n !== "PB_CONFIG") return;
    this.config = config;
    if (this.interval) clearInterval(this.interval);
    this.interval = setInterval(() => this.tick(), 1000);
    console.log("[MMM-PantryBell] armed: " + (config.alarms || []).map(a => a.time + (a.days ? "(" + a.days.join("") + ")" : "")).join(", "));
  },
  tick() {
    const now = new Date();
    const secs = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const day = now.toDateString();
    (this.config.alarms || []).forEach((a, idx) => {
      if (a.days && a.days.indexOf(now.getDay()) < 0) return;
      const p = a.time.split(":").map(Number);
      const target = p[0] * 3600 + p[1] * 60 + (p[2] || 0);
      const dur = a.seconds || 12;
      const key = day + " #" + idx;
      if (secs < target || secs >= target + dur || this.fired[key]) return;
      this.fired[key] = true;
      const late = secs - target;            // >5 means MM restarted mid-window: show text, skip sound
      let sound = late > 5 ? null : a.sound;
      if (Array.isArray(sound) && sound.length) {
        const doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
        sound = sound[doy % sound.length];
      }
      console.log("[MMM-PantryBell] ringing " + a.time + (late > 5 ? " (resumed " + late + "s late)" : "") + (sound ? " with " + sound : ""));
      this.sendSocketNotification("PB_RING", Object.assign({}, a, { seconds: dur - late, lines2At: Math.max(0, (a.lines2At || 0) - late) }));
      if (sound) {
        const child = spawn("aplay", ["-q", path.join(__dirname, "sounds", sound)], { stdio: "ignore" });
        child.on("error", (e) => console.log("[MMM-PantryBell] aplay failed: " + e.message));
      }
    });
  }
});
