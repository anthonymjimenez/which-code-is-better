# Turns render/stagepass.py output into what the page loads (Pillow + numpy, no Blender):
#   python3 render/stage_pack.py img/rooms/water
# Reads stage/pass-*.png + stage.raw.json + bg.jpg, writes stage/pass-*.webp and stage/stage.json.
# The tone curve: the page sums the passes in linear light, then needs the same look as the Cycles beauty (AgX, high contrast). Instead of
# porting AgX, fit it: for every linear value in the sum, the median display value the beauty render shows. 64 bins of log2, per channel.
import json, os, sys
import numpy as np
from PIL import Image

LO, HI, N = -10.0, 4.0, 64
def lin(a): a = a / 255.0; return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)

def main(room):
    d = os.path.join(room, 'stage'); raw = json.load(open(os.path.join(d, 'stage.raw.json')))
    sums = None; means = {}
    for g in raw['groups']:
        im = Image.open(os.path.join(d, f'pass-{g}.png')).convert('RGB'); a = np.asarray(im, dtype=np.float32)
        l = lin(a) * 8; means[g] = [round(float(x), 5) for x in l.reshape(-1, 3).mean(0)]
        sums = l if sums is None else sums + l
        im.save(os.path.join(d, f'pass-{g}.webp'), quality=93, method=6)
    h, w = sums.shape[:2]
    bgp = os.path.join(room, 'bg.jpg'); bgp = bgp if os.path.exists(bgp) else room.rstrip('/') + '.jpg'      # rooms not split into prop layers use the whole picture
    bg = np.asarray(Image.open(bgp).convert('RGB').resize((w, h), Image.LANCZOS), dtype=np.float32) / 255
    lut = []
    for c in range(3):
        x = np.log2(np.maximum(sums[..., c].ravel(), 1e-4)); y = bg[..., c].ravel(); idx = np.clip(((x - LO) / (HI - LO) * (N - 1)).round().astype(int), 0, N - 1)
        col = np.zeros(N); have = np.zeros(N, bool)
        for i in range(N):
            m = idx == i
            if m.sum() > 20: col[i] = np.median(y[m]); have[i] = True
        xs = np.arange(N); col = np.interp(xs, xs[have], col[have])
        col = np.maximum.accumulate(col)                         # a tone curve never goes down
        lut.append(col)
    # Highlights go to white the way a film curve does: where any channel is near the top, pull the others up to it (else bright speculars come out tinted)
    for i in range(N):
        m = max(l[i] for l in lut); t = min(1, max(0, (m - .86) / .12))
        for l in lut: l[i] += (m - l[i]) * t
    lut = [[round(float(v), 4) for v in l] for l in lut]
    # How well does the sum, through the curve, match the beauty?
    est = np.stack([np.interp(np.log2(np.maximum(sums[..., c], 1e-4)), np.linspace(LO, HI, N), lut[c]) for c in range(3)], -1)
    err = float(np.abs(est - bg).mean()); print('mean abs error vs beauty (0..1):', round(err, 4))
    raw['means'] = means; raw['lut'] = {'lo': LO, 'hi': HI, 'rgb': lut}; raw['passScale'] = 8; raw['fitError'] = round(err, 4)
    json.dump(raw, open(os.path.join(d, 'stage.json'), 'w'))
    os.remove(os.path.join(d, 'stage.raw.json'))
    for g in raw['groups']: os.remove(os.path.join(d, f'pass-{g}.png'))
    print('packed', room, raw['groups'])

main(sys.argv[1])
