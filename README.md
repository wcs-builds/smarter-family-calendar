# The Smarter Family Calendar: MagicMirror² modules

Custom modules for a family wall calendar built on a Raspberry Pi 5 and [MagicMirror²](https://magicmirror.builders): per-kid chore panels from Google Tasks, an evening routine that closes the pantry and announces bedtime, a weekday photo slideshow, and color-coded weather.

## What's here

| Folder | What it does |
|---|---|
| `MMM-PantryBell` | Timed full-screen messages with sound.  Rotates sound clips by day of year.  Survives a restart mid-message. |
| `MMM-PhotoFrame` | Full-screen slideshow during set hours from a public iCloud Shared Album, resized to 1920x1080.  A press on the TV remote (HDMI-CEC) brings the calendar back for 10 minutes. |
| `MMM-TempColors` | Colors temperatures (purple below 30° up to red above 90°), humidity and weather icons. |
| `MMM-GoogleTasks-patched` | A patched build of [spydersoft-consulting/MMM-GoogleTasks](https://github.com/spydersoft-consulting/MMM-GoogleTasks) (MIT): one panel per list, finished chores struck through with the day they were done, a Monday reset, and an ALL DONE! banner. |
| `MMM-KidStocks` | A kid's real holdings with cost basis, gain or loss, P/E and a 12-month sparkline, plus the same money in the S&P 500 for comparison.  Prices from Yahoo, P/E from Finviz, S&P 500 P/E from multpl.com. |
| `config.example.js` | Example config blocks for all of the above. |

## Install

On the Pi, inside `~/MagicMirror/modules`:

1. Copy each `MMM-...` folder you want into `~/MagicMirror/modules/`.
2. **Chores:** clone the original module, install its dependencies, then copy the three patched files over it:
   ```
   git clone https://github.com/spydersoft-consulting/MMM-GoogleTasks.git
   cd MMM-GoogleTasks && npm install
   cp /path/to/MMM-GoogleTasks-patched/{MMM-GoogleTasks.js,MMM-GoogleTasks.css,node_helper.js} .
   ```
   Then follow the original module's README to create Google credentials and run its `authenticate.mjs`.
3. **Photo frame:** `sudo apt install -y python3-pil`.  For the remote-button wake, install `cec-ctl` (`sudo apt install -y v4l-utils`) and allow it to run with sudo without a password.
4. **Pantry bell:** add your own `.wav` files to `MMM-PantryBell/sounds/`.  None are included.
5. Add the blocks you need from `config.example.js` to `~/MagicMirror/config/config.js` and run `pm2 restart all`.

To turn the screen off at night and on at 6 am, edit the times and output name in `MMM-PantryBell/set_cron.sh`, then run it once.

## Things that will save you a day

- **Google Tasks only creates a repeating task's next copy on its due date.**  Set weekly chores due Monday so the whole week appears at once.
- **Publish your Google Cloud app to Production** before signing in.  Apps left in Testing lose their sign-in after 7 days.
- **Don't build MMM-GoogleTasks on a 1 GB Pi.**  It runs out of memory.  The patched files here are already built.
- **On a Pi 5, put CSS tweaks in `config/custom.css`**, not `css/custom.css`.
- **pm2 needs** `WAYLAND_DISPLAY=wayland-0` and `XDG_RUNTIME_DIR=/run/user/1000` to show anything on a Pi 5.

## License

MIT for this repository.  `MMM-GoogleTasks-patched` keeps its original MIT license from Matt Gerega; see its LICENSE file.
