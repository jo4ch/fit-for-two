# How the game stacks clothing, and what that means for the builder

Research round, 2026-11-30. Owner: "stacking tshirts shirts and jackets is not possible, and there are a lot of edge cases here I kind of wish we could handle".

## What the game does

Sources: four post-launch guides (all written after the 19 November 2026 release) and the game's own full outfits in the owner's gtafits data (`assets/source/gtafits-clothing-data.json`, the `materials` of 50 outfit items).

- **Tops are one wardrobe tab** with Hoodies, Sweatshirts, Long Sleeve Tops, Shirts, T-Shirts and Tank Tops. No guide names separate undershirt, top and jacket slots. ([Outputlag](https://outputlag.com/guides/gta-6-clothes-masks-haircuts/), [GTA 6 Gang wiki](https://gta6gang.com/wiki/clothing.html))
- **Layering is a toggle on the item, not a free stack.** An open shirt or hoodie has "Show T-Shirt" or "Show Tank Top" to put an undershirt under it; a T-shirt or tank has "Show Shirt" or "Hide Shirt" to put a shirt over it. (Outputlag, GTA 6 Gang)
- **Wear Styles** change how one item is worn: a zipped hoodie has four (zipped or open, hood up or down), flannel shirts three, Hawaiian shirts two (open or buttoned), and shirts from tucked preset outfits get tucked styles. An undershirt only shows when the piece over it is open. ([Vice](https://www.vice.com/en/article/how-to-put-hood-up-in-gta-6/), Outputlag)
- **The game's own outfits never stack three upper layers.** Of the 50 outfits whose pieces are listed: 20 have just a top, 10 just a shirt or hoodie, 5 a one-piece, and 15 two layers:
  - T-shirt, tank, crop top or sports bra under an open shirt or jersey (9: for example a Hawaiian shirt over a T-shirt, a plaid shirt over a T-shirt);
  - T-shirt, tank or bra top under a jacket (4: a baseball jacket, a windbreaker, a cropped denim jacket, a trucker jacket);
  - a dress shirt under a suit jacket (1);
  - a corset under a lace shrug (1);
  - a romper under a zipped hoodie (1).
- **Conflicts the game enforces:** socks are greyed out with flip flops (Outputlag); headwear can stop a hood staying up (Vice); body armour is equipment, not clothing (GTA 6 Gang).

## What the builder does now

Three upper slots from `scripts/classify_items.py`: **top** (T-shirts, tanks, crop tops, bras, long sleeve tops, polos), **layer** (shirts, hoodies, sweatshirts, cardigans, jerseys) and **outer** (jackets, blazers, vests), one item each, drawn in that order. A one-piece takes the top, layer and bottom slots.

- A T-shirt, a shirt and a jacket already stack, and look right with the covering rules on: `pipeline/compare/stack_check.jpg` (T-shirt, closed shirt and racer jacket; T-shirt, Hawaiian shirt and jacket; hoodie and jacket; Lucia's tank, long linen shirt and cropped denim jacket; T-shirt and open shirt).
- What cannot be done is two pieces from the same group: a shirt under a sweater or hoodie, an open flannel over a hoodie, a T-shirt under a polo, a cardigan over a dress.
- It allows things the game does not: socks with flip flops or sandals, and three upper layers.

Whether each finished layer is worn open or closed can be read from the layer itself (a see-through gap at the body's centre line through the chest): all 20 T-shirts, 7 hoodies, 3 jerseys, 2 polos and 6 long sleeve tops read as closed; 6 of 14 shirts, 1 of 6 knits (the cardigan) and 17 of 20 jackets read as open.

## Proposal (built 2026-11-30, D48)

1. **Split "Shirts & hoodies" in two:** shirts in one slot, hoodies, sweatshirts, cardigans and jerseys in another. A closed shirt goes under the knit (collar and hem showing, as under a sweater); an open shirt goes over it (a flannel over a hoodie). The order comes from the open or closed reading above, so no item needs tagging by hand.
2. **Open pieces over one-pieces:** cardigans, shrugs, open shirts and open hoodies can go over a dress or romper, as in the game's own romper-and-hoodie outfit; closed ones still cannot.
3. **Socks come off with open footwear** (flip flops, sandals, slides), as the game greys them out.
4. **Keep three upper layers allowed.** The game stops at two, but a T-shirt, an open shirt and a jacket look right in the builder and are a common real outfit.

Not proposed: Wear Styles (each layer is one picture in one style, as its catalogue render shows it) and hoods up.
