"""Queue a curated wardrobe for the Codex layer factory: basics that combine into whole outfits, in run order.

Codex works down pipeline/jobs.csv and stops at the ChatGPT image limit, so the order is the priority: core tops,
bottoms and shoes for both characters first, then shirts, dresses, skirts and more shoes, then layers and
accessories, then more colours of the same basics. Jason and Lucia alternate, so both move on together.

Rewrites pipeline/jobs.csv as: finished jobs, jobs that only need their cut-out, then these picks (new job numbers,
item pictures written to pipeline/items/). Other unstarted jobs move to pipeline/jobs_later.csv to add back later.

    .venv/bin/python scripts/curated_jobs.py --dry      list what would be queued
    .venv/bin/python scripts/curated_jobs.py            write it
"""
import csv, json, os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAC = f'{ROOT}/pipeline'

PICKS = [   # (character, item, colourway)
    # core: tops, bottoms, shoes
    ('jason', 'Crew Neck T-Shirt', 'Black'), ('lucia', 'Slim Crew Neck T-Shirt', 'White'),
    ('jason', 'Slinger Straight Jeans', 'Medium Faded Indigo'), ('lucia', 'Slinger Straight Cuffed Jeans', 'Medium Faded Indigo'),
    ('jason', 'Leather Sneakers', 'White'), ('lucia', 'Classic Tennis Shoes', 'White & Green Heel Tab'),
    ('jason', 'Crew Neck T-Shirt', 'New Navy'), ('lucia', 'Slim Crew Neck T-Shirt', 'Black'),
    ('jason', 'Slinger Straight Jeans', 'Black Overdye'), ('lucia', 'Slinger Skinny Jeans', 'Black Overdye'),
    ('jason', 'Slim Stretch Chinos', 'Taupe'), ('lucia', 'Linen Dress Pants', 'Ivory'),
    ('jason', 'Heat Basic T-Shirt', 'Light Gray Heather Melange'), ('lucia', 'Scoop Neck Tank', 'White'),
    ('jason', 'Muscle Tank', 'White'), ('lucia', 'Scoop Neck Tank', 'Black'),
    ('jason', 'Low Top Skate Shoes', 'Black Mono'), ('lucia', 'Side Zip Ankle Boots', 'Black Suede'),
    ('jason', 'Slinger Cutoffs', 'Dark Faded Indigo'), ('lucia', 'Cutoff Mini Skirt', 'Medium Sand Wash'),
    ('jason', 'Classic Joggers', 'Gray Heather Melange'), ('lucia', 'Terry Sweatpants', 'Light Gray Heather Melange'),
    # more outfits: shirts, dresses, skirts, shorts, shoes
    ('jason', 'Slim Fit Long Sleeve Shirt', 'White'), ('lucia', 'Scoop Neck Side Slit Dress', 'Black'),
    ('jason', 'Relaxed Pressed Crease Pants', 'Black'), ('lucia', 'Ankle Strap Stilettos', 'Black Leather'),
    ('jason', 'Penny Loafers', 'Black Leather'), ('lucia', 'High Split Maxi Skirt', 'Black Satin'),
    ('jason', 'Short Sleeve Shirt', 'White'), ('lucia', 'Oversized Linen Shirt', 'Ivory'),
    ('jason', 'Hawaiian Shirt', 'Black & Gray Floral'), ('lucia', 'Beach Shorts', 'Ivory'),
    ('jason', 'THIS-THAT Swim Shorts', 'Soft Blue Seersucker'), ('lucia', 'Double Thick Strap Sandals', 'Tan'),
    ('jason', 'Slab Skinny Thong Flip Flops', 'Black'), ('lucia', 'Pleated Mini Skirt', 'White'),
    ('jason', 'Slim Fit Long Sleeve Shirt', 'Black'), ('lucia', 'Satin Slip Dress', 'Ruby Red'),
    ('jason', 'Classic Fit Shirt', 'Light Faded Indigo'), ('lucia', 'Pressed Crease Chino Shorts', 'Black'),
    ('jason', 'Muscle Tank', 'Black'), ('lucia', 'High Waist Bike Shorts', 'Black Space Dye Melange'),
    ('jason', 'Crew Neck T-Shirt', 'Dark Olive'), ('lucia', 'Heat Zipped Sleeveless Romper', 'Olive'),
    ('jason', 'Leather Work Boots', 'Black'), ('lucia', 'Side Stripe Mini Dress', 'Light Gray Heather Melange'),
    ('jason', 'Long Sleeve Crew Neck', 'Black'), ('lucia', 'Espadrilles', 'Cream Linen'),
    # layers and accessories
    ('jason', 'Weathered Racer Jacket', 'Black'), ('lucia', 'Baddie Cropped Denim Jacket', 'Medium Faded Indigo'),
    ('jason', 'Slinger Sweatshirt', 'Light Gray Heather Melange'), ('lucia', 'Rib Knit Button Cardigan', 'Midnight Blue'),
    ('jason', 'Knitted V Neck Sweater', 'Dark Blue'), ('lucia', 'Simple Open Hoop Earrings', 'Gold'),
    ('jason', 'MID Logo Pullover Hoodie', 'Black'), ('lucia', 'Double Chain Necklace', 'Gold'),
    ('jason', 'Double Pocket Zip Jacket', 'Olive'), ('lucia', 'Cat Eye Shades', 'Black'),
    ('jason', 'Classic Aviators', 'Silver & Smoky'), ('lucia', 'Bangle Set', 'Gold'),
    ('jason', 'Classic Curb Chain', 'Silver'), ('jason', 'Takio Digital Watch', 'Black'),
    # more colours of the same basics, and a few more pieces
    ('jason', 'Crew Neck T-Shirt', 'Ivory'), ('lucia', 'Slim Crew Neck T-Shirt', 'Taupe'),
    ('jason', 'Slinger Straight Jeans', 'Light Faded Indigo'), ('lucia', 'Slinger Cropped Mom Jeans', 'Light Faded Indigo'),
    ('jason', 'Classic Low Tops', 'White & Black'), ('lucia', 'Classic Low Tops', 'White & Black'),
    ('jason', 'Slim Stretch Chinos', 'Olive'), ('lucia', 'Linen Dress Pants', 'Black'),
    ('jason', 'Single Breasted Blazer', 'Black'), ('lucia', 'Pointed Toe Court Shoes', 'Black Patent Leather'),
    ('jason', 'Short Sleeve Shirt', 'Black'), ('lucia', 'Scoop Neck Side Slit Dress', 'Icy Blue'),
    ('jason', 'Short Sleeve Shirt', 'Navy Botanical'), ('lucia', 'Jersey Mini Skirt', 'Black'),
    ('jason', 'Slim Fit Chino Shorts', 'Navy Linen'), ('lucia', 'High Waisted Denim Shorts', 'Ivory'),
    ('jason', 'Moc Toe Boots', 'Tan Leather'), ('lucia', 'Block Heel Ankle Boots', 'Warm Brown Suede'),
    ('jason', 'Crew Neck T-Shirt', 'Sage Gray'), ('lucia', 'Slim Crew Neck T-Shirt', 'Moss Green'),
    ('jason', 'Henley Top', 'Olive'), ('lucia', 'Scoop Neck Tank', 'Cream'),
    ('jason', 'Slim Fit Chino Shorts', 'Black Linen'), ('lucia', 'Wide Creased Suit Pants', 'Taupe'),
    ('jason', 'Classic Track Shorts', 'Midnight Blue'), ('lucia', 'Cuffed Joggers', 'Black'),
    ('jason', 'Slim Stretch Chinos', 'Dark Blue'), ('lucia', 'Ruched Drawstring Skirt', 'Muted Blue'),
    ('jason', 'Heat Pullover Hoodie', 'Ivory'), ('lucia', 'Slinger Tank', 'Light Gray Heather Melange'),
    ('jason', 'Knitted V Neck Sweater', 'White'), ('lucia', 'Scoop Neck Side Slit Dress', 'Dark Taupe'),
    ('jason', 'Long Sleeve Trucker Jacket', 'Black Overdye'), ('lucia', 'Long Sleeve Trucker Jacket', 'Medium Bleach Wash'),
    ('jason', 'Espadrilles', 'Olive Suede'), ('lucia', 'Heat Zipped Track Jacket', 'Light Sage'),
    ('jason', 'Browline Shades', 'Black'), ('lucia', 'Large Hoop Earrings', 'Silver'),
    ('jason', 'Slouch Beanie', 'Black'), ('lucia', 'Braided Leather Bracelet', 'Walnut'),
]

slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', 'and')).strip('-')
has = lambda p: os.path.exists(f'{FAC}/{p}')


def main(dry):
    cat = json.load(open(f'{ROOT}/assets/items/catalog.json'))
    rows = list(csv.DictReader(open(f'{FAC}/jobs.csv', newline='')))
    fields = list(rows[0].keys())
    picks = []
    for who, item, colour in PICKS:
        m = [r for r in cat if who in r['characters'] and r['item'] == item and r['colourway'] == colour]
        if len(m) != 1: sys.exit(f'not exactly one catalogue match: {who} {item} ({colour})')
        picks.append((who, m[0]))
    ids = {r['id'] for _, r in picks}
    done = [r for r in rows if has(r['layer'])]
    cut_only = [r for r in rows if not has(r['layer']) and has(r['worn'])]
    later = [r for r in rows if not has(r['layer']) and not has(r['worn']) and r['item_id'] not in ids]
    queued = {r['item_id'] for r in done + cut_only}
    nxt = max(int(r['job']) for r in rows) + 1
    new = []
    for who, r in picks:
        if r['id'] in queued: continue
        job = str(nxt); nxt += 1; s = slug(r['item'])
        new.append({'job': job, 'character': who, 'category': r['category'], 'type': r['type'], 'name': r['name'], 'item_id': r['id'],
                    'figure': f'figures/{who}.png', 'item': f"items/{job}_{who}_{slug(r['category'])}_{s}.png", 'worn': f'work/{job}/1_worn.png',
                    'layer': f"out/{who}/{r['id']}.png", 'preview': f'previews/{job}_{who}_{s}.jpg'})
        print(f"{job} {who:<5} {r['name']}")
    print(f"{len(done)} done, {len(cut_only)} need only the cut-out, {len(new)} new ({sum(n['character'] == 'jason' for n in new)} Jason), "
          f"{len(later)} moved to jobs_later.csv")
    if dry: return
    for n in new:
        r = next(r for _, r in picks if r['id'] == n['item_id'])
        im = Image.open(f"{ROOT}/assets/items/{r['file']}").convert('RGBA')
        bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
        bg.convert('RGB').resize((512, 512)).save(f"{FAC}/{n['item']}")
    def write(path, rs):
        with open(path, 'w', newline='') as f:
            w = csv.DictWriter(f, fieldnames=fields, lineterminator='\r\n'); w.writeheader(); w.writerows(rs)
    later_path = f'{FAC}/jobs_later.csv'
    if os.path.exists(later_path): later = list(csv.DictReader(open(later_path, newline=''))) + later
    write(f'{FAC}/jobs.csv', done + cut_only + new)
    write(later_path, later)
    print('written')


if __name__ == '__main__':
    main('--dry' in sys.argv)
