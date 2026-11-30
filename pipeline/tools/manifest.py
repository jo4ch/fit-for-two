"""The builder's list of finished layers, so the page knows what is ready without downloading every layer.
usage: .venv/bin/python tools/manifest.py          rebuild out/manifest.json for every job that has a layer
(tools/preview.py updates the entry for its own job at the end, so Codex keeps it current.)

out/manifest.json: {"layers": {"out/<who>/<id>.png": {"v": version, "box": [x0, y0, x1, y1], "thumb": "out/thumbs/<who>/<id>.webp"}}}
- v: the newer of the layer's and the card picture's modification times, so the builder fetches a new copy only when one changed;
- box: where the item sits on the 1024 x 1536 canvas (pixels more than 10% opaque);
- thumb: the card picture, the layer cut to its box and fitted into a 256 px transparent square (a preview, the layer file is unchanged).
  Hair (jobs in hair_jobs.csv): a bust of the job's own figure wearing the hair, its flat backdrop made transparent, since
  hair on its own does not read as a hairstyle. Every hair card of a character has the same framing (the head the same
  size, cut across the chest at the bottom edge, which the builder lines up with the card's bottom edge); only hair
  that rises or spreads beyond the frame makes it bigger, upwards and sideways."""
import csv, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = f'{ROOT}/out/manifest.json'
FACE = {'jason': (507, 246, 150), 'lucia': (503, 262, 165)}   # face centre and size in the display figures (as in the builder)


def jobs():
    rows = list(csv.DictReader(open(f'{ROOT}/jobs.csv', newline='')))
    if os.path.exists(f'{ROOT}/hair_jobs.csv'): rows += list(csv.DictReader(open(f'{ROOT}/hair_jobs.csv', newline='')))
    return rows


def fit(item):                                                     # into a 256 px transparent square
    s = 256 / max(item.size)
    item = item.resize((max(1, round(item.width * s)), max(1, round(item.height * s))), Image.LANCZOS)
    sq = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); sq.alpha_composite(item, ((256 - item.width) // 2, (256 - item.height) // 2))
    return sq


def hair_card(im, box, job):                                       # the figure's head wearing the hair, backdrop transparent
    on = Image.open(f"{ROOT}/{job['figure']}").convert('RGBA').resize(im.size); on.alpha_composite(im)
    rgb = np.asarray(on.convert('RGB'), int); ref = rgb[[0, 0, -1, -1], [0, -1, 0, -1]].mean(0)
    lab, _ = ndi.label(np.abs(rgb - ref).max(-1) <= 12)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    a = np.where(np.isin(lab, list(edge)), 0, 255).astype(np.uint8)
    on.putalpha(Image.fromarray(a))
    cx, cy, d = FACE[job['character']]
    bottom, pad = cy + 1.25 * d, 0.12 * d                          # the chest line stays put; hair keeps a margin above and beside it
    side = max(2.8 * d, bottom - (box[1] - pad), 2 * max(cx - (box[0] - pad), box[2] + pad - cx))
    return on.crop(tuple(int(round(v)) for v in (cx - side / 2, bottom - side, cx + side / 2, bottom)))


def entry(layer, job=None):
    src = f'{ROOT}/{layer}'
    im = Image.open(src).convert('RGBA')
    box = im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    if not box: return None
    thumb = 'out/thumbs/' + layer[len('out/'):].rsplit('.', 1)[0] + '.webp'
    card = hair_card(im, box, job) if job and job['category'] == 'Hair' else im.crop(box)
    os.makedirs(os.path.dirname(f'{ROOT}/{thumb}'), exist_ok=True); fit(card).save(f'{ROOT}/{thumb}', 'WEBP', quality=88, method=6)
    return {'v': int(max(os.path.getmtime(src), os.path.getmtime(f'{ROOT}/{thumb}'))), 'box': list(box), 'thumb': thumb}   # a new card picture is fetched too


def load():
    try: return json.load(open(PATH))
    except (OSError, ValueError): return {'layers': {}}


def save(m):
    tmp = PATH + '.tmp'; json.dump(m, open(tmp, 'w'), separators=(',', ':'), sort_keys=True); os.replace(tmp, PATH)


def update(job):
    m = load(); e = entry(job['layer'], job)
    if e: m['layers'][job['layer']] = e
    else: m['layers'].pop(job['layer'], None)
    save(m)


def rebuild():
    m = {'layers': {}}
    for j in jobs():
        if os.path.exists(f"{ROOT}/{j['layer']}"):
            e = entry(j['layer'], j)
            if e: m['layers'][j['layer']] = e
    save(m); print(f"{len(m['layers'])} layers in out/manifest.json")


if __name__ == '__main__':
    rebuild()
