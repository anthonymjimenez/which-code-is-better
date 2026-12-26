# Close crops of every place and roadside sight from img/world.jpg, for #spotted. Pillow only:  python3 render/spotted_world.py
import re, os
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..')
im = Image.open(os.path.join(root, 'img', 'world.jpg')); out = os.path.join(root, 'img', 'spotted'); os.makedirs(out, exist_ok=True)
src = open(os.path.join(root, 'js', 'mars-data.js')).read()
places = re.findall(r"\{ id: (\d+),.*?x: (\d+), y: (\d+)", src)
sights = re.findall(r"^\s+\[(\d+), (\d+), '", src.split('export const SIGHTS')[1], re.M)
def crop(name, x, y, w, h):
    x0 = min(max(x - w // 2, 0), im.width - w); y0 = min(max(y - h // 2, 0), im.height - h)
    im.crop((x0, y0, x0 + w, y0 + h)).resize((640, 480), Image.LANCZOS).save(os.path.join(out, name), quality=86)
for pid, x, y in places: crop(f'world-{pid}.jpg', int(x), int(y), 640, 480)
for i, (x, y) in enumerate(sights): crop(f'sight-{i}.jpg', int(x), int(y), 360, 270)
print(len(places), 'places', len(sights), 'sights')
