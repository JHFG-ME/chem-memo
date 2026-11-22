"""把用户给的夜景图裁成手机竖屏壁纸，放进 app/public。

用法：python scripts/prep_bg.py <图1> <图2> <图3> ...
输出：app/public/bg-1.jpg ... bg-N.jpg  （780×~1690，深色主题轮播底图）
源图只有 ~330px 宽，这里按 780 放大并做温和锐化，避免糊成一团。
"""
import os
import sys
from PIL import Image, ImageEnhance, ImageFilter

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'public')
os.makedirs(out, exist_ok=True)

TARGET_W = 780  # 390 逻辑宽 @2x


def cover_portrait(im, w=TARGET_W, ratio=390 / 780):
    """按 19.5:9 竖屏裁切，居中取景。"""
    h = round(w / ratio)
    src_ratio = im.width / im.height
    dst_ratio = w / h
    if src_ratio > dst_ratio:                 # 太宽 → 裁两侧
        new_w = round(im.height * dst_ratio)
        x0 = (im.width - new_w) // 2
        im = im.crop((x0, 0, x0 + new_w, im.height))
    else:                                     # 太高 → 裁上下（保留偏上，星轨更好看）
        new_h = round(im.width / dst_ratio)
        y0 = max(0, round((im.height - new_h) * 0.35))
        im = im.crop((0, y0, im.width, y0 + new_h))
    return im.resize((w, h), Image.LANCZOS)


def grade(im):
    """夜景压暗罩后还要看得见星轨和山脊：提 gamma + 微增饱和 + 锐化。"""
    gamma, gain = 0.72, 1.06
    lut = [min(255, int(((i / 255) ** gamma) * 255 * gain)) for i in range(256)]
    im = im.point(lut * 3)
    im = ImageEnhance.Color(im).enhance(1.18)
    im = ImageEnhance.Contrast(im).enhance(1.04)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=115, threshold=3))
    return im


srcs = sys.argv[1:]
if not srcs:
    sys.exit('need at least one image')

# 清掉旧资产，避免残留
for old in ('bg-night.jpg', 'bg-lake.jpg'):
    p = os.path.join(out, old)
    if os.path.exists(p):
        os.remove(p)

for i, src in enumerate(srcs, 1):
    im = Image.open(src).convert('RGB')
    print(f'source {i}: {im.size}')
    im = grade(cover_portrait(im))
    path = os.path.join(out, f'bg-{i}.jpg')
    im.save(path, 'JPEG', quality=88, optimize=True, progressive=True)
    print(f'  -> bg-{i}.jpg {im.size} {os.path.getsize(path) / 1024:.0f}KB')
