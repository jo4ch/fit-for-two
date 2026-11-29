"""The builder's list of finished layers, so the page knows what is ready without downloading every layer.
usage: .venv/bin/python tools/manifest.py          rebuild out/manifest.json for every job that has a layer
(tools/preview.py updates the entry for its own job at the end, so Codex keeps it current.)

out/manifest.json: {"layers": {"out/<who>/<id>.png": {"v": version, "box": [x0, y0, x1, y1], "thumb": "out/thumbs/<who>/<id>.webp"}}}
- v: the layer file's modification time, used by the builder to fetch a new copy only when the layer changed;
- box: where the item sits on the 1024 x 1536 canvas (pixels more than 10% opaque);
- thumb: the card picture, the layer cut to its box and fitted into a 256 px transparent square (a preview, the layer file is unchanged)."""
import csv, json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = f'{ROOT}/out/manifest.json'


def entry(layer):
    src = f'{ROOT}/{layer}'
    im = Image.open(src).convert('RGBA')
    box = im.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    if not box: return None
    thumb = 'out/thumbs/' + layer[len('out/'):].rsplit('.', 1)[0] + '.webp'
    item = im.crop(box); s = 256 / max(item.size)
    item = item.resize((max(1, round(item.width * s)), max(1, round(item.height * s))), Image.LANCZOS)
    sq = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); sq.alpha_composite(item, ((256 - item.width) // 2, (256 - item.height) // 2))
    os.makedirs(os.path.dirname(f'{ROOT}/{thumb}'), exist_ok=True); sq.save(f'{ROOT}/{thumb}', 'WEBP', quality=88, method=6)
    return {'v': int(os.path.getmtime(src)), 'box': list(box), 'thumb': thumb}


def load():
    try: return json.load(open(PATH))
    except (OSError, ValueError): return {'layers': {}}


def save(m):
    tmp = PATH + '.tmp'; json.dump(m, open(tmp, 'w'), separators=(',', ':'), sort_keys=True); os.replace(tmp, PATH)


def update(job):
    m = load(); e = entry(job['layer'])
    if e: m['layers'][job['layer']] = e
    else: m['layers'].pop(job['layer'], None)
    save(m)


def rebuild():
    m = {'layers': {}}
    for j in csv.DictReader(open(f'{ROOT}/jobs.csv', newline='')):
        if os.path.exists(f"{ROOT}/{j['layer']}"):
            e = entry(j['layer'])
            if e: m['layers'][j['layer']] = e
    save(m); print(f"{len(m['layers'])} layers in out/manifest.json")


if __name__ == '__main__':
    rebuild()
