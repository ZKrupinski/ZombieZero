"""Pack the approved portraits into garage-only cells with one wheel baseline."""
from pathlib import Path
from PIL import Image

DIST = Path(__file__).resolve().parents[1] / "dist"
ART = DIST / "assets/ip"
SOURCES = (
    "wrench-mid-v261.webp", "scarlet-portrait-v277.webp", "luna-portrait.webp",
    "bunny-portrait-v504.webp", "zero-portrait-v509.webp", "riot-portrait-v512.webp",
    "yuki-portrait-v513.webp", "peach-portrait-v516.webp",
)
CELL, HEIGHT, BASELINE = 192, 164, 175

base = Image.open(ART / "hero-idle-v55.png").convert("RGBA")
cw, ch = base.width // 8, base.height // 3
portraits = [base.crop((0, row * ch, cw, (row + 1) * ch)) for row in range(3)]
portraits.extend(Image.open(ART / source).convert("RGBA") for source in SOURCES)
sheet = Image.new("RGBA", (4 * CELL, 3 * CELL))
for i, portrait in enumerate(portraits):
    alpha = portrait.getchannel("A")
    x0, y0, x1, y1 = alpha.point(lambda a: 255 if a >= 32 else 0).getbbox()
    scale = HEIGHT / (y1 - y0)
    tight = alpha.getbbox()
    sprite = portrait.crop(tight)
    sprite = sprite.resize((round(sprite.width * scale), round(sprite.height * scale)), Image.Resampling.LANCZOS)
    x = round(CELL / 2 - ((x0 + x1) / 2 - tight[0]) * scale)
    y = BASELINE - round((y1 - tight[1]) * scale)
    assert 0 <= x <= CELL - sprite.width and 0 <= y <= CELL - sprite.height
    sheet.paste(sprite, (i % 4 * CELL + x, i // 4 * CELL + y))
out = DIST / "assets/ui/garage-v621/portraits-v631.webp"
sheet.save(out, quality=94, alpha_quality=100, method=6)
