# The "spotted" photos: a close crop of every hidden thing in every room, framed like a snapshot taken by a crew member.
# Not Blender: it only needs Pillow. The positions come from room-spots.js (written by render/rooms.py).
#   python3 render/spotted.py
import json, os, re
from PIL import Image, ImageEnhance, ImageFilter

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spots = json.loads(re.search(r'= (\{.*\});', open(f'{root}/js/room-spots.js').read(), re.S).group(1))
out = f'{root}/img/spotted'
os.makedirs(out, exist_ok=True)
made = 0
for room, things in spots.items():
    path = f'{root}/img/rooms/{room}.jpg'
    if not os.path.exists(path):
        continue
    im = Image.open(path).convert('RGB')
    W, H = im.size
    for key, (cx, cy, w, h) in things.items():
        # 4:3, wide enough to show what it is sitting next to, never smaller than a quarter of the room
        cw = max(.27 * W, w / 100 * W * 3.2, h / 100 * H * 3.2 * 4 / 3)
        cw = min(cw, W)
        ch = cw * 3 / 4
        x = min(max(cx / 100 * W - cw / 2, 0), W - cw)
        y = min(max(cy / 100 * H - ch / 2, 0), H - ch)
        pic = im.crop((int(x), int(y), int(x + cw), int(y + ch))).resize((640, 480), Image.LANCZOS)
        pic = pic.filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))
        pic = ImageEnhance.Contrast(pic).enhance(1.06)
        pic.save(f'{out}/{room}-{key}.jpg', quality=84)
        made += 1
print('made', made)
