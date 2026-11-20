#!/usr/bin/env python3
import math
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
W, H, FPS, DURATION = 720, 1260, 24, 15
OUT = ROOT / "ads/sky-studio-instagram-reel-v2.mp4"
LOGO_PATH = ROOT / "client/public/sky-butler-logo.png"
NARRATION = ROOT / "ads/sky-studio-narration.m4a"
FRAME_DIR = ROOT / "ads/.reel-frames-v2"
FONT = "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf"
FONT_DISPLAY = "/usr/share/fonts/truetype/liberation2/LiberationSerif-Bold.ttf"
WHITE = (247, 252, 253, 255)
MINT = (185, 217, 232, 255)
INK = (8, 20, 31, 255)
MUTED = (190, 215, 222, 255)
CORAL = (255, 137, 112, 255)
GOLD = (244, 198, 98, 255)


def font(path, size):
    return ImageFont.truetype(path, size)


def ease(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def alpha(color, amount):
    return (*color[:3], int(255 * max(0, min(1, amount))))


def fit_text(draw, text, max_width, size, bold=True):
    f = font(FONT_BOLD if bold else FONT, size)
    while draw.textbbox((0, 0), text, font=f)[2] > max_width and size > 12:
        size -= 1
        f = font(FONT_BOLD if bold else FONT, size)
    return f


def fit_display_text(draw, value, max_width, size):
    f = font(FONT_DISPLAY, size)
    while draw.textbbox((0, 0), value, font=f)[2] > max_width and size > 12:
        size -= 1
        f = font(FONT_DISPLAY, size)
    return f


def text(draw, xy, value, max_width, size, fill=WHITE, bold=True, anchor=None):
    f = fit_text(draw, value, max_width, size, bold)
    draw.text(xy, value, font=f, fill=fill, anchor=anchor)
    return f


def display_text(draw, xy, value, max_width, size, fill=WHITE, anchor=None):
    f = fit_display_text(draw, value, max_width, size)
    draw.text(xy, value, font=f, fill=fill, anchor=anchor)
    return f


def rounded(draw, box, fill, outline=None, radius=24, width=2):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def cover(image, size):
    image = image.convert("RGB")
    ratio = max(size[0] / image.width, size[1] / image.height)
    resized = image.resize((int(image.width * ratio), int(image.height * ratio)), Image.Resampling.LANCZOS)
    x = (resized.width - size[0]) // 2
    y = (resized.height - size[1]) // 2
    return resized.crop((x, y, x + size[0], y + size[1])).convert("RGBA")


def rounded_picture(canvas, image, box, radius=28, darken=0.0):
    x1, y1, x2, y2 = box
    crop = cover(image, (x2 - x1, y2 - y1))
    if darken:
        shade = Image.new("RGBA", crop.size, (0, 0, 0, int(255 * darken)))
        crop = Image.alpha_composite(crop, shade)
    mask = Image.new("L", crop.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, crop.width, crop.height), radius=radius, fill=255)
    canvas.paste(crop, (x1, y1), mask)
    ImageDraw.Draw(canvas).rounded_rectangle(box, radius=radius, outline=(245, 252, 253, 110), width=2)


def pill(draw, x, y, label, fill, text_fill=INK, max_width=570, size=16):
    f = fit_text(draw, label, max_width - 30, size, True)
    b = draw.textbbox((0, 0), label, font=f)
    w, h = b[2] - b[0] + 30, b[3] - b[1] + 18
    rounded(draw, (x, y, x + w, y + h), fill, None, 18)
    draw.text((x + 15, y + 8), label, font=f, fill=text_fill)
    return w


def safe_headline(draw, y, line1, line2=None, accent=GOLD):
    display_text(draw, (56, y), line1, W - 112, 48, WHITE)
    if line2:
        display_text(draw, (56, y + 58), line2, W - 112, 52, accent)


def build_base():
    im = Image.new("RGBA", (W, H))
    p = im.load()
    for y in range(H):
        u = y / (H - 1)
        for x in range(W):
            glow = 18 * max(0, 1 - (((x - W * .48) / (W * .76)) ** 2 + ((y - H * .28) / (H * .66)) ** 2))
            p[x, y] = (int(7 + 25*u + glow), int(19 + 66*u + glow), int(32 + 105*u + glow), 255)
    return im


