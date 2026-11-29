"""Add a batch of jobs to the Codex layer factory: picks a varied set of catalogue items per character,
writes their item pictures (the render on white, 512 px) to pipeline/items/ and appends rows to pipeline/jobs.csv.

    .venv/bin/python scripts/add_jobs.py --dry      list what would be picked
    .venv/bin/python scripts/add_jobs.py            write it

Variety: a count per browse group and kind for each character (PLAN), one item per base item, items not
already in jobs.csv, items with a listed price first, random but repeatable (SEED). Left out for now:
swimwear, bras, bandeaus, bodysuits and Lucia's blazers (ChatGPT's safety filter), clear materials (unsolved). SPEC D38.
"""
import csv, json, os, random, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAC = f'{ROOT}/pipeline'
SEED = 3

PLAN = {
    'lucia': {
        ('Tops', 'T-shirts'): 5, ('Tops', 'Crop tops'): 4, ('Tops', 'Tanks'): 3, ('Tops', 'Long sleeves'): 2,
        ('Shirts & hoodies', 'Shirts'): 2, ('Shirts & hoodies', 'Hoodies'): 2, ('Shirts & hoodies', 'Sweatshirts & knits'): 2, ('Shirts & hoodies', 'Jerseys'): 2,
        ('Jackets', 'Denim'): 2, ('Jackets', 'Leather'): 1, ('Jackets', 'Track & wind'): 1, ('Jackets', 'Bombers'): 1, ('Jackets', 'Jackets'): 1, ('Jackets', 'Vests'): 1,
        ('Dresses & one-pieces', 'Dresses'): 6, ('Dresses & one-pieces', 'Jumpsuits'): 2, ('Outfits', 'Outfits'): 1,
        ('Bottoms', 'Jeans'): 2, ('Bottoms', 'Joggers'): 2, ('Bottoms', 'Leggings'): 1, ('Bottoms', 'Shorts'): 2, ('Bottoms', 'Skirts'): 3, ('Bottoms', 'Trousers'): 2,
        ('Shoes', 'Sneakers'): 4, ('Shoes', 'Boots'): 2, ('Shoes', 'Heels'): 2, ('Shoes', 'Sandals & slides'): 1,
        ('Hats', 'Caps'): 2, ('Hats', 'Hats'): 1, ('Hats', 'Beanies'): 1, ('Glasses', 'Sunglasses'): 1, ('Glasses', 'Glasses'): 1,
        ('Masks', 'Bandanas'): 1, ('Masks', 'Ski masks'): 1, ('Jewellery', 'Necklaces'): 1, ('Jewellery', 'Watches'): 1, ('Jewellery', 'Bracelets'): 1,
    },
    'jason': {
        ('Tops', 'T-shirts'): 7, ('Tops', 'Tanks'): 3, ('Tops', 'Long sleeves'): 3,
        ('Shirts & hoodies', 'Shirts'): 5, ('Shirts & hoodies', 'Hoodies'): 3, ('Shirts & hoodies', 'Sweatshirts & knits'): 3, ('Shirts & hoodies', 'Jerseys'): 2,
        ('Jackets', 'Blazers'): 1, ('Jackets', 'Bombers'): 1, ('Jackets', 'Denim'): 2, ('Jackets', 'Jackets'): 1, ('Jackets', 'Leather'): 1,
        ('Jackets', 'Track & wind'): 1, ('Jackets', 'Varsity'): 1, ('Jackets', 'Vests'): 1,
        ('Outfits', 'Outfits'): 2,
        ('Bottoms', 'Jeans'): 3, ('Bottoms', 'Joggers'): 2, ('Bottoms', 'Shorts'): 4, ('Bottoms', 'Trousers'): 4,
        ('Shoes', 'Sneakers'): 4, ('Shoes', 'Boots'): 2, ('Shoes', 'Sandals & slides'): 2, ('Shoes', 'Smart & flats'): 2,
        ('Hats', 'Caps'): 2, ('Hats', 'Hats'): 1, ('Hats', 'Beanies'): 1, ('Glasses', 'Sunglasses'): 1, ('Glasses', 'Glasses'): 1,
        ('Masks', 'Gaiters & wraps'): 1, ('Jewellery', 'Necklaces'): 1, ('Jewellery', 'Watches'): 1,
    },
}
SKIP_KINDS = {'Swimwear', 'Bras & bralettes', 'Bodysuits'}
SKIP_WORDS = re.compile(r'\b(bikini|bra|bralette|bandeau|tube|lingerie|corset|bustier|thong|swim\w*|acrylic|clear)\b', re.I)   # filter risks; clear materials unsolved
SKIP = {'lucia': {'Blazers'}, 'jason': set()}

slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', 'and')).strip('-')


def main(dry):
    cat = json.load(open(f'{ROOT}/assets/items/catalog.json'))
    slots = json.load(open(f'{ROOT}/web/slots.json'))
    shops = json.load(open(f'{ROOT}/web/shops.json'))['items']
    raw = open(f'{FAC}/jobs.csv', newline='').read()
    rows = list(csv.DictReader(raw.splitlines()))
    have_ids = {r['item_id'] for r in rows}
    have_base = {(r['character'], r['name'].split(' (')[0]) for r in rows}
    nxt = max(int(r['job']) for r in rows) + 1
    rnd = random.Random(SEED)
    picked = []
    for who, plan in PLAN.items():
        for (group, kind), n in plan.items():
            pool = [r for r in cat if who in r['characters'] and slots.get(r['id'], {}).get('group') == group and slots[r['id']].get('kind') == kind
                    and kind not in SKIP_KINDS and kind not in SKIP[who] and not SKIP_WORDS.search(r['name'])
                    and r['id'] not in have_ids and (who, r['item']) not in have_base]
            rnd.shuffle(pool)
            pool.sort(key=lambda r: 'price' not in shops.get(r['id'], {}))     # priced first, random within
            seen = set()
            for r in pool:
                if len([p for p in picked if p[1] == (group, kind) and p[0] == who]) >= n: break
                if r['item'] in seen: continue
                seen.add(r['item']); picked.append((who, (group, kind), r))
            got = len([p for p in picked if p[1] == (group, kind) and p[0] == who])
            if got < n: print(f'  short: {who} {group}/{kind} {got} of {n}')
    out = []
    for who, (group, kind), r in picked:
        job = str(nxt); nxt += 1
        s = slug(r['item'])
        item = f"items/{job}_{who}_{slug(r['category'])}_{s}.png"
        out.append({'job': job, 'character': who, 'category': r['category'], 'type': r['type'], 'name': r['name'], 'item_id': r['id'],
                    'figure': f'figures/{who}.png', 'item': item, 'worn': f'work/{job}/1_worn.png', 'layer': f"out/{who}/{r['id']}.png",
                    'preview': f'previews/{job}_{who}_{s}.jpg'})
        print(f"{job} {who:<5} {group}/{kind:<20} {r['name']}")
    print(f"{len(out)} jobs ({sum(o['character'] == 'lucia' for o in out)} Lucia, {sum(o['character'] == 'jason' for o in out)} Jason)")
    if dry: return
    for o in out:
        r = next(r for r in cat if r['id'] == o['item_id'])
        im = Image.open(f"{ROOT}/assets/items/{r['file']}").convert('RGBA')
        bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
        bg.convert('RGB').resize((512, 512)).save(f"{FAC}/{o['item']}")
    fields = list(rows[0].keys())
    text = raw.rstrip('\r\n') + '\r\n' + '\r\n'.join(','.join(f'"{o[f]}"' if ',' in o[f] else o[f] for f in fields) for o in out) + '\r\n'
    open(f'{FAC}/jobs.csv', 'w', newline='').write(text)
    print('written')


if __name__ == '__main__':
    main('--dry' in sys.argv)
