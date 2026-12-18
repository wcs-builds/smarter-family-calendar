#!/usr/bin/env python3
"""MMM-PhotoFrame: mirror a public iCloud Shared Album into ./photos (resized JPEGs).
Usage: python3 fetch.py "https://www.icloud.com/sharedalbum/#TOKEN"
Adds new photos, removes ones deleted from the album, skips videos.  Stdlib + Pillow."""
import json, os, sys, urllib.request, urllib.error, io, tempfile

MAX_W, MAX_H = 1920, 1080
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "photos")
B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"

def log(*a): print("[MMM-PhotoFrame fetch]", *a, flush=True)

def b62(s):
    n = 0
    for ch in s: n = n * 62 + B62.index(ch)
    return n

def post(host, token, path, body):
    req = urllib.request.Request(f"https://{host}/{token}/sharedstreams/{path}",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=30)

def call(state, path, body):
    """POST, following iCloud's 330 'wrong partition' redirect once."""
    try:
        return json.load(post(state["host"], state["token"], path, body))
    except urllib.error.HTTPError as e:
        if e.code != 330: raise
        d = json.load(e)
        state["host"] = d.get("X-Apple-MMe-Host") or e.headers.get("X-Apple-MMe-Host")
        log("redirected to", state["host"])
        return json.load(post(state["host"], state["token"], path, body))

def main():
    if len(sys.argv) < 2 or "#" not in sys.argv[1]:
        log("need the shared album URL (with #TOKEN) as the argument"); return 2
    token = sys.argv[1].split("#", 1)[1].strip()
    part = b62(token[1]) if token[0] == "A" else b62(token[1:3])
    state = {"token": token, "host": f"p{part:02d}-sharedstreams.icloud.com"}
    stream = call(state, "webstream", {"streamCtag": None})
    photos = [p for p in stream.get("photos", []) if p.get("mediaAssetType") != "video"]
    log(f'album "{stream.get("streamName")}": {len(photos)} photos')
    os.makedirs(OUT, exist_ok=True)
    want = {p["photoGuid"] + ".jpg": p for p in photos}
    have = {f for f in os.listdir(OUT) if f.endswith(".jpg")}
    for f in have - set(want):
        os.remove(os.path.join(OUT, f)); log("removed", f)
    todo = [p for n, p in want.items() if n not in have]
    if not todo: log("nothing new"); return 0
    try:
        from PIL import Image, ImageOps
    except ImportError:
        Image = None; log("WARNING: Pillow missing (sudo apt install -y python3-pil); saving full size")
    # pick the largest derivative of each photo
    best = {}
    for p in todo:
        d = max(p["derivatives"].values(), key=lambda v: int(v.get("width", 0) or 0) * int(v.get("height", 0) or 0))
        best[p["photoGuid"]] = d["checksum"]
    ok = 0
    guids = list(best)
    for i in range(0, len(guids), 25):
        batch = guids[i:i + 25]
        urls = call(state, "webasseturls", {"photoGuids": batch}).get("items", {})
        for g in batch:
            it = urls.get(best[g])
            if not it: log("no url for", g); continue
            try:
                raw = urllib.request.urlopen(f'https://{it["url_location"]}{it["url_path"]}', timeout=60).read()
                dst = os.path.join(OUT, g + ".jpg")
                fd, tmp = tempfile.mkstemp(dir=OUT, suffix=".part"); os.close(fd)
                if Image:
                    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
                    im.thumbnail((MAX_W, MAX_H), Image.LANCZOS)
                    im.save(tmp, "JPEG", quality=88)
                else:
                    open(tmp, "wb").write(raw)
                os.replace(tmp, dst); ok += 1
            except Exception as e:
                log("failed", g, e)
    log(f"downloaded {ok} new, {len(want)} total in album")
    return 0

if __name__ == "__main__":
    try: sys.exit(main())
    except Exception as e: log("ERROR", repr(e)); sys.exit(1)
