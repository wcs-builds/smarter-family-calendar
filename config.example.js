/* Example module blocks for config/config.js.  Replace every ALL_CAPS value with your own. */

// Upcoming events from a shared Google Calendar (secret iCal address: Google Calendar > Settings > Integrate calendar)
{
	module: "calendar",
	header: "Upcoming Events",
	position: "top_left",
	config: {
		maximumEntries: 5,
		broadcastPastEvents: true,
		calendars: [
			{ fetchInterval: 5 * 60 * 1000, symbol: "calendar-check", url: "YOUR_SECRET_ICAL_URL" }
		]
	}
},

// One chore panel per kid (needs MMM-GoogleTasks-patched).  Repeat the block for each kid.
{
	module: "MMM-GoogleTasks",
	header: "Son's Weekly Chores",
	position: "top_center",
	config: {
		credentialPath: "/home/YOUR_USER/MagicMirror/config/credentials.json",
		tokenPath: "/home/YOUR_USER/MagicMirror/config/token.json",
		accounts: [{ name: "YOUR_ACCOUNT_CODE", includedLists: ["Son's Chores", "Daughter's Chores"] }],
		displayLists: ["Son's Chores"],
		maxResults: 50,
		showCompleted: true,
		ordering: "title",
		dateFormat: "EEE",
		updateInterval: 60000,
		maxWidth: "400px"
	}
},

// Colors weather temperatures, humidity and icons.  No position needed.
{ module: "MMM-TempColors" },

// Evening routine.  Days use JavaScript numbering: 0 = Sunday.
{
	module: "MMM-PantryBell",
	position: "fullscreen_above",
	config: {
		alarms: [
			{ time: "19:45:00", seconds: 12, sound: "warning.wav",
			  lines: ["15 MINUTES UNTIL PANTRY CLOSES", "GET YOUR SNACKS NOW"] },
			{ time: "19:59:00", seconds: 1860, days: [1, 2, 3, 4], sound: ["clip1.wav", "clip2.wav"],
			  lines: ["THE PANTRY CLOSES AT 8:00"], lines2At: 60, lines2: ["THE PANTRY IS NOW CLOSED"] },
			{ time: "19:59:00", seconds: 3660, days: [0, 5, 6], sound: ["clip1.wav", "clip2.wav"],
			  lines: ["THE PANTRY CLOSES AT 8:00"], lines2At: 60, lines2: ["THE PANTRY IS NOW CLOSED"] },
			{ time: "20:30:00", seconds: 1800, days: [1, 2, 3, 4], lines: ["IT'S NOW BEDTIME"] },
			{ time: "21:00:00", seconds: 1800, days: [0, 5, 6], lines: ["IT'S NOW BEDTIME"] }
		]
	}
},

// Photo slideshow on weekdays 9 to 3 from a public iCloud Shared Album.
{
	module: "MMM-PhotoFrame",
	position: "fullscreen_above",
	config: {
		albumUrl: "https://www.icloud.com/sharedalbum/#YOUR_ALBUM_TOKEN",
		days: [1, 2, 3, 4, 5],
		start: "09:00",
		end: "15:00",
		seconds: 30,
		wakeMinutes: 10,
		forceOn: false
	}
},

// A kid's stocks next to the S&P 500.  quantity = shares owned, cost = dollars put in, cash = leftover cash.
// The benchmark row shows what the same total would be worth in an S&P 500 fund bought at buyPrice.
{
	module: "MMM-KidStocks",
	header: "Son's Stocks",
	position: "top_right",
	config: {
		updateInterval: 5 * 60 * 1000,
		stocks: [
			{ symbol: "AAPL", quantity: 0.1, cost: 20, cash: 0 },
			{ symbol: "MSFT", quantity: 0.05, cost: 20, cash: 0 }
		],
		benchmark: { symbol: "VOO", label: "S&P 500", buyPrice: 500.00 }
	}
},
