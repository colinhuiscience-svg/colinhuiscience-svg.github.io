#!/usr/bin/env python3
import math
import os
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
W, H, FPS, DURATION = 720, 1260, 24, 15
OUT = ROOT / "ads/sky-studio-instagram-reel-final.mp4"
LOGO_PATH = ROOT / "client/public/sky-butler-logo.png"
NARRATION = ROOT / "ads/sky-studio-narration.m4a"
FRAME_DIR = ROOT / "ads/.reel-frames"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

WHITE = (247, 252, 253, 255)
MINT = (185, 217, 232, 255)
INK = (10, 23, 34, 255)
MUTED = (172, 205, 215, 255)
CORAL = (255, 137, 112, 255)
GOLD = (244, 198, 98, 255)


def font(path, size):
    return ImageFont.truetype(path, size)


def ease(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def alpha_color(color, alpha):
    return (*color[:3], int(255 * alpha))


def fit_text(draw, text, max_width, size, bold=False):
    f = font(FONT_BOLD if bold else FONT, size)
    while draw.textbbox((0, 0), text, font=f)[2] > max_width and size > 12:
        size -= 1
        f = font(FONT_BOLD if bold else FONT, size)
    return f


def center_text(draw, y, text, fill=WHITE, size=40, bold=True, alpha=1.0):
    f = fit_text(draw, text, W - 120, size, bold)
    box = draw.textbbox((0, 0), text, font=f)
    x = (W - (box[2] - box[0])) // 2
    draw.text((x, y), text, font=f, fill=alpha_color(fill, alpha))
    return box[2] - box[0]


def pill(draw, x, y, text, fill, text_fill=INK, size=17, pad_x=18, pad_y=10, alpha=1.0):
    f = fit_text(draw, text, W - 80, size, True)
    box = draw.textbbox((0, 0), text, font=f)
    tw, th = box[2] - box[0], box[3] - box[1]
    draw.rounded_rectangle((x, y, x + tw + pad_x * 2, y + th + pad_y * 2), radius=18, fill=alpha_color(fill, alpha))
    draw.text((x + pad_x, y + pad_y - 2), text, font=f, fill=alpha_color(text_fill, alpha))
    return tw + pad_x * 2


def make_bg(t):
    im = BASE_BG.copy()
    drift = int(26 * math.sin(t * 0.35))
    haze = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(haze)
    for cx, cy, rx, ry, a in [(100 + drift, 210, 250, 92, 35), (690 - drift, 360, 240, 120, 30), (100, 1060, 310, 125, 20)]:
        hd.ellipse((cx-rx, cy-ry, cx+rx, cy+ry), fill=(210, 243, 250, a))
    return Image.alpha_composite(im, haze.filter(ImageFilter.GaussianBlur(42)))


def build_base_bg():
    im = Image.new("RGBA", (W, H))
    p = im.load()
    for y in range(H):
        u = y / (H - 1)
        for x in range(W):
            glow = 16 * max(0, 1 - (((x - W * .48) / (W * .76)) ** 2 + ((y - H * .28) / (H * .66)) ** 2))
            p[x, y] = (int(8 + 26*u + glow), int(22 + 74*u + glow), int(36 + 110*u + glow), 255)
    return im


BASE_BG = build_base_bg()


def draw_logo(im, t):
    logo = Image.open(LOGO_PATH).convert("RGBA")
    logo.thumbnail((174, 162), Image.Resampling.LANCZOS)
    x = (W - logo.width) // 2
    y = 38 + int(5 * math.sin(t * 2.0))
    plate = Image.new("RGBA", (logo.width + 22, logo.height + 22), (255, 255, 255, 0))
    pd = ImageDraw.Draw(plate)
    pd.rounded_rectangle((0, 0, plate.width, plate.height), radius=22, fill=(255, 255, 255, 28), outline=(185, 217, 232, 120), width=2)
    plate.alpha_composite(logo, (11, 11))
    im.alpha_composite(plate, (x - 11, y - 11))


def draw_header(im, t):
    d = ImageDraw.Draw(im)
    pill(d, 42, 44, "SKY STUDIO", (185, 217, 232), INK, 15, 15, 8)
    d.text((W - 185, 59), "student research / live", font=font(FONT, 13), fill=MUTED)
    d.line((42, 235, W - 42, 235), fill=(185, 217, 232, 90), width=2)


def progress(d, t, beat):
    y = H - 48
    for i in range(4):
        x = 42 + i * 168
        active = i == beat
        d.rounded_rectangle((x, y, x + 148, y + 5), radius=3, fill=(185, 217, 232, 240 if active else 65))
    d.text((W - 100, H - 65), f"0{min(beat+1,4)} / 04", font=font(FONT_BOLD, 14), fill=MUTED)


def card(draw, box, fill=(10, 23, 34, 235), outline=(185, 217, 232, 90), radius=26):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=2)


