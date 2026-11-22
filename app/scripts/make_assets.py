from PIL import Image, ImageDraw
import os, math

OUT = r"D:\迁移数据\C盘数据\Desktop\LAA\AIGC\LAA化学app\app\assets"
os.makedirs(OUT, exist_ok=True)

S = 1024
C1 = (74, 158, 234)   # #4A9EEA
C2 = (158, 205, 247)  # lighter


def bg(size=S, top=C1, bottom=C2):
    img = Image.new("RGB", (size, size), C1)
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(1, size - 1)
        col = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        d.line([(0, y), (size, y)], fill=col)
    return img


def flask(draw, cx, cy, h, color=(255, 255, 255, 255), liquid=(255, 255, 255, 90)):
    """Erlenmeyer flask outline, centered at cx, cy, total height h."""
    neck_w = h * 0.16
    body_w = h * 0.62
    top = cy - h / 2
    bottom = cy + h / 2
    neck_h = h * 0.26
    stroke = max(2, int(h * 0.045))

    n_l, n_r = cx - neck_w / 2, cx + neck_w / 2
    b_l, b_r = cx - body_w / 2, cx + body_w / 2
    shoulder = top + neck_h
    # outer path
    pts = [
        (n_l, top), (n_l, shoulder),
        (b_l, bottom - h * 0.03), (b_l, bottom),
        (b_r, bottom), (b_r, bottom - h * 0.03),
        (n_r, shoulder), (n_r, top),
    ]
    draw.line(pts, fill=color, width=stroke, joint="curve")
    # lip
    lip_w = neck_w * 1.45
    draw.line([(cx - lip_w / 2, top), (cx + lip_w / 2, top)], fill=color, width=stroke)
    # liquid surface (subtle)
    ly = bottom - h * 0.22
    # quad inside body at that height
    frac = (ly - shoulder) / (bottom - shoulder)
    lw = neck_w + (body_w - neck_w) * frac
    draw.polygon([
        (cx - lw / 2 + stroke * 0.6, ly),
        (cx + lw / 2 - stroke * 0.6, ly),
        (cx + body_w / 2 - stroke * 1.2, bottom - stroke * 0.9),
        (cx - body_w / 2 + stroke * 1.2, bottom - stroke * 0.9),
    ], fill=liquid)
    # bubbles rising inside the liquid
    for dx, dy, r in [(-0.07, 0.60, 0.034), (0.05, 0.66, 0.026), (0.10, 0.57, 0.019)]:
        rr = h * r
        x, y = cx + h * dx, shoulder + h * dy
        draw.ellipse([x - rr, y - rr, x + rr, y + rr], fill=color)


def mark_layer(size=S, scale=0.56):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    flask(d, size / 2, size / 2, size * scale)
    return img


def make_icon(path, size=S, with_bg=True):
    base = bg(size) if with_bg else Image.new("RGBA", (size, size), (0, 0, 0, 0))
    m = mark_layer(size, 0.54)
    base = base.convert("RGBA")
    base.alpha_composite(m)
    base.save(path)


def make_splash(path, w=2732, h=2732):
    img = bg(w)
    m = mark_layer(w, 0.30)
    img = img.convert("RGBA")
    img.alpha_composite(m, (0, 0))
    img.convert("RGB").save(path)


make_icon(os.path.join(OUT, "icon.png"))
make_icon(os.path.join(OUT, "icon-background.png"), with_bg=True)
mark = mark_layer(S, 0.50)
mark.save(os.path.join(OUT, "icon-foreground.png"))
make_splash(os.path.join(OUT, "splash.png"))
make_splash(os.path.join(OUT, "splash-dark.png"))
# 深色启动图：深蓝底
def bg_dark(size=S):
    img = Image.new("RGB", (size, size), (11, 23, 38))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(1, size - 1)
        col = tuple(int(v) for v in (11 + 20 * t, 23 + 30 * t, 38 + 40 * t))
        d.line([(0, y), (size, y)], fill=col)
    return img
img = bg_dark(2732).convert("RGBA")
img.alpha_composite(mark_layer(2732, 0.30))
img.convert("RGB").save(os.path.join(OUT, "splash-dark.png"))
print("assets written:", os.listdir(OUT))
