"""Compile the approved four-quadrant magenta-key master into a transparent UI atlas."""
import sys
from collections import deque
from PIL import Image

source = Image.open(sys.argv[1]).convert("RGBA")
atlas = Image.new("RGBA", (768, 192))
for i in range(4):
    x, y, w, h = i % 2 * source.width // 2, i // 2 * source.height // 2, source.width // 2, source.height // 2
    tile = source.crop((x, y, x + w, y + h))
    pix = tile.load()
    queue = deque([(0, 0)])
    while queue:
        a, b = queue.popleft()
        if not (0 <= a < w and 0 <= b < h):
            continue
        r, g, v, alpha = pix[a, b]
        if not alpha or not (r > 140 and v > 145 and g < 100 and min(r, v) - g > 100 and abs(r - v) < 74):
            continue
        pix[a, b] = (0, 0, 0, 0)
        queue.extend(((a-1, b), (a+1, b), (a, b-1), (a, b+1)))
    tile = tile.crop(tile.getbbox())
    tile.thumbnail((177, 164), Image.Resampling.LANCZOS)
    atlas.alpha_composite(tile, (i*192 + (192-tile.width)//2, 4))
atlas.save(sys.argv[2], "WEBP", quality=94, method=6)