def render_frame(t):
    im = make_bg(t)
    draw_logo(im, t)
    draw_header(im, t)
    d = ImageDraw.Draw(im)
    if t < 3.2:
        beat = 0
        p = ease((t - .1) / .55)
        xoff = int((1 - p) * -W)
        pill(d, 64 + xoff, 305, "THE HOOK", CORAL, INK, 15)
        for idx, text in enumerate(["YOUR IDEA", "ISN'T BAD.", "IT'S JUST", "TOO VAGUE."]):
            y = 410 + idx * 74 + int((1 - ease((t - .2 - idx*.08) / .55)) * 36)
            color = GOLD if idx == 3 else WHITE
            f = fit_text(d, text, W - 120, 62 if idx < 2 else 68, True)
            d.text((64 + xoff, y), text, font=f, fill=color)
        d.text((66, 760), "Turn a rough question into a next test.", font=font(FONT, 24), fill=MUTED)
    elif t < 6.4:
        beat = 1
        p = ease((t - 3.2) / .65)
        card_y = 330 + int((1 - p) * 70)
        card(d, (48, card_y, W - 48, 780), (8, 20, 31, 238))
        pill(d, 78, card_y + 34, "01  /  MAKE IT TESTABLE", MINT, INK, 14)
        center_text(d, card_y + 115, "ONE QUESTION.", WHITE, 48)
        center_text(d, card_y + 180, "THREE MOVES.", GOLD, 52)
        items = [("OBSERVE", "What changed?"), ("EXPLAIN", "What might cause it?"), ("TEST", "What would count as evidence?")]
        for i, (head, sub) in enumerate(items):
            y = card_y + 290 + i * 72
            d.ellipse((84, y, 108, y+24), fill=CORAL if i == 0 else MINT)
            d.text((130, y-4), head, font=font(FONT_BOLD, 19), fill=WHITE)
            d.text((260, y), sub, font=font(FONT, 16), fill=MUTED)
        d.text((66, 825), "SKY gives unfinished work somewhere useful to go.", font=font(FONT, 21), fill=MUTED)
    elif t < 9.6:
        beat = 2
        p = ease((t - 6.4) / .6)
        card_y = 310 + int((1 - p) * 55)
        card(d, (48, card_y, W - 48, 800), (8, 20, 31, 240))
        pill(d, 78, card_y + 34, "02  /  FIND + SHARE", GOLD, INK, 14)
        d.text((78, card_y + 125), "Paper Desk", font=font(FONT_BOLD, 44), fill=WHITE)
        d.text((78, card_y + 185), "Search. Annotate. Keep the thread.", font=font(FONT, 22), fill=MUTED)
        for i, (tag, title, desc) in enumerate([("ARXIV", "Low-cost solar cells", "12 useful sources"), ("PUBMED", "Energy + health", "3 saved abstracts"), ("SKY", "Your research draft", "1 coin to publish")]):
            x = 78 + i * 194
            yy = card_y + 280 + int((1 - ease((t - 6.7 - i*.12) / .5)) * 35)
            d.rounded_rectangle((x, yy, x + 166, yy + 154), radius=16, fill=(18, 42, 55, 255), outline=(185, 217, 232, 70), width=2)
            d.text((x+14, yy+16), tag, font=font(FONT_BOLD, 13), fill=CORAL if i == 0 else MINT)
            d.multiline_text((x+14, yy+51), title, font=font(FONT_BOLD, 16), fill=WHITE, spacing=4)
            d.text((x+14, yy+119), desc, font=font(FONT, 12), fill=MUTED)
        d.text((66, 860), "Then invite feedback that moves the work forward.", font=font(FONT, 20), fill=MUTED)
    elif t < 12.4:
        beat = 3
        p = ease((t - 9.6) / .6)
        card_y = 330 + int((1 - p) * 60)
        card(d, (48, card_y, W - 48, 790), (8, 20, 31, 240))
        pill(d, 78, card_y + 34, "03  /  BUILD TOGETHER", CORAL, INK, 14)
        center_text(d, card_y + 120, "FEEDBACK THAT", WHITE, 43)
        center_text(d, card_y + 178, "MOVES WORK.", GOLD, 50)
        for i, label in enumerate(["You", "Ava", "Concierge"]):
            x = 126 + i * 190
            yy = card_y + 310 + int((1 - ease((t - 9.9 - i*.1) / .45)) * 30)
            d.ellipse((x, yy, x+70, yy+70), fill=(185,217,232,255) if i < 2 else (244,198,98,255))
            d.text((x + 88, yy + 24), label, font=font(FONT_BOLD, 17), fill=WHITE)
            if i < 2: d.line((x+75, yy+35, x+175, yy+35), fill=MINT, width=4)
        d.text((66, 865), "+3 coins when feedback is specific and useful.", font=font(FONT, 20), fill=MUTED)
    else:
        beat = 3
        p = ease((t - 12.4) / 1.0)
        d.rounded_rectangle((48, 300, W - 48, 870), radius=30, fill=(8, 20, 31, 236), outline=(185,217,232,130), width=2)
        center_text(d, 400 - int((1-p)*30), "BRING THE", WHITE, 46)
        center_text(d, 468 - int((1-p)*30), "CONCIERGE", GOLD, 62)
        center_text(d, 566 - int((1-p)*30), "INTO THE ROOM.", WHITE, 48)
        d.text((66, 700), "Research together. Make the next step testable.", font=font(FONT, 20), fill=MUTED)
        for i, label in enumerate(["WISP", "NEBULA", "SUPERNOVA"]):
            x = 82 + i * 205
            pill(d, x, 776, label, (185,217,232) if i == 0 else (244,198,98) if i == 1 else (122,101,219), INK, 13, 13, 7)
        center_text(d, 916, "SKY STUDIO", MINT, 24)
        center_text(d, 968, "Make the next step testable.", WHITE, 27, bold=False)
    progress(d, t, beat)
    return im.convert("RGB")


def main():
    FRAME_DIR.mkdir(parents=True, exist_ok=True)
    for old in FRAME_DIR.glob("*.png"):
        old.unlink()
    for frame in range(int(DURATION * FPS)):
        render_frame(frame / FPS).save(FRAME_DIR / f"{frame+1:05d}.png", compress_level=1)
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", str(FRAME_DIR / "%05d.png"),
        "-i", str(NARRATION), "-t", str(DURATION), "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", str(FPS), "-s", f"{W}x{H}",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(OUT)
    ], check=True)
    shutil.rmtree(FRAME_DIR, ignore_errors=True)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
