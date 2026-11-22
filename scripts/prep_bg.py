"""把用户给的竖屏夜景图处理成 App 背景底图，放进 app/public。

用法：
    python scripts/prep_bg.py                      # 默认吃 assets-src/bg-src-*.jpg
    python scripts/prep_bg.py a.jpg b.jpg c.jpg    # 或显式指定

规则（重要）：
- **只缩小、绝不放大**。源图小于目标宽度时保持原尺寸直接输出，
  放大只会更糊 —— 这是上一版"背景咋这么糊"的根因。
- 只做竖直方向的居中 cover 裁切，不做拉伸。
- 调色很轻（gamma 0.92），暗度和可读性交给 App 内的暗罩层控制。

输出：app/public/bg-1.jpg ... bg-N.jpg
"""
import glob
import os
import sys

from PIL import Image, ImageEnhance, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'app', 'public')
SRC_DIR = os.path.join(ROOT, 'assets-src')

TARGET_W = 900          # 390 逻辑宽 @2.3x，足够清晰且体积可控
ASPECT = 390 / 844      # 手机竖屏比例，用于裁切


def cover_portrait(im, target_w=TARGET_W):
    """按手机竖屏比例居中裁切；宽度不超过源图宽度，绝不放大。"""
    w = min(target_w, im.width)
    h = round(w / ASPECT)
    if h > im.height:                      # 源图比目标比例更"矮"，只能反过来按高度定宽
        h = im.height
        w = round(h * ASPECT)

    dst_ratio = w / h
    if im.width / im.height > dst_ratio:   # 太宽 → 裁两侧，居中
        new_w = round(im.height * dst_ratio)
        x0 = (im.width - new_w) // 2
        im = im.crop((x0, 0, x0 + new_w, im.height))
    else:                                  # 太高 → 裁上下，取景略偏上（天空为主）
        new_h = round(im.width / dst_ratio)
        y0 = max(0, round((im.height - new_h) * 0.3))
        im = im.crop((0, y0, im.width, y0 + new_h))

    if (im.width, im.height) != (w, h):
        im = im.resize((w, h), Image.LANCZOS)
    return im


def grade(im):
    """很轻的调色：稍提亮暗部让星空透出来，微增饱和与锐度。"""
    gamma = 0.92
    lut = [min(255, int((i / 255) ** gamma * 255)) for i in range(256)]
    im = im.point(lut * 3)
    im = ImageEnhance.Color(im).enhance(1.08)
    im = ImageEnhance.Contrast(im).enhance(1.03)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=4))
    return im


def main():
    os.makedirs(OUT, exist_ok=True)
    srcs = sys.argv[1:]
    if not srcs:
        srcs = sorted(glob.glob(os.path.join(SRC_DIR, 'bg-src-*.jpg')))
    if not srcs:
        sys.exit('没找到源图：放到 assets-src/bg-src-1.jpg 或直接在命令行传入')

    for i, src in enumerate(srcs, 1):
        im = Image.open(src).convert('RGB')
        src_size = im.size
        out_im = grade(cover_portrait(im))
        path = os.path.join(OUT, f'bg-{i}.jpg')
        out_im.save(path, 'JPEG', quality=84, optimize=True, progressive=True)
        shrunk = '缩小' if out_im.width < src_size[0] else '原尺寸'
        print(f'bg-{i}.jpg  {src_size[0]}x{src_size[1]} -> {out_im.size[0]}x{out_im.size[1]} '
              f'({shrunk})  {os.path.getsize(path) / 1024:.0f}KB')


if __name__ == '__main__':
    main()
