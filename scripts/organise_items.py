"""One-off: move the owner's item renders into assets/items/ with clean paths and write the catalogue.
Moves files only (nothing is re-encoded). Safe to re-run: skips anything already moved."""
import csv, json, os, re, sys, unicodedata, collections
SRC, DST = sys.argv[1], 'assets/items'
nfc = lambda s: unicodedata.normalize('NFC', s)
def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower().replace('&', ' and ')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
rows = list(csv.DictReader(open(f'{SRC}/manifest.csv', encoding='utf-8-sig')))
disk = {nfc(os.path.relpath(os.path.join(d, f), SRC)): os.path.join(d, f) for d, _, fs in os.walk(SRC) for f in fs if f.endswith('.webp')}
WHO = {'Lucia': ('lucia', ['lucia']), 'Jason': ('jason', ['jason']), 'Both': ('shared', ['jason', 'lucia'])}
catalog, used, missing = [], set(), []
for r in rows:
    folder, chars = WHO[r['character']]
    m = re.match(r'^(.*)\s\((.*)\)$', r['name'])
    base, colour = (m.group(1), m.group(2)) if m else (r['name'], '')
    rel = f"{folder}/{slug(r['category'])}/{slug(r['type'])}/{slug(r['name'])}.webp"
    if rel in used: rel = rel[:-5] + f"-{r['id']}.webp"
    used.add(rel)
    src = disk.get(nfc(r['file']))
    if src is None and not os.path.exists(f'{DST}/{rel}'): missing.append(r['name']); continue
    os.makedirs(os.path.dirname(f'{DST}/{rel}'), exist_ok=True)
    if src and not os.path.exists(f'{DST}/{rel}'): os.replace(src, f'{DST}/{rel}')
    catalog.append({'id': r['id'], 'name': r['name'], 'item': base, 'colourway': colour, 'characters': chars,
                    'category': r['category'], 'type': r['type'], 'file': rel})
catalog.sort(key=lambda c: (c['category'], c['type'], c['name'], c['characters']))
json.dump(catalog, open(f'{DST}/catalog.json', 'w'), ensure_ascii=False, indent=0)
with open(f'{DST}/catalog.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['id', 'name', 'item', 'colourway', 'characters', 'category', 'type', 'file'])
    for c in catalog: w.writerow([c['id'], c['name'], c['item'], c['colourway'], '+'.join(c['characters']), c['category'], c['type'], c['file']])
print('catalogued', len(catalog), '| missing', len(missing), missing[:5])
print('by folder', collections.Counter(c['file'].split('/')[0] for c in catalog))
print('distinct garments (item name per character set)', len({(c['item'], tuple(c['characters'])) for c in catalog}))
