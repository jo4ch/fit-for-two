"""Queue a curated wardrobe for the Codex layer factory: basics that combine into whole outfits, in run order.

Codex works down pipeline/jobs.csv and stops at the ChatGPT image limit, so the order is the priority: core tops,
bottoms and shoes for both characters first, then shirts, dresses, skirts and more shoes, then layers and
accessories, then more colours of the same basics. Jason and Lucia alternate, so both move on together.

Rewrites pipeline/jobs.csv as: finished jobs, jobs that only need their cut-out, then the picks not made yet. A pick that
is already an unstarted job (in jobs.csv or jobs_later.csv, for example a layer set aside for a redo) keeps its job
number; the others get new numbers and their item pictures are written to pipeline/items/. Unstarted jobs that are not
picks go to pipeline/jobs_later.csv to add back later. Run it again after adding picks: finished ones are skipped.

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
    # round 2 (2026-11-30): more shoes, jackets and bottoms first, then shirts, knits and dresses, then accessories,
    # then more colours of the same pieces
    ('jason', 'Canvas Low Tops', 'White & Black'), ('lucia', 'Canvas Low Tops', 'Black & White'),
    ('jason', 'Regular Fit Jeans', 'Indigo'), ('lucia', 'Baggy Jeans', 'Medium Faded Indigo'),
    ('jason', 'Rib Knit Polo Shirt', 'Black'), ('lucia', 'Slim Fit Tank', 'Black'),
    ('jason', 'Collared Bomber Jacket', 'Black Suede'), ('lucia', 'Classic Biker Jacket', 'Black'),
    ('jason', 'Drawstring Chinos', 'White Linen'), ('lucia', 'High Waisted Zip Cargos', 'Rich Olive'),
    ('jason', 'Chelsea Boots', 'Brown Leather'), ('lucia', 'Leather Platform Boots', 'Black'),
    ('jason', 'Long Sleeve Cuban Shirt', 'White'), ('lucia', 'Long Sleeve Satin Blouse', 'White'),
    ('jason', 'Slim Classic Cargos', 'Earthy Green'), ('lucia', 'Slinger Skinny Jeans', 'Medium Faded Indigo'),
    ('jason', 'Henley T-Shirt', 'White'), ('lucia', 'Henley Tank', 'White'),
    ('jason', 'Suede Sneakers', 'Black'), ('lucia', 'Ballet Flats', 'Black Polyester Mesh'),
    ('jason', 'Leather Racer Jacket', 'Chestnut'), ('lucia', 'Cropped Denim Jacket', 'Light Sand Wash'),
    ('jason', 'Classic Joggers', 'Black'), ('lucia', 'Cuffed Joggers', 'Pale Gray'),
    ('jason', 'Boxy Crew Neck T-Shirt', 'White'), ('lucia', 'Basic Jersey T-Shirt', 'Faded Black'),
    ('jason', 'Wingtip Brogues', 'Dark Brown Leather'), ('lucia', 'H Strap Sandals', 'Black Leather'),
    ('jason', 'Slim Fit Chino Shorts', 'Beige'), ('lucia', 'High Waisted Denim Shorts', 'Raw Indigo'),
    ('jason', 'Knitted V Neck Sweater', 'Black'), ('lucia', 'Rib Knit Button Cardigan', 'Ash Gray'),
    ('jason', 'Rib Knit Polo Shirt', 'White'), ('lucia', 'Long Sleeve Top', 'Black'),
    ('jason', 'Slim Fit Jeans', 'Medium Faded Indigo'), ('lucia', 'Slinger Cropped Mom Jeans', 'Black Overdye'),
    ('jason', 'Canvas High Tops', 'Faded Black'), ('lucia', 'Classic Low Tops', 'White & Gum Sole'),
    ('jason', 'Heat Zipped Hoodie', 'Midnight Blue'), ('lucia', 'Heat Zipped Hoodie', 'Light Gray Heather Melange'),
    ('jason', 'Side Stripe Harrington Jacket', 'Rich Olive'), ('lucia', 'Long Sleeve Trucker Jacket', 'Dark Faded Black'),
    ('jason', "De'Luge Resort Shirt", 'White Viscose'), ('lucia', 'Oversized Linen Shirt', 'Baby Blue'),
    ('jason', 'Drawstring Chinos', 'Black'), ('lucia', 'Linen Dress Pants', 'Camel'),
    ('jason', 'Horsebit Loafers', 'Black Leather & Gold'), ('lucia', 'Pointed Toe Court Shoes', 'Light Pink Leather'),
    ('jason', 'Basic Jersey T-Shirt', 'Muted Brown'), ('lucia', 'Halterneck Crop Top', 'Sky Blue'),
    ('jason', 'Regular Cargo Shorts', 'Black'), ('lucia', 'Slinger Wide Leg Shorts', 'Dark Faded Indigo'),
    ('jason', 'Logger Boots', 'Brown Leather'), ('lucia', 'Ankle Work Boots', 'Brown'),
    ('jason', 'Flannel Shirt', 'Brown & Beige Plaid'), ('lucia', 'Yoke Detail Shirt', 'Red Buffalo Plaid'),
    ('jason', 'Slim Pressed Crease Pants', 'Dark Slate'), ('lucia', 'Wide Creased Suit Pants', 'Midnight Blue'),
    ('jason', 'Peaked Lapel Blazer', 'Midnight Blue'), ('lucia', 'Tailored Pencil Skirt', 'Black'),
    ('jason', 'Thick Strap Sandals', 'Chocolate'), ('lucia', 'Thick Cross Strap Sandals', 'Warm Brown Suede'),
    ('jason', 'Lounge Shorts', 'Black'), ('lucia', 'Knee High Leather Boots', 'Burgundy'),
    ('jason', 'Onguard Fleece Sweatshirt', 'Midnight Blue'), ('lucia', 'Onguard Fleece Sweatshirt', 'Almond'),
    ('jason', 'Long Sleeve T-Shirt', 'White'), ('lucia', 'Long Sleeve Crop Top', 'Cream Lettuce Edge'),
    ('jason', 'Denim Chore Jacket', 'Dark Faded Indigo'), ('lucia', 'MID Rib Knit Track Jacket', 'Light Gray Heather Melange'),
    ('jason', 'Loose Fit Jeans', 'Faded Indigo'), ('lucia', 'Second-Hand Bootcut Jeans', 'Faded Dark Indigo'),
    ('jason', 'Running Sneakers', 'Charcoal & Navy'), ('lucia', 'Center Seam Sneakers', 'Light Tan Weave'),
    ('jason', 'Short Sleeve Shirt', 'Olive'), ('lucia', 'Cuban Shirt', 'Blue & White Stripes'),
    ('jason', 'Old Denim Cutoffs', 'Faded Light Indigo'), ('lucia', 'Denim Cutoffs', 'Black Overdye'),
    ('jason', 'Polo Sweatshirt', 'Navy'), ('lucia', 'Basic Sweatshirt', 'Black'),
    ('jason', 'Distressed Denim Shirt', 'Medium Faded Indigo'), ('lucia', 'Classic Fit Shirt', 'Medium Bleach Wash'),
    ('jason', 'Basketball Low Tops', 'White, Gray & Black'), ('lucia', 'Canvas High Tops', 'Black & White'),
    ('jason', 'Canvas Chore Jacket', 'Tan'), ('lucia', 'Classic Biker Jacket', 'Brown Distressed Leather'),
    ('jason', 'Side Stripe Track Pants', 'Black & White'), ('lucia', 'Drawstring Pants', 'Ivory'),
    ('jason', 'Mid Thigh Swim Shorts', 'Black Botanical'), ('lucia', 'Scoop Neck Side Slit Dress', 'Faded Blue'),
    ('jason', 'Thick Band Slides', 'Black'), ('lucia', 'Classic Foam Slides', 'Ivory'),
    ('jason', 'Rib Knit Buttoned Shirt', 'Ivory'), ('lucia', 'Adorn Mini Dress', 'Burgundy'),
    ('jason', 'Crew Neck T-Shirt', 'Dark Brown'), ('lucia', 'Sleeveless Mini Dress', 'Black-Gray Slanted Checkered'),
    ('jason', 'Pullover Hoodie', 'Light Gray Heather Melange'), ('lucia', 'Scoop Neck Side Slit Dress', 'White & Black Striped'),
    ('jason', 'Retro Zipped Windbreaker', 'Faded Black'), ('lucia', 'Jersey Mini Skirt', 'Black & White Striped'),
    ('jason', 'Canvas Slip-Ons', 'Black & White'), ('lucia', 'Gladiator Strap Sandals', 'Tan'),
    ('jason', 'Loose Linen Pants', 'Khaki'), ('lucia', 'Wide Leg Dress Pants', 'White'),
    ('jason', 'Basketball Shorts', 'Black'), ('lucia', 'Short Cargo Shorts', 'Beige'),
    ('jason', 'Old Flannel Shirt', 'Red & Black Plaid'), ('lucia', 'Oversized Plaid Shirt', 'Faded Black & Gray'),
    ('lucia', 'Cargo Mini Skirt', 'Black'), ('lucia', 'Side Zip Ankle Boots', 'Taupe Suede'),
    ('jason', 'Baseball Cap', 'White & Black'), ('lucia', 'MID Modern Cap', 'Ivory'),
    ('jason', 'Round Shades', 'Gold & Black'), ('lucia', 'Slim Metal Shades', 'Gold & Brown'),
    ('jason', 'Classic Analog Watch', 'Gold & Brown'), ('lucia', 'Eraso Analog Watch', 'Brown Leather & Silver'),
    ('jason', 'Rope Chain', 'Gold'), ('lucia', 'Paperclip Chain Necklace', 'Gold'),
    ('jason', 'Multi Bracelet Set', 'Brown Leather & Silver'), ('lucia', 'Thin Hoop Earrings', 'Gold'),
    ('jason', 'Bucket Hat', 'Black Woven'), ('lucia', 'Curved Brim Visor', 'Brown Raffia'),
    ('jason', 'Raffia Panama Hat', 'Light with Black Band'), ('lucia', 'Raffia Panama Hat', 'Light with Black Band'),
    ('jason', 'Fine Curb Chain', 'Silver'), ('lucia', 'Triple Bangle Set', 'Silver'),
    ('jason', 'Triple Chronograph Watch', 'Platinum Chainlink'), ('lucia', 'Oval Cat Eye Shades', 'Black'),
    ('jason', 'Rectangle Aviators', 'Black & Brown'), ('lucia', 'Cowrie Shell Necklace', 'White'),
    ('jason', 'MID Modern Cap', 'Black'), ('lucia', 'Chunky Wood Bead Bracelet', 'Light Brown'),
    ('jason', 'Baseball Cap', 'Fern Green'), ('lucia', 'Fishbone Choker', 'Silver'),
    ('lucia', 'Twisted Strap Stilettos', 'Silver'), ('lucia', 'Cutoff Mini Skirt', 'Dark Faded Black'),
    ('jason', 'Rib Knit Polo Shirt', 'Forest Green'), ('lucia', 'Scoop Neck Tank', 'Earthy Green'),
    ('jason', 'Rib Knit Polo Shirt', 'Dark Blue'), ('lucia', 'Henley Tank', 'Black'),
    ('jason', 'Henley T-Shirt', 'Black'), ('lucia', 'Slim Fit Tank', 'White'),
    ('jason', 'Boxy Crew Neck T-Shirt', 'Black'), ('lucia', 'Basic Jersey T-Shirt', 'Muted Brown'),
    ('jason', 'Long Sleeve Cuban Shirt', 'Black'), ('lucia', 'Long Sleeve Satin Blouse', 'Black'),
    ('jason', 'Long Sleeve Cuban Shirt', 'Moss Green'), ('lucia', 'Thick Strap Tank', 'Faded Black'),
    ('jason', "De'Luge Resort Shirt", 'Dark Blue Viscose'), ('lucia', 'Long Buttoned Beach Shirt', 'Cream Linen'),
    ('jason', 'Drawstring Chinos', 'Rich Olive'), ('lucia', 'Linen Dress Pants', 'Olive'),
    ('jason', 'Slim Stretch Chinos', 'Black'), ('lucia', 'High Waisted Zip Cargos', 'Ivory'),
    ('jason', 'Slim Stretch Chinos', 'Ivory'), ('lucia', 'Drawstring Pants', 'Black'),
    ('jason', 'Classic Joggers', 'Midnight Blue'), ('lucia', 'Terry Sweatpants', 'Muted Sage'),
    ('jason', 'Slim Classic Cargos', 'Black Contrast Stitch'), ('lucia', 'Lightweight Cargos', 'Black'),
    ('jason', 'Slinger Slim Fit Jeans', 'Raw Indigo'), ('lucia', 'Slinger Skinny Jeans', 'Raw Indigo'),
    ('jason', 'Regular Fit Jeans', 'Dark Faded Black'), ('lucia', 'Baggy Jeans', 'Dark Faded Black'),
    ('jason', 'Slim Fit Chino Shorts', 'Cream Linen'), ('lucia', 'Pressed Crease Chino Shorts', 'Lilac'),
    ('jason', 'Collared Bomber Jacket', 'Cedar Suede'), ('lucia', 'Slinger Cropped Mom Jeans', 'Medium Faded Indigo'),
    ('jason', 'Slinger Sweatshirt', 'Black'), ('lucia', 'Rib Knit Button Cardigan', 'Warm Taupe'),
    ('jason', 'THIS-THAT Zip Neck Sweater', 'Forest Green'), ('lucia', 'Onguard Fleece Sweatshirt', 'Muted Sage'),
    ('jason', 'Heat Pullover Hoodie', 'Light Gray Heather Melange'), ('lucia', 'Heat Zipped Hoodie', 'Navy'),
    ('jason', 'Onguard Zipped Hoodie', 'Sage Gray'), ('lucia', 'Baddie Zipped Hoodie', 'Midnight Blue'),
    ('jason', 'Wide Collar Trucker Jacket', 'Medium Sand Wash'), ('lucia', 'Heat Zipped Track Jacket', 'Dark Gray'),
    ('jason', 'Single Breasted Blazer', 'Dark Taupe'), ('lucia', 'Distressed High Waisted Jeans', 'Medium Sand Wash'),
    ('jason', 'Double Pocket Zip Jacket', 'Black'), ('lucia', 'Studded Wide Leg Jeans', 'Light Faded Indigo'),
    ('jason', 'Long Sleeve Trucker Jacket', 'Faded Indigo'), ('lucia', 'Pre-Loved Denim Shorts', 'Medium Faded Indigo'),
    ('jason', 'Classic Low Tops', 'White & Almond'), ('lucia', 'Classic Tennis Shoes', 'Black Mono'),
    ('jason', 'Basic Jersey T-Shirt', 'Gray Moss'), ('lucia', 'Ringer T-Shirt', 'Navy'),
    ('jason', 'Basic Jersey T-Shirt', 'Light Gray Heather Melange'), ('lucia', 'Old Loose Fit T-Shirt', 'Ivory'),
    ('jason', 'Long Sleeve T-Shirt', 'Black'), ('lucia', 'Slim Crew Neck T-Shirt', 'Black & White Striped'),
    ('jason', 'Short Sleeve Shirt', 'Blue'), ('lucia', 'Worn Cinched Crop Top', 'White & Black Striped'),
    ('jason', 'Rib Knit Buttoned Shirt', 'Warm Taupe'), ('lucia', 'Drawstring Crop Top', 'White Ditsy Print'),
    ('jason', 'Slim Fit Long Sleeve Shirt', 'Icy Blue'), ('lucia', 'Worn Casual Shirt', 'White'),
    ('jason', 'Heat Basic T-Shirt', 'White Heather Melange'), ('lucia', 'Striped Cropped Tank', 'Faded Black & White'),
    ('jason', 'Fitted Tank', 'White'), ('lucia', 'One Shoulder Crop Top', 'White'),
    ('jason', 'Cuban Shirt', 'Black Satin'), ('lucia', 'Crew Neck Tank', 'Ecru'),
    ('lucia', 'Pleated Mini Skirt', 'Gray Olive Plaid'), ('lucia', 'Wedge Buckle Strap Sandals', 'White Leather'),
    ('lucia', 'Butterfly Shades', 'Black'), ('lucia', 'Lounge Shorts', 'Light Gray Heather Melange'),
]

slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', 'and')).strip('-')
has = lambda p: os.path.exists(f'{FAC}/{p}')


def main(dry):
    cat = json.load(open(f'{ROOT}/assets/items/catalog.json'))
    rows = list(csv.DictReader(open(f'{FAC}/jobs.csv', newline='')))
    later_path = f'{FAC}/jobs_later.csv'
    parked = list(csv.DictReader(open(later_path, newline=''))) if os.path.exists(later_path) else []
    fields = list(rows[0].keys())
    picks = []
    for who, item, colour in PICKS:
        m = [r for r in cat if who in r['characters'] and r['item'] == item and r['colourway'] == colour]
        if len(m) != 1: sys.exit(f'not exactly one catalogue match: {who} {item} ({colour})')
        picks.append((who, m[0]))
    key = lambda r: (r['character'], r['item_id'])
    done = [r for r in rows if has(r['layer'])]
    cut_only = [r for r in rows if not has(r['layer']) and has(r['worn'])]
    started = {key(r) for r in done + cut_only}
    pool = {key(r): r for r in parked + rows if not has(r['layer']) and not has(r['worn'])}   # unstarted jobs
    nxt = max(int(r['job']) for r in rows + parked) + 1
    queue, new = [], []
    for who, r in picks:
        k = (who, r['id'])
        if k in started or any(key(q) == k for q in queue): continue
        if k in pool: queue.append(pool.pop(k)); print(f"{queue[-1]['job']} {who:<5} {r['name']}  (kept)"); continue
        job = str(nxt); nxt += 1; s = slug(r['item'])
        n = {'job': job, 'character': who, 'category': r['category'], 'type': r['type'], 'name': r['name'], 'item_id': r['id'],
             'figure': f'figures/{who}.png', 'item': f"items/{job}_{who}_{slug(r['category'])}_{s}.png", 'worn': f'work/{job}/1_worn.png',
             'layer': f"out/{who}/{r['id']}.png", 'preview': f'previews/{job}_{who}_{s}.jpg'}
        queue.append(n); new.append((n, r))
        print(f"{job} {who:<5} {r['name']}")
    later = list(pool.values())
    print(f"{len(done)} done, {len(cut_only)} need only the cut-out, {len(queue)} queued ({len(new)} new, "
          f"{sum(q['character'] == 'jason' for q in queue)} Jason), {len(later)} in jobs_later.csv")
    if dry: return
    for n, r in new:
        im = Image.open(f"{ROOT}/assets/items/{r['file']}").convert('RGBA')
        bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
        bg.convert('RGB').resize((512, 512)).save(f"{FAC}/{n['item']}")
    def write(path, rs):
        with open(path, 'w', newline='') as f:
            w = csv.DictWriter(f, fieldnames=fields, lineterminator='\r\n'); w.writeheader(); w.writerows(rs)
    write(f'{FAC}/jobs.csv', done + cut_only + queue)
    write(later_path, later)
    print('written')


if __name__ == '__main__':
    main('--dry' in sys.argv)
