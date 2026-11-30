"""Price and where-to-get for every catalogue item, from the owner's assets/source/gtafits-clothing-data.json.

    python3 scripts/build_shops.py        writes web/shops.json

Items are matched to our catalogue by the render id (the file name of image.url_512), which is our catalogue id.
Style tags (Smart, Casual, Street, Sporty, Beach, Vintage, Outdoor) come from where the game sells an item: the shop
categories in the data (Formal, Sportswear, Swimwear, Thrift) and, inside the broad "Casual & Street" category, the
shop itself (one line per shop below: souvenir stands are Beach, gun and hunting stores Outdoor, and so on). Gas
stations, groceries and electronics stores sell merch and sunglasses and say nothing about style. An item sold in four
or more styles of shop goes with anything and gets none. The catalogue's own types and our kinds (web/slots.json, run
scripts/classify_items.py first) add Smart for dress shirts, blazers, tailored trousers, heels and smart shoes, Sporty
for track pants, sports bras, jerseys and leggings, and Beach for swimwear and flip flops.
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

# style tags, from the shops that sell each item and its type (see the top of this file)
STYLES = ['Smart', 'Casual', 'Street', 'Sporty', 'Beach', 'Vintage', 'Outdoor']
BY_CAT = {'Formal': 'Smart', 'Sportswear': 'Sporty', 'Swimwear': 'Beach', 'Thrift': 'Vintage'}
BY_SHOP = {'Podium Sports': 'Sporty', 'Ajax Gym': 'Sporty', 'Venus Fitness': 'Sporty', 'Dynamix Fitness': 'Sporty',
           'Flip Flop House': 'Beach', 'Wonder Whale': 'Beach', 'A&L Surf Mart': 'Beach', 'Island Dreams': 'Beach',
           'Stock 305': 'Street', 'Suburban': 'Street', 'Urban Legendz': 'Street', 'Drip Drops': 'Street',
           'MID': 'Casual', 'This / That': 'Casual', 'Slinger': 'Casual', 'Callus': 'Casual',
           'Big Shots': 'Outdoor', "Chuck's Tackle & Shot": 'Outdoor', 'Iron & Oak': 'Outdoor', 'Gellhorn Outfitters': 'Outdoor',
           'Quickscope': 'Outdoor', 'Thrillbilly Mud Club': 'Outdoor', "Phil's Ammu-Nation": 'Outdoor', 'Richardson Hunting': 'Outdoor'}
SOUVENIR = ('Souvenir', 'Gift', 'Kahuna', 'Lagoon', 'Waves', 'Washed Ashore', 'Beach Please', 'Telegraphe', "Leroy's", 'Sunshine Sally',
            'Coquina', 'Vice Style', 'Paddle Shack', 'Dollar Domain', 'Sea Swell', 'Starboard', 'Island Gifts', 'Dock Ring', "Billie's")
GUNS = ('Gun', 'Firearms', 'Supplies', 'Black Eagle', 'Woodhatch', 'Griffin Range', 'Rodgers Ranch', 'Guns Aplenty')
TYPE = {'Smart': {'Dress Shirts', 'Blazers', 'Tailored Pants', 'Evening Pants', 'Suit Pants', 'Brogues', 'Smart Shoes', 'Heels', 'Stilettos'},
        'Sporty': {'Sports Bras', 'Basic Sports Bras', 'Elite Sports Bras', 'Origins Sports Bras', 'Track Pants', 'Basic Track Pants', 'Sports Shorts',
                   'Basketball Jerseys', 'Football Jerseys', 'Sports Jerseys', 'Baseball Jerseys', 'Basketball Sneakers', 'Running Sneakers',
                   'Basic Leggings', 'Elite Leggings', 'Origins Leggings', 'Leggings', 'Track Jackets'},
        'Beach': {'Swim Shorts', 'Swimwear', 'Bikinis', 'Bikini Tops', 'Bikini Bottoms', 'Swimsuits', 'Flip Flops', 'Sarongs'}}
KIND = {'Blazers': 'Smart', 'Smart & flats': 'Smart', 'Heels': 'Smart', 'Swimwear': 'Beach'}
catalog = {r['id']: r for r in json.load(open(f'{ROOT}/assets/items/catalog.json'))}
slots_path = f'{ROOT}/web/slots.json'
kinds = {k: v.get('kind') for k, v in json.load(open(slots_path)).items()} if os.path.exists(slots_path) else {}
def shop_style(st):
    shop = st['name'].split(' - ')[0].strip()
    if st['cat'] in BY_CAT: return BY_CAT[st['cat']]
    if shop in BY_SHOP: return BY_SHOP[shop]
    if any(k in shop for k in SOUVENIR): return 'Beach'
    if any(k in shop for k in GUNS): return 'Outdoor'
    return None
for iid, e in items.items():
    r = catalog[iid]; acc = r['category'] == 'Accessories'; found = set()
    for sid in e.get('stores', []):
        sty = shop_style(stores[sid])
        if sty == 'Beach' and acc and stores[sid]['cat'] not in BY_CAT: continue   # souvenir stands sell every kind of accessory
        if sty: found.add(sty)
    if len(found) >= 4: found = set()                                            # sold everywhere: goes with anything
    found |= {k for k, types in TYPE.items() if r['type'] in types} | ({'Sporty'} if r['type'].startswith(('Elite ', 'Origins ')) else set())
    if kinds.get(iid) in KIND: found.add(KIND[kinds[iid]])
    if found: e['style'] = [x for x in STYLES if x in found]
print('style tags:', {x: sum(x in e.get('style', []) for e in items.values()) for x in STYLES}, '| none:', sum('style' not in e for e in items.values()))

out = {'source': 'gtafits-clothing-data.json (owner supplied), ' + src['meta'].get('generated', ''), 'stores': stores, 'items': items}
path = f'{ROOT}/web/shops.json'
json.dump(out, open(path, 'w'), separators=(',', ':'))
print(f'{len(items)} items ({unmatched} not in our catalogue), {len(stores)} stores -> {os.path.relpath(path, ROOT)} ({os.path.getsize(path) // 1024} KB)')
print('with price:', sum('price' in e for e in items.values()), '| sold in stores:', sum('stores' in e for e in items.values()),
      '| other way to get:', sum('obtain' in e and 'stores' not in e for e in items.values()))
