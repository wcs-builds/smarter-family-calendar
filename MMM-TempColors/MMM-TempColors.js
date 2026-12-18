Module.register("MMM-TempColors", {
	start: function () {
		const self = this;
		setInterval(function () { self.colorize(); }, 3000);
	},
	iconColor: function (cls) {
		if (/weathericon|strong-wind|humidity/.test(cls)) return null;
		if (/sunrise|sunset/.test(cls)) return "#a85751";
		if (/overcast|cloud|fog/.test(cls)) return "#b0b0b0";
		if (/rain|showers|sprinkle|thunderstorm|drizzle/.test(cls)) return "#64b5f6";
		if (/snow|sleet|snowflake/.test(cls)) return "#b3e5fc";
		if (/sunny|hot/.test(cls)) return "#ffd54f";
		if (/night-clear|moon/.test(cls)) return "#ffe9a8";
		return null;
	},
	colorize: function () {
		const self = this;
		document.querySelectorAll(".weather").forEach(function (w) {
			w.querySelectorAll(".wi").forEach(function (el) {
				const c = self.iconColor(el.className);
				if (c) el.style.setProperty("color", c, "important");
			});
			w.querySelectorAll(".humidity").forEach(function (el) {
				const hm = el.textContent.match(/(\d+(?:\.\d+)?)/);
				if (!hm) return;
				const h = parseFloat(hm[1]);
				if (h > 65) el.style.setProperty("color", "#43a047", "important");
				else if (h >= 45) el.style.setProperty("color", "#42a5f5", "important");
				else el.style.removeProperty("color");
			});
			const walker = document.createTreeWalker(w, NodeFilter.SHOW_TEXT);
			let node;
			while ((node = walker.nextNode())) {
				const m = node.nodeValue.match(/(-?\d+(?:\.\d+)?)°/);
				if (!m) continue;
				const t = parseFloat(m[1]);
				let c;
				if (t > 90) c = "#e53935";
				else if (t >= 70) c = "#fb8c00";
				else if (t >= 50) c = "#43a047";
				else if (t >= 30) c = "#42a5f5";
				else c = "#8e24aa";
				if (node.parentElement) node.parentElement.style.color = c;
			}
		});
	},
	getDom: function () { return document.createElement("div"); }
});
