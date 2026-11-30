"""Give every catalogue item a builder slot, a browse group and a kind, from its category, type and name.

    python3 scripts/classify_items.py            writes web/slots.json and prints a report

The catalogue's own types are not reliable on their own ("Tops/Top" holds biker jackets, "Jewelry" mixes rings,
earrings, bracelets and chains, "Masks" holds bandanas and neck gaiters, "Bodysuits" holds rompers and a swimsuit),
so the item name decides wherever it is clearer than the type.

Slots are where an item is worn; one item per slot. Upper body, inside out: top (T-shirts, tanks, crop tops, polos),
shirt (button shirts), layer (hoodies, sweatshirts, cardigans, jerseys), outer (jackets). The builder draws a shirt under
the layer, or over it when the shirt is worn open (read from its picture). `excl` lists the other slots an item takes
over (a dress takes the top, shirt, layer and bottom slots, though the builder lets an open shirt or cardigan stay over
it; bib overalls the shirt, layer and bottom slots, a top still shows under them; a full outfit everything but jacket and
accessories; open footwear the socks, as in the game).
"""
import collections, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAT = json.load(open(f'{ROOT}/assets/items/catalog.json'))

# slot -> browse group shown in the builder
GROUP = {'head': 'Hats', 'eyes': 'Glasses', 'mask': 'Masks', 'ears': 'Jewellery', 'neck': 'Jewellery', 'wrist': 'Jewellery',
         'outer': 'Jackets', 'layer': 'Shirts & hoodies', 'shirt': 'Shirts & hoodies', 'top': 'Tops', 'onepiece': 'Dresses & one-pieces',
         'outfit': 'Outfits', 'bottom': 'Bottoms', 'socks': 'Shoes', 'feet': 'Shoes'}


def has(name, *words):
    return any(re.search(r'\b' + w + r'\b', name) for w in words)