BASE = build_base()
LOGO = Image.open(LOGO_PATH).convert("RGBA")
AD_A = Image.open(ROOT / "ads/sky-ad-version-a.webp").convert("RGBA")
AD_B = Image.open(ROOT / "ads/sky-ad-version-b.webp").convert("RGBA")
CLOUDS = Image.open(ROOT / "ads/reel-sky-background.png").convert("RGBA")
# Only use the lower atmospheric/product areas; the source ad images contain
# their own headline copy, which must not be layered beneath new Reel copy.
VISUAL_A = AD_A.crop((0, 1100, AD_A.width, AD_A.height)).convert("RGBA")
VISUAL_B = AD_B.crop((0, 980, AD_B.width, AD_B.height)).convert("RGBA")


def background(t):
    im = BASE.copy()
    # Lightweight animated cloud wash, kept behind all important copy.
    wash = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(wash)
    drift = int(24 * math.sin(t * .4))
    for cx, cy, rx, ry, a in [(110 + drift, 255, 280, 120, 30), (650 - drift, 500, 250, 140, 25), (130, 1040, 300, 150, 20)]:
        d.ellipse((cx-rx, cy-ry, cx+rx, cy+ry), fill=(210, 243, 250, a))
    return Image.alpha_composite(im, wash.filter(ImageFilter.GaussianBlur(42)))


def logo_strip(canvas, t):
    logo = LOGO.copy()
    logo.thumbnail((112, 104), Image.Resampling.LANCZOS)
    x, y = W - 156, 42 + int(4 * math.sin(t * 2))
    plate = Image.new("RGBA", (logo.width + 18, logo.height + 18), (255, 255, 255, 0))
    rounded(ImageDraw.Draw(plate), (0, 0, plate.width, plate.height), (255, 255, 255, 34), (210, 238, 245, 120), 17, 1)
    plate.alpha_composite(logo, (9, 9))
    canvas.alpha_composite(plate, (x, y))


def progress(draw, beat):
    # Keep this above the bottom caption/handle/audio UI zone in Instagram.
    y = H - 210
    for i in range(5):
        x = 48 + i * 126
        draw.rounded_rectangle((x, y, x + 104, y + 5), radius=3, fill=(185, 217, 232, 240 if i == beat else 70))
    draw.text((W - 94, H - 228), f"0{min(beat + 1, 5)} / 05", font=font(FONT_BOLD, 13), fill=MUTED)


def scene_hook(im, d, t):
    # Visual-first cold open: reuse the existing atmospheric workspace image.
    rounded_picture(im, VISUAL_B, (28, 265, W - 28, 940), radius=30, darken=.34)
    rounded(d, (54, 310, 430, 376), CORAL, None, 18)
    text(d, (72, 330), "BUILT BY STUDENTS", 350, 16, INK, True)
    safe_headline(d, 500, "YOUR IDEA.", "A BETTER NEXT STEP.", GOLD)
    text(d, (58, 650), "A research room made for students.", W - 116, 23, WHITE, False)
    # A small visual “idea card” gives the viewer an object to follow.
    rounded(d, (58, 735, W - 58, 870), (8, 20, 31, 235), (185, 217, 232, 150), 20, 2)
    d.ellipse((82, 770, 116, 804), fill=CORAL)
    text(d, (138, 765), "rough idea", 460, 20, WHITE, True)
    text(d, (138, 801), "solar energy + student housing", 500, 16, MUTED, False)


def scene_test(im, d, t):
    # Split-screen: source visual plus three tiny illustrated experiment cards.
    rounded_picture(im, VISUAL_B, (42, 278, 328, 780), radius=28, darken=.18)
    rounded(d, (352, 278, W - 42, 780), (8, 20, 31, 238), (185, 217, 232, 130), 28, 2)
    pill(d, 380, 314, "MAKE IT TESTABLE", MINT, INK, 310, 14)
    safe_headline(d, 410, "ONE QUESTION.", "THREE MOVES.", GOLD)
    steps = [("01", "OBSERVE", "what changed?"), ("02", "EXPLAIN", "what might cause it?"), ("03", "TEST", "what would count?")]
    for i, (num, head, sub) in enumerate(steps):
        yy = 590 + i * 62
        d.ellipse((382, yy, 410, yy + 28), fill=CORAL if i == 0 else MINT)
        text(d, (428, yy - 1), f"{num}  {head}", 230, 15, WHITE, True)
        text(d, (428, yy + 23), sub, 230, 13, MUTED, False)
    text(d, (56, 830), "A good question gives the next action a shape.", W - 112, 21, WHITE, False)


