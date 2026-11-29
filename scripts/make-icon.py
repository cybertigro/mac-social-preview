# Draws the app icon (the same mark as the artifact's dock icon) on the macOS icon grid:
# a 824 px body centred in 1024, then `pnpm tauri icon` makes every size from it.
from PIL import Image, ImageDraw
S = 4                      # supersampling for smooth edges
N = 1024 * S
k = 824 / 240 * S          # artifact drew the body as 240 px of a 256 canvas, starting at 8
o = 100 * S - 8 * k
img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
r = lambda x, y, w, h: (o + x * k, o + y * k, o + (x + w) * k, o + (y + h) * k)
d.rounded_rectangle(r(8, 8, 240, 240), radius=185 * S, fill=(13, 153, 255, 255))
layer = Image.new('RGBA', (N, N), (0, 0, 0, 0))
ld = ImageDraw.Draw(layer)
for x, y, w, h, a in [(56, 56, 84, 84, 1), (156, 56, 44, 144, .7), (56, 156, 84, 44, .7)]:
    ld.rounded_rectangle(r(x, y, w, h), radius=14 * k, fill=(255, 255, 255, round(255 * a)))
img = Image.alpha_composite(img, layer).resize((1024, 1024), Image.LANCZOS)
img.save('src-tauri/app-icon.png')
print('src-tauri/app-icon.png')