def classify(r):
    c, t, n = r['category'], r['type'], r['item'].lower()

    if c == 'Other':
        if t == 'Body Armor': return 'outer', 'Vests', []
        return 'outfit', 'Outfits', ['top', 'shirt', 'layer', 'onepiece', 'bottom']

    if c == 'Footwear':
        if has(n, 'socks?'): return 'socks', 'Socks', []
        if has(n, 'boots?', 'ugglies'): return 'feet', 'Boots', []
        if has(n, 'heels?', 'stilettos?', 'court shoes', 'courts?', 'pumps?') or 'heel' in n: return 'feet', 'Heels', []
        if has(n, 'espadrilles?'): return 'feet', 'Sandals & slides', []
        if has(n, 'sandals?', 'slides?', 'flip flops?', 'thongs?', 'mules?'): return 'feet', 'Sandals & slides', ['socks']   # open: no socks
        if has(n, 'brogues?', 'loafers?', 'oxfords?', 'monk strap shoes', 'ballet flats?', 'flats?', 'derbys?'): return 'feet', 'Smart & flats', []
        return 'feet', 'Sneakers', []

    if c == 'Accessories':
        if t in ('Eyewear', 'Vintage Eyewear'): return 'eyes', ('Sunglasses' if has(n, 'shades', 'sunglasses', 'aviators?') else 'Glasses'), []
        if t in ('Masks', 'Sports Masks', 'Neckwear', 'Bandanas'):
            if has(n, 'bandana'): return 'mask', 'Bandanas', []
            if has(n, 'ski mask', 'balaclava'): return 'mask', 'Ski masks', []
            if has(n, 'gaiter', 'face wrap'): return 'mask', 'Gaiters & wraps', []
            return 'mask', 'Masks', []
        if t == 'Headphones': return 'ears', 'Headphones', []
        if t == 'Watches' or has(n, 'watch'): return 'wrist', 'Watches', []
        if t in ('Jewelry', 'Vintage Jewelry', 'Bracelets', 'Necklaces'):
            if has(n, 'earrings?', 'hoops?', 'studs?'): return 'ears', 'Earrings', []
            if has(n, 'rings?') and not has(n, 'earrings?'): return 'wrist', 'Rings', []
            if has(n, 'bracelets?', 'bangles?', 'cuff', 'wristband', 'bangle set'): return 'wrist', 'Bracelets', []
            if has(n, 'body chains?'): return 'neck', 'Body chains', []
            return 'neck', 'Necklaces', []
        # everything else in accessories is worn on the head
        if has(n, 'beanie'): return 'head', 'Beanies', []
        if has(n, 'headscarf', 'headband', 'scarf'): return 'head', 'Headscarves & bands', []
        if has(n, 'cap', 'visor'): return 'head', 'Caps', []
        return 'head', 'Hats', []

    if c == 'One Pieces':
        if has(n, 'bodysuit', 'bodysuits'): return 'top', 'Bodysuits', []
        if has(n, 'overalls', 'dungarees'): return 'onepiece', 'Overalls', ['shirt', 'layer', 'bottom']
        if has(n, 'swimsuit'): return 'onepiece', 'Swimwear', ['top', 'shirt', 'layer', 'bottom']
        if has(n, 'dress', 'gown'): return 'onepiece', 'Dresses', ['top', 'shirt', 'layer', 'bottom']
        return 'onepiece', 'Jumpsuits', ['top', 'shirt', 'layer', 'bottom']          # jumpsuits, rompers, unitards, coveralls

    if c == 'Bottoms':
        if has(n, 'bikini', 'thong'): return 'bottom', 'Swimwear', []
        if has(n, 'skirt', 'sarong'): return 'bottom', 'Skirts', []
        if 'Shorts' in t and not has(n, 'leggings'): return 'bottom', 'Shorts', []
        if has(n, 'shorts', 'cutoffs?', 'hot pants', 'trunks'): return 'bottom', 'Shorts', []
        if has(n, 'leggings', 'tights', 'unitard'): return 'bottom', 'Leggings', []
        if has(n, 'jeans', 'denim'): return 'bottom', 'Jeans', []
        if has(n, 'joggers?', 'sweatpants', 'track pants', 'trackpants'): return 'bottom', 'Joggers', []
        return 'bottom', 'Trousers', []

    # Tops
    if has(n, 'jacket', 'coat', 'blazer', 'gilet', 'harrington', 'bomber', 'parka', 'windbreaker', 'anorak', 'puffer') \
            or t in ('Jackets', 'Jacket', 'Leather Jacket', 'Vintage Leather Jackets', 'Denim Jackets', 'Cropped Denim Jackets',
                     'Retro Denim Jackets', 'Vintage Denim Jackets', 'Baseball Jackets', 'Track Jackets', 'Bomber Jackets',
                     'Elite Bomber Jackets', 'Elite Ripstop Track Jackets', 'Basic Jackets', 'Blazers', 'Gilets', 'Shirt Jackets'):
        if has(n, 'blazer', 'suit jacket'): return 'outer', 'Blazers', []
        if has(n, 'gilet', 'vest'): return 'outer', 'Vests', []
        if t == 'Baseball Jackets' or has(n, 'varsity'): return 'outer', 'Varsity', []
        if has(n, 'denim', 'trucker'): return 'outer', 'Denim', []
        if has(n, 'leather', 'biker', 'racer'): return 'outer', 'Leather', []
        if has(n, 'track', 'windbreaker') or 'Track Jackets' in t: return 'outer', 'Track & wind', []
        if has(n, 'bomber', 'harrington'): return 'outer', 'Bombers', []
        return 'outer', 'Jackets', []
    if has(n, 'hoodie') or 'Hoodies' in t: return 'layer', 'Hoodies', []
    if has(n, 'sweatshirt', 'sweater', 'jumper', 'pullover') or 'Sweatshirts' in t: return 'layer', 'Sweatshirts & knits', []
    if has(n, 'cardigan', 'shrug') or t == 'Cardigans': return 'layer', 'Sweatshirts & knits', []
    if has(n, 'jersey') or 'Jerseys' in t: return 'layer', 'Jerseys', []
    if has(n, 'polo') or t == 'Polo Shirts': return 'top', 'Polos', []
    if (has(n, 'shirt') and not has(n, 't-shirt', 'tee')) or t in ('Casual Shirts', 'Dress Shirts', 'Shirts', 'Shirt', 'Plaid Shirts', 'Vintage Plaid Shirts',
            'Denim Shirts', 'Linen Shirts', 'Cuban Shirts', 'Hawaiian Shirts', 'Patterned Short Sleeve Shirts', 'Tactical Shirts', 'Origins Track Shirts', 'Elite Track Shirts'):
        if t in ('Basketball Jerseys', 'Football Jerseys'): return 'layer', 'Jerseys', []
        return 'shirt', 'Shirts', []
    if has(n, 'bikini'): return 'top', 'Swimwear', []
    if has(n, 'bra', 'bralette') or 'Bras' in t or t == 'Bralettes' or 'Sports Bras' in t: return 'top', 'Bras & bralettes', []
    if has(n, 'crop', 'cropped', 'bandeau', 'bustier', 'corset', 'tube', 'halterneck', 'halter') or t in ('Crop Tops', 'Retro Crop Tops', 'Corsets', 'Bustiers', 'Strapless Tops', 'Halter Neck Tops', 'Off-Shoulder Tops', 'Future Vintage Crop Tops', 'Basic Crop Tops', 'Elite Crop Tops', 'Origins Crop Tops', 'Tops'):
        return 'top', 'Crop tops', []
    if has(n, 'tank', 'vest', 'cami', 'camisole', 'sleeveless') or 'Tank' in t or 'Sleeveless' in t or t == 'Camisoles': return 'top', 'Tanks', []
    if has(n, 'long sleeve', 'henley', 'blouse') or t in ('Long Sleeve Tops', 'Long Sleeve Top', 'Blouses', 'Henley T-Shirts', 'Base Layers'): return 'top', 'Long sleeves', []
    return 'top', 'T-shirts', []


def main():
    out, report = {}, collections.defaultdict(collections.Counter)
    for r in CAT:
        slot, kind, excl = classify(r)
        out[r['id']] = {'slot': slot, 'group': GROUP[slot], 'kind': kind, **({'excl': excl} if excl else {})}
        for who in r['characters']: report[who][(GROUP[slot], slot, kind)] += 1
    path = f'{ROOT}/web/slots.json'
    json.dump(out, open(path, 'w'), separators=(',', ':'))
    print(f'{len(out)} items -> {os.path.relpath(path, ROOT)}')
    for who in sorted(report):
        print(f'\n{who}: {sum(report[who].values())} items')
        groups = collections.defaultdict(list)
        for (g, s, k), n in report[who].items(): groups[(g, s)].append(f'{k} {n}')
        for (g, s), ks in sorted(groups.items(), key=lambda x: list(GROUP.values()).index(x[0][0])):
            print(f'  {g:<22} [{s}] ' + ', '.join(sorted(ks, key=lambda x: -int(x.rsplit(" ", 1)[1]))))


if __name__ == '__main__':
    main()