def scene_sources(im, d, t):
    # A living “paper desk” collage with images instead of a long feature list.
    rounded_picture(im, CLOUDS, (42, 278, W - 42, 560), radius=28, darken=.08)
    pill(d, 68, 310, "PAPER DESK", GOLD, INK, 250, 14)
    text(d, (68, 382), "FIND THE THREAD.", W - 136, 42, WHITE, True)
    text(d, (68, 438), "Search → save → annotate", W - 136, 22, WHITE, False)
    cards = [("ARXIV", "solar cells", CORAL), ("PUBMED", "energy + health", MINT), ("SKY", "your draft", GOLD)]
    for i, (tag, label, col) in enumerate(cards):
        x = 48 + i * 214
        yy = 640 + int((1 - ease((t - 5.6 - i * .1) / .45)) * 34)
        rounded(d, (x, yy, x + 190, yy + 140), (8, 20, 31, 242), (185, 217, 232, 120), 18, 2)
        d.ellipse((x + 16, yy + 18, x + 62, yy + 64), fill=col)
        text(d, (x + 16, yy + 79), tag, 150, 13, col, True)
        text(d, (x + 16, yy + 105), label, 160, 15, WHITE, True)
    text(d, (56, 850), "Your sources stop living in 30 open tabs.", W - 112, 21, WHITE, False)


def scene_people(im, d, t):
    rounded_picture(im, VISUAL_B, (42, 276, W - 42, 620), radius=28, darken=.42)
    pill(d, 68, 308, "PEER FEEDBACK + PARTNERS", CORAL, INK, 420, 14)
    safe_headline(d, 390, "DON'T RESEARCH", "IN A VACUUM.", GOLD)
    # People cards are intentionally visual and short.
    people = [("YOU", MINT), ("PEER", CORAL), ("AI", GOLD)]
    for i, (label, color) in enumerate(people):
        x = 74 + i * 214
        yy = 670 + int((1 - ease((t - 8.5 - i * .1) / .4)) * 30)
        rounded(d, (x, yy, x + 178, yy + 110), (8, 20, 31, 245), (185, 217, 232, 120), 22, 2)
        d.ellipse((x + 18, yy + 25, x + 70, yy + 77), fill=color)
        text(d, (x + 86, yy + 39), label, 82, 15, WHITE, True)
        if i < 2: d.line((x + 178, yy + 52, x + 210, yy + 52), fill=MINT, width=4)
    text(d, (56, 850), "Student feedback makes the next test possible.", W - 112, 21, WHITE, False)


def scene_cta(im, d, t):
    rounded_picture(im, VISUAL_A, (26, 258, W - 26, 916), radius=34, darken=.30)
    pill(d, 58, 305, "FOR STUDENTS, BY STUDENTS", MINT, INK, 440, 14)
    safe_headline(d, 470, "MAKE YOUR", "QUESTION TESTABLE.", GOLD)
    text(d, (60, 610), "SKY Studio", W - 120, 34, WHITE, True)
    text(d, (60, 662), "A feedback studio for student research-in-progress.", W - 120, 20, WHITE, False)
    # One CTA only, within the safe middle band.
    rounded(d, (60, 770, 440, 838), GOLD, None, 20)
    text(d, (86, 790), "START WITH ONE QUESTION  →", 330, 16, INK, True)
    # Plan chips are visual product proof, not a second CTA.
    for i, label in enumerate(["WISP", "NEBULA", "SUPERNOVA"]):
        pill(d, 60 + i * 164, 885, label, (185, 217, 232) if i == 0 else (244, 198, 98) if i == 1 else (122, 101, 219), INK, 150, 12)


def render_frame(t):
    im = background(t)
    d = ImageDraw.Draw(im)
    logo_strip(im, t)
    # New visual hook every ~3 seconds; all critical copy remains inside x=42..678 and y=258..916.
    if t < 2.8:
        scene_hook(im, d, t); beat = 0
    elif t < 5.8:
        scene_test(im, d, t); beat = 1
    elif t < 8.7:
        scene_sources(im, d, t); beat = 2
    elif t < 11.6:
        scene_people(im, d, t); beat = 3
    else:
        scene_cta(im, d, t); beat = 4
    progress(d, beat)
    return im.convert("RGB")


def main():
    FRAME_DIR.mkdir(parents=True, exist_ok=True)
    for old in FRAME_DIR.glob("*.png"):
        old.unlink()
    for frame in range(int(DURATION * FPS)):
        render_frame(frame / FPS).save(FRAME_DIR / f"{frame + 1:05d}.png", compress_level=1)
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
