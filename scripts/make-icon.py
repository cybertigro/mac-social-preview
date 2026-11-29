# Draws the app icon on the macOS icon grid (an 824 px body centred in 1024); `pnpm tauri icon` makes
# every size from it. The mark is the one the Social Previews artifact used for its dock icon.
#   python3 scripts/make-icon.py         -> src-tauri/app-icon.png      (release app)
#   python3 scripts/make-icon.py --dev   -> src-tauri/app-icon-dev.png  (Social Previews Dev: a DEV badge)
import sys
from PIL import Image, ImageDraw, ImageFont
DEV = '--dev' in sys.argv
S = 4                      # supersampling for smooth edges
N = 1024 * S
k = 824 / 240 * S          # the artifact drew the body as 240 px of a 256 canvas, starting at 8
o = 100 * S - 8 * k
img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
r = lambda x, y, w, h: (o + x * k, o + y * k, o + (x + w) * k, o + (y + h) * k)
d.rounded_rectangle(r(8, 8, 240, 240), radius=185 * S, fill=(13, 153, 255, 255))
layer = Image.new('RGBA', (N, N), (0, 0, 0, 0))
ld = ImageDraw.Draw(layer)
for x, y, w, h, a in [(56, 56, 84, 84, 1), (156, 56, 44, 144, .7), (56, 156, 84, 44, .7)]:
    ld.rounded_rectangle(r(x, y, w, h), radius=14 * k, fill=(255, 255, 255, round(255 * a)))
img = Image.alpha_composite(img, layer)
if DEV:
    # an orange DEV pill across the lower part of the body, so the two apps differ in the Dock at a glance
    b = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    bd = ImageDraw.Draw(b)
    w, h = 560 * S, 220 * S
    x0, y0 = (N - w) / 2, 690 * S
    bd.rounded_rectangle((x0, y0, x0 + w, y0 + h), radius=h / 2, fill=(255, 149, 0, 255), outline=(255, 255, 255, 255), width=14 * S)
    f = ImageFont.truetype('/System/Library/Fonts/SFNS.ttf', 150 * S)
    try:
        f.set_variation_by_name('Bold')
    except Exception:
        pass
    bd.text((N / 2, y0 + h / 2), 'DEV', font=f, fill=(255, 255, 255, 255), anchor='mm')
    img = Image.alpha_composite(img, b)
out = 'src-tauri/app-icon-dev.png' if DEV else 'src-tauri/app-icon.png'
img.resize((1024, 1024), Image.LANCZOS).save(out)
print(out)
