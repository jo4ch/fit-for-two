"""One-off: unpack the owner's hair pictures (assets/source/gtafits-hairstyles.zip) into assets/hair/ with clean paths
and write its catalogue. Pictures are copied as they are (256 px WebP: hairstyles on a grey display head turned
three-quarters, hair colours as swatches). The id is the 8-character code in the picture's address, the same kind of
id the clothing items use, so a hair layer is named like a clothing layer. Safe to re-run.

    .venv/bin/python scripts/organise_hair.py
"""
import csv, io, json, os, re, unicodedata, zipfile, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DST = f'{ROOT}/assets/source/gtafits-hairstyles.zip', f'{ROOT}/assets/hair'
WHO = {'Lucia': ('lucia', ['lucia']), 'Jason': ('jason', ['jason']), 'Both': ('shared', ['jason', 'lucia'])}


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace('&', ' and ')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


z = zipfile.ZipFile(SRC)
rows = list(csv.DictReader(io.TextIOWrapper(z.open('manifest.csv'), 'utf-8-sig')))
catalog, used = [], set()
for r in rows:
    folder, chars = WHO[r['character']]
    iid = re.search(r'/([0-9a-f]{8})\.webp$', r['source_url']).group(1)
    rel = f"{folder}/{slug(r['type'])}/{slug(r['name'])}.webp"
    if rel in used: rel = rel[:-5] + f'-{iid}.webp'
    used.add(rel)
    os.makedirs(os.path.dirname(f'{DST}/{rel}'), exist_ok=True)
    open(f'{DST}/{rel}', 'wb').write(z.read(r['file']))
    catalog.append({'id': iid, 'name': r['name'], 'characters': chars, 'category': r['category'], 'type': r['type'], 'file': rel})
assert len({c['id'] for c in catalog}) == len(catalog), 'ids are not unique'
catalog.sort(key=lambda c: (c['type'], c['name'], c['characters']))
json.dump(catalog, open(f'{DST}/catalog.json', 'w'), ensure_ascii=False, indent=0)
print('catalogued', len(catalog), collections.Counter((c['file'].split('/')[0], c['type']) for c in catalog))
