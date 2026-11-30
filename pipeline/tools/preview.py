"""Finish one job: drop any stray piece of the striped underwear from the layer, measure the feet colour factor
for footwear (out/tone.json, used by the builder), then write the preview.
usage: .venv/bin/python tools/preview.py JOB

Stray stripes: the figures we dress wear magenta-and-lime striped underwear so it can be recognised. If the cut-out
kept a separate piece of it (a whole piece of the layer that is at least 70% magenta and lime, in roughly equal parts), that piece is
made transparent in the layer. Nothing else in the layer is touched; work/JOB/2_cutout.png stays as delivered.

Preview: the figure wearing the item | the layer on the display figure | the layer on a checkerboard.
Last, the job's entry in out/manifest.json and its card picture are brought up to date (tools/manifest.py).
Hair jobs (hair_jobs.csv): no stripes to look for, the preview shows the layer on the job's own figure (the short-hair
base it was made on), and the manifest is left alone until the builder has a hair slot."""
import csv, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1024, 1536
if len(sys.argv) != 2: sys.exit(__doc__)
rows = list(csv.DictReader(open(f'{ROOT}/jobs.csv')))
if os.path.exists(f'{ROOT}/hair_jobs.csv'): rows += list(csv.DictReader(open(f'{ROOT}/hair_jobs.csv')))
j = next((r for r in rows if r['job'] == sys.argv[1].zfill(2)), None)
hair = j is not None and j['category'] == 'Hair'
if not j: sys.exit(f'no job {sys.argv[1]}')
for p in (j['worn'], j['layer']):
    if not os.path.exists(f'{ROOT}/{p}'): sys.exit(f'missing {p}')

# drop stray striped pieces
L = np.array(Image.open(f"{ROOT}/{j['layer']}").convert('RGBA'))
r, g, b = (L[..., k].astype(float) for k in range(3))
magenta = (r > 80) & (g < 0.35 * r) & (b > 0.4 * r)
lime = (g > 100) & (b < 0.4 * g) & (r > 0.45 * g) & (r < 0.9 * g)
pieces, n = ndi.label(L[..., 3] > 25, structure=np.ones((3, 3)))
dropped = 0
for i in range(1, 0 if hair else n + 1):
    piece = pieces == i; size = piece.sum(); m = (magenta & piece).sum(); l = (lime & piece).sum()
    if size > 200 and (m + l) > 0.7 * size and 0.3 * (m + l) < m < 0.7 * (m + l):   # a stray piece is ~92% stripes, half each; no item in the catalogue goes above 33%
        L[piece, 3] = 0; dropped += 1
if dropped:
    Image.fromarray(L, 'RGBA').save(f"{ROOT}/{j['layer']}")
    print(f'removed {dropped} stray striped piece(s) from {j["layer"]}')

# footwear: how much darker the kept feet must be to match the figure's own feet (used by the builder, out/tone.json)
import json
tone_path = f'{ROOT}/out/tone.json'; tone = json.load(open(tone_path)) if os.path.exists(tone_path) else {}
tone.pop(j['job'], None)
if j['category'] == 'Footwear':
    fig = np.asarray(Image.open(f"{ROOT}/display/{j['character']}.png").convert('RGB'), dtype=float)
    bg = np.median(fig[:40, :40].reshape(-1, 3), 0)
    body = ndi.binary_erosion(ndi.binary_opening(np.abs(fig - bg).max(-1) >= 14, iterations=2), iterations=3)
    feet = np.zeros(body.shape, bool); feet[{'jason': 1400, 'lucia': 1420}[j['character']]:] = True   # where the builder hides the figure's feet
    hue = lambda x: x / np.maximum(x.sum(-1, keepdims=True), 1)
    rgb = L[..., :3].astype(float); ref = feet & body
    skin = feet & (L[..., 3] > 230) & (np.sqrt(((hue(rgb) - np.median(hue(fig[ref]), 0)) ** 2).sum(-1)) < 0.035) \
        & (rgb[..., 0] > rgb[..., 1] + 12) & (rgb[..., 1] > rgb[..., 2] + 5) & (rgb @ [0.299, 0.587, 0.114] > 60)
    skin = ndi.binary_opening(skin, iterations=1)
    if skin.sum() >= 2000:   # open footwear with visible feet; closed shoes show almost none
        gain = np.clip(np.median(fig[ref], 0) / np.median(rgb[skin], 0), 0.7, 1.1)
        tone[j['job']] = [round(float(x), 3) for x in gain]
        print(f'feet colour factor {tone[j["job"]]} (from {int(skin.sum())} px of foot skin)')
os.makedirs(os.path.dirname(tone_path), exist_ok=True); json.dump(tone, open(tone_path, 'w'), indent=1, sort_keys=True)
if j['job'] in tone: L = L.astype(float); L[..., :3] = np.clip(L[..., :3] * tone[j['job']], 0, 255); L = L.round().astype(np.uint8)   # preview shows what the builder shows; the layer file is unchanged

layer = Image.fromarray(L, 'RGBA').resize((W, H))
worn = Image.open(f"{ROOT}/{j['worn']}").convert('RGB').resize((W, H))
on_figure = Image.open(f"{ROOT}/{j['figure'] if hair else 'display/' + j['character'] + '.png'}").convert('RGBA').resize((W, H)); on_figure.alpha_composite(layer)
yy, xx = np.mgrid[0:H, 0:W]
checker = Image.fromarray(np.where(((yy // 32 + xx // 32) % 2) == 0, 235, 60).astype(np.uint8)).convert('RGBA'); checker.alpha_composite(layer)
sheet = Image.new('RGB', (W * 3, H))
for i, p in enumerate((worn, on_figure.convert('RGB'), checker.convert('RGB'))): sheet.paste(p, (i * W, 0))
os.makedirs(os.path.dirname(f"{ROOT}/{j['preview']}"), exist_ok=True); sheet.save(f"{ROOT}/{j['preview']}", quality=90)
print(f"preview {j['preview']}")

# the builder's list of finished layers and the card picture for this one (tools/manifest.py)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import manifest
if not hair: manifest.update(j); print('manifest updated')
