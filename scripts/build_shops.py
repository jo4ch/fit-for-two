"""Price and where-to-get for every catalogue item, from the owner's assets/source/gtafits-clothing-data.json.

    python3 scripts/build_shops.py        writes web/shops.json

Items are matched to our catalogue by the render id (the file name of image.url_512), which is our catalogue id.
lat/lng are the source site's map coordinates (a 256 x 256 Leaflet "simple" square, lat negative downwards),
kept as they are so any base map covering the same square can be laid under them later.
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(f'{ROOT}/assets/source/gtafits-clothing-data.json'))
ours = {r['id'] for r in json.load(open(f'{ROOT}/assets/items/catalog.json'))}

stores, items, unmatched = {}, {}, 0
for k, s in src['stores'].items():
    stores[str(k)] = {'name': s['name'], 'cat': s['category'], 'area': (s.get('area') or '').replace('Located in ', '').rstrip('.') or None,
                      'lat': round(s['lat'], 3), 'lng': round(s['lng'], 3)}
for it in src['items']:
    url = (it.get('image') or {}).get('url_512')
    iid = url.rsplit('/', 1)[1].split('.')[0] if url else None
    if iid not in ours: unmatched += 1; continue
    e = {}
    if it['price_min'] is not None: e['price'] = [it['price_min'], it['price_max']] if it['price_max'] != it['price_min'] else [it['price_min']]
    ids = []
    for s in it['stores']:
        sid = str(s['id'])
        if sid not in stores:   # a store only listed on the item
            stores[sid] = {'name': s['name'], 'cat': s['category'], 'area': (s.get('area') or '').replace('Located in ', '').rstrip('.') or None,
                           'lat': round(s['lat'], 3), 'lng': round(s['lng'], 3)}
        ids.append(sid)
    if ids: e['stores'] = ids
    if it.get('obtain'): e['obtain'] = {'how': it['obtain'].get('how'), 'detail': it['obtain'].get('detail')}
    if it.get('acquisition'): e['acq'] = it['acquisition']
    items[iid] = e

# the same shop listed twice (same name, within half a map unit): keep one id. Same-name shops further apart are real branches.
alias = {}
ids = list(stores)
for i, a in enumerate(ids):
    if a in alias: continue
    for b in ids[i + 1:]:
        if b not in alias and stores[a]['name'] == stores[b]['name'] and abs(stores[a]['lat'] - stores[b]['lat']) + abs(stores[a]['lng'] - stores[b]['lng']) < 0.5:
            alias[b] = a
for b in alias: del stores[b]
for e in items.values():
    if 'stores' in e: e['stores'] = list(dict.fromkeys(alias.get(x, x) for x in e['stores']))
print(f'{len(alias)} duplicate shop entries merged')

out = {'source': 'gtafits-clothing-data.json (owner supplied), ' + src['meta'].get('generated', ''), 'stores': stores, 'items': items}
path = f'{ROOT}/web/shops.json'
json.dump(out, open(path, 'w'), separators=(',', ':'))
print(f'{len(items)} items ({unmatched} not in our catalogue), {len(stores)} stores -> {os.path.relpath(path, ROOT)} ({os.path.getsize(path) // 1024} KB)')
print('with price:', sum('price' in e for e in items.values()), '| sold in stores:', sum('stores' in e for e in items.values()),
      '| other way to get:', sum('obtain' in e and 'stores' not in e for e in items.values()))
