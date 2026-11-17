#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/ads/sky-studio-instagram-reel-final.mp4"
BG="$ROOT/ads/reel-sky-background.png"
LOGO="$ROOT/client/public/sky-butler-logo.png"
NARRATION="$ROOT/ads/sky-studio-narration.m4a"
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

SKY_REEL_BG="$BG" python3 - <<'PY'
import os
from PIL import Image, ImageDraw, ImageFilter
BG_PATH = os.environ["SKY_REEL_BG"]
w, h = 768, 1344
im = Image.new('RGB', (w, h))
pix = im.load()
for y in range(h):
    t = y / (h - 1)
    r = int(9 + 40*t)
    g = int(24 + 78*t)
    b = int(38 + 105*t)
    for x in range(w):
        glow = int(18 * max(0, 1 - (((x-w*.52)/(w*.7))**2 + ((y-h*.30)/(h*.68))**2)))
        pix[x, y] = (min(255, r+glow), min(255, g+glow), min(255, b+glow))
clouds = Image.new('RGBA', (w, h), (0,0,0,0))
d = ImageDraw.Draw(clouds)
for cx, cy, rx, ry, a in [(130,170,230,90,42),(650,300,220,110,34),(80,1010,290,120,24),(660,1120,260,100,26)]:
    d.ellipse((cx-rx, cy-ry, cx+rx, cy+ry), fill=(218,244,250,a))
clouds = clouds.filter(ImageFilter.GaussianBlur(42))
im = Image.alpha_composite(im.convert('RGBA'), clouds)
d = ImageDraw.Draw(im)
d.rectangle((0, 0, w, 24), fill=(185, 217, 232, 210))
d.rectangle((0, h-24, w, h), fill=(185, 217, 232, 210))
im.convert('RGB').save(BG_PATH, quality=95)
PY

ffmpeg -y -loglevel error \
  -loop 1 -i "$BG" \
  -loop 1 -i "$LOGO" \
  -i "$NARRATION" \
  -filter_complex "[1:v]scale=242:-1,format=rgba,colorchannelmixer=aa=0.96[logo];[0:v][logo]overlay=x=(W-w)/2:y=44:shortest=1[base];[base]drawbox=x=48:y=300:w=672:h=420:color=0a1722@0.88:t=fill:enable='between(t,0,3.7)',drawbox=x=48:y=300:w=672:h=420:color=0a1722@0.9:t=fill:enable='between(t,3.7,7.4)',drawbox=x=48:y=300:w=672:h=420:color=0a1722@0.9:t=fill:enable='between(t,7.4,11.3)',drawbox=x=48:y=300:w=672:h=420:color=0a1722@0.9:t=fill:enable='between(t,11.3,15)',drawtext=fontfile=$FONT_BOLD:text='SKY STUDIO':fontcolor=0xb9d9e8:fontsize=28:x=(w-text_w)/2:y=355:enable='between(t,0,3.7)',drawtext=fontfile=$FONT_BOLD:text='Make the next step':fontcolor=white:fontsize=54:x=(w-text_w)/2:y=430:enable='between(t,0,3.7)',drawtext=fontfile=$FONT_BOLD:text='testable.':fontcolor=white:fontsize=64:x=(w-text_w)/2:y=500:enable='between(t,0,3.7)',drawtext=fontfile=$FONT:text='A student research community for unfinished questions.':fontcolor=0xb9d9e8:fontsize=21:x=(w-text_w)/2:y=620:enable='between(t,0,3.7)',drawtext=fontfile=$FONT_BOLD:text='Find papers.':fontcolor=white:fontsize=46:x=100:y=390:enable='between(t,3.7,7.4)',drawtext=fontfile=$FONT_BOLD:text='Share drafts.':fontcolor=white:fontsize=46:x=100:y=500:enable='between(t,3.7,7.4)',drawtext=fontfile=$FONT:text='Give feedback that moves work forward.':fontcolor=0xb9d9e8:fontsize=24:x=100:y=620:enable='between(t,3.7,7.4)',drawtext=fontfile=$FONT_BOLD:text='Find a research':fontcolor=white:fontsize=39:x=86:y=405:enable='between(t,7.4,11.3)',drawtext=fontfile=$FONT_BOLD:text='partner.':fontcolor=white:fontsize=46:x=86:y=495:enable='between(t,7.4,11.3)',drawtext=fontfile=$FONT_BOLD:text='Build a shared team.':fontcolor=white:fontsize=45:x=86:y=585:enable='between(t,7.4,11.3)',drawtext=fontfile=$FONT:text='Free team pages. Shared Concierge on Wisp and above.':fontcolor=0xb9d9e8:fontsize=20:x=86:y=660:enable='between(t,7.4,11.3)',drawtext=fontfile=$FONT_BOLD:text='Bring the Concierge':fontcolor=white:fontsize=46:x=(w-text_w)/2:y=420:enable='between(t,11.3,15)',drawtext=fontfile=$FONT_BOLD:text='into the room.':fontcolor=white:fontsize=54:x=(w-text_w)/2:y=500:enable='between(t,11.3,15)',drawtext=fontfile=$FONT:text='SKY Studio  /  Research together.':fontcolor=0xb9d9e8:fontsize=24:x=(w-text_w)/2:y=620:enable='between(t,11.3,15)'[v]" \
  -map "[v]" -map 2:a:0 -t 15 -r 30 -s 768x1344 \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart "$OUT"
printf 'Wrote %s\n' "$OUT"
