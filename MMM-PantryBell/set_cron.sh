#!/bin/bash
# Monitor off 9:00pm Mon-Thu, 9:30pm Fri-Sun; on 6:00am daily.
W='WAYLAND_DISPLAY=wayland-0 XDG_RUNTIME_DIR=/run/user/1000'
OFF="$W /usr/bin/wlr-randr --output HDMI-A-2 --off && /usr/bin/pm2 stop MagicMirror"
ON="/usr/bin/pm2 start MagicMirror && sleep 15 && $W /usr/bin/wlr-randr --output HDMI-A-2 --on"
( crontab -l 2>/dev/null | grep -v wlr-randr; echo "0 21 * * 1-4 $OFF"; echo "30 21 * * 0,5,6 $OFF"; echo "0 6 * * * $ON" ) | crontab -
crontab -l
