# Fit for Two: requirements & analysis spec

**Living document.** Any agent picking this project up should read this file first and keep it current: when a decision is made, move it from §11 (open questions) to §10 (decision log) and update the affected sections. Last updated: 2026-11-30. **Current method: §33-§34. Current state and next steps: `docs/handoff.md`.** Sections before §33 are research and rejected approaches, kept as evidence.

Status legend used throughout: **[verified]** = observed directly during analysis · **[research]** = from third-party sources, see §12 · **[hypothesis]** = believed but untested · **[decision]** = agreed with the owner.

---

> **Folder names after the repo clean-up (2026-11-29):** `codex_figure_test/` is now `pipeline/`, `prototype/poc/` is now `web/`, and `tools/` at the root is now `scripts/`; `HANDOFF.md` and `SPEC.md` are now `docs/handoff.md` and `docs/spec.md`. Pictures this log points to (`compare/`, `previews/`, `_archive/`) are kept locally and are not in the repository.

> **Paths after the clean-up (2026-11-29, D32):** anything this document mentions under `codex_run/`, `prototype/` (other than `prototype/poc/`), `tools/` (other than `classify_items.py`, `build_shops.py`, `organise_items.py`) or loose picture files in the project root now lives at the same path under `_archive/` (for example `codex_run/_run1/` → `_archive/codex_run/_run1/`). `gtafits-clothing-data.json` and the zips are in `assets/source/`; `prototype/figures/` is `assets/figures/full-size/`.

## 1. Vision

A web app for designing outfits for **Jason and Lucia** (the two protagonists of Grand Theft Auto VI) where the outfit is shown **on the character**, as one cohesive, realistic image that updates as items are picked: clothing, footwear, jewellery and accessories, hair, makeup, tattoos, piercings.

Two existing fan sites each do half of this:

| | Lucia's Wardrobe (site 1) | GTA 6 Fits (site 2) |
|---|---|---|
| Shows the outfit on the character | **Yes: this is the look we want** | No |
| Item coverage | ~400 of ~1,200 listed items have images; Lucia only | **5,390 items, both characters** |
| Where to get the item (store, price, map) | Store name + price as text | **Yes: stores, prices, map pins** |
| Jason | No | Yes |

The product is the combination: site 1's on-character visual, at site 2's completeness, for both characters, with a less fiddly UI.

### What the owner said matters (in their words, condensed)

- The on-character visual of site 1 is "EXACTLY what I'm looking for, maybe it can be made even better". The key property: **a cohesive visual of the outfit you are building, in real time.**
- Site 1's gaps: lots of items simply missing; no Jason (a must in the end product); UI and the "dragging" are janky and unnecessary.
- Site 2 "fills the gap perfectly": every item, images, map locations, but you cannot put items together.
- **Prototype 1 priority: a good display of items on a character: makeup, jewellery, tattoos, clothing.** Functionality and fundamentals over UI polish. "I absolutely do not care about a polished UI at this stage."
- The two sites are not the only allowed sources. "The end product is what matters, not how we get there."

### Non-goals for prototype 1

Polished UI, accounts, social features, outfit sharing/voting, the store map, mobile layout, music/ambience, shopping-bag/receipt gimmicks.

---

## 2. Reference analysis: Lucia's Wardrobe (https://luciaswardrobe.netlify.app/)

A single static HTML page (~110 KB, vanilla JS, no framework, hosted on Netlify) plus `data/catalog.js`. Credited to "@edenmili". All of the following is **[verified]** by reading the page source and assets.

### 2.1 How the try-on rendering works

It is a **2D paper doll made of stacked full-frame transparent images**:

- One base image of Lucia, `assets/lucia.webp`, 768×1152 px (the container uses aspect ratio 1024:1536). She stands in a relaxed three-quarter pose, **on tiptoe** (so high heels can be layered on), wearing a black bandeau and black mini skirt, with a buzz cut.
- **Every wearable is its own 768×1152 transparent image in the same frame**, already drawn in position, perspective, lighting and drape for that exact body and pose. Putting an item on is just adding an `<img>` absolutely positioned over the base. There is no warping, no 3D, no runtime AI.
- Layer order is a fixed z-index per slot, back to front:
  `tattoo 1, makeup 1, hair 2, footwear 3, bottom 4, onepiece 5, top 6, outerwear 7, accessory 8`.
- **Base-clothing cover-ups:** when a top/one-piece is worn, `assets/base_alt_top.webp` (a skin-coloured chest patch) is drawn over the base bandeau; when a bottom/one-piece is worn, `assets/base_alt_bottom.webp` covers the base skirt. This stops the base underwear peeking out from under smaller garments.
- **Footwear layers include the feet/ankles** painted in (heels change the foot shape), drawn over the bare feet.
- **Makeup is a whole-face replacement layer** (a cut-out of the face with the makeup look applied), not a blend overlay.
- **Hair is a layer over the buzz-cut base.** Hair colour is done at runtime on a canvas: it measures the hair layer's luminance range and remaps it through a 3-stop shadow/mid/highlight colour ramp, with special cases for ombré (second ramp blended down the vertical extent) and highlights (lifting strands brighter than their blurred surroundings), and heuristics to leave earrings/skin pixels alone. 13 hair colours are hard-coded.
- **Tattoos:** exactly one, her default thigh tattoos, as a single overlay.
- The image dimensions (1024×1536 working size) and the look of the layers strongly suggest the layers were produced with an **AI image-editing model** (character + item reference → character wearing item → cut out), one item at a time. **[hypothesis]**, the creator's method is not documented on the site. Asset file names are hashed in the published build; an embedded base64 manifest maps them to names like `0010_aaa_cat_t-shirt_red.webp`.

### 2.2 Slot rules

- One item per slot: `hair, haircolor, makeup, top, outerwear, onepiece, bottom, footwear, accessory, tattoo`.
- One-piece removes top and bottom; top or bottom removes the one-piece.
- She always has a hairstyle (cannot be bald).
- **There is only one `accessory` slot**, a hat, sunglasses, earrings, necklace, mask and watch are all mutually exclusive. This is a real limitation for jewellery.

### 2.3 Catalogue and coverage

- `catalog.js` header: "Generated from game8.co (Lucia clothes) and meowdb.com (barbers)". 1,196 entries, 493 distinct item names (the rest are colourways). Fields: `id, cat, slot, name, design, price, shops[], note, outfit, offers[]`.
- **Only 399 image files exist.** Coverage by category (items with an image / items listed):

| Category | With image | Listed |
|---|---|---|
| Tops | 48 | 311 |
| Outerwear | 10 | 79 |
| Bottoms | 14 | 210 |
| Skirts | 31 | 43 |
| One pieces | 52 | 91 |
| Swimwear | 8 | 41 |
| Footwear | 98 | 128 |
| Accessories | 35 | 182 |
| Makeup | 30 | 36 |
| Hair | 74 | 76 |

- Images are matched to catalogue rows by file name with fuzzy fallbacks; items without an image are listed under "No image yet" and can be "worn" with no visual effect.

### 2.4 Interaction (the part the owner finds janky)

- Category list → sliding sub-panel with search → click a row to wear/remove.
- Hovering the character highlights the layer under the cursor (per-layer alpha hit-testing); **dragging moves that layer** and the offset is saved per item in `localStorage`; arrow keys nudge. This exists because the pre-drawn layers do not always line up, so the user is asked to fix alignment by hand. Clicking a worn layer removes it.
- Extras we do not need: neon logo, synth radio and Spotify previews, favourites, a "bag" with receipt and price total, polaroid snapshot export.

### 2.5 What is good and what to beat

Good, and to be kept:
- The composite genuinely reads as one picture: consistent lighting, garments drape on her actual body, heels work, jacket-over-tee-over-jeans stacks correctly.
- Swapping is instant and deterministic. No server.

Weaknesses to fix:
1. **Coverage**: two thirds of items have no image; each layer is evidently hand-produced.
2. **Lucia only.**
3. **Single accessory slot**; no stacking of jewellery, eyewear, headwear.
4. **No real tattoo system**: no piercings, no grillz.
5. **No layer interaction**: no shadows between layers, no tuck/untuck, hats do not affect hair, long hair is always behind clothing, bulky tops are not constrained by a jacket over them. Visible seams/fringes on some layers.
6. **Alignment is pushed onto the user** (drag/nudge).
7. Small features (makeup, earrings) are tiny at full-body scale; there is no close-up view.
8. Base earrings are baked into the base image.

---

## 3. Reference analysis: GTA 6 Fits (https://gtafits.com)

A React single-page app ("Created by squishguin", an Akrew site) backed by a JSON API. **[verified]** by browsing the site.

### 3.1 Access restrictions: important

- `robots.txt` **disallows AI agents by name** (including `ClaudeBot`, `Claude-User`, `anthropic-ai`, `GPTBot`, `ChatGPT-User`, `Google-Extended`, `PerplexityBot`, …) for the whole site.
- The image CDN (`cdn.gtafits.com`) sits behind Cloudflare bot protection: a plain non-browser request returns HTTP 403 "Attention Required".
- **Consequence:** the site operator has opted out of automated/AI access to their servers. The structural notes below were gathered in one user-directed browsing session to understand the site; automated access by agents stops there. Agents on this project do **not** bulk-collect from gtafits.com or its CDN and do not work around the bot protection.
- **Owner's position (2026-11-28):** the item data and renders are Rockstar's, not gtafits', so the owner considers them fair to use. That is a fair point about *ownership*; the agent constraint above is about *access* (the operator's stated wishes for their own servers), and it stands regardless. Routes that respect both: the owner collects what is needed by hand as an ordinary visitor, or asks the operator (Discord/X links in the site footer) for an export or a collaboration. See D5 and §8.

### 3.2 What it contains

- **5,390 items, 257 sources** (229 stores + 28 magazines), every item tagged by character, category, type and source.
- Characters: Lucia 3,062 items, Jason 2,920; about 590 are wearable by both.
- Items by category:

| Category | Items | Notes |
|---|---|---|
| Tops | 1,654 | Lucia-only 723, Jason-only 746, shared 185 |
| Bottoms | 775 | Lucia-only 405, Jason-only 353, shared 17 |
| Footwear | 783 | Lucia-only 345, Jason-only 360, shared 78 |
| Accessories | 808 | eyewear 262, hats/caps/headwear ~280, watches 59, jewellery ~85, masks 51, bracelets 19, necklaces 9, headphones 12, bandanas 7, … |
| One pieces | 145 | Lucia (one shared) |
| Hair | 343 | hairstyles 154, "creative styles" 66, hair colours 74, facial hair styles 43, facial hair colours 6 |
| Makeup | 63 | Lucia only |
| Tattoos | 726 | Jason-only 345, Lucia-only 334, shared 47. Zones: right arm 183, back 117, left arm 110, torso 88, right leg 63, head & neck 62, left leg 54, back-left leg 23, back-right leg 18, front legs 7 |
| Piercings | 37 | nose 8, upper ear 11, earrings 11, eyebrow 4, lip 3 |
| Grillz | 5 | shared |
| Other | 51 | full outfits 46, body armour 4, parachute 1 |

- Source tags also mark `Wardrobe Only` (221), `Outfit Pieces` (117), `Collectibles` (47), `Magazines` (28).
- Each item: `id, slug, name, img, internal_id (8 hex chars), sources[], tags[]`; the detail endpoint adds `prices[]`, `obtain` (how it is unlocked) and full store records (`name, category, lat, lng, description`). Store slugs such as `mapgenie-leonida-…` suggest store positions come from MapGenie.
- A separate **Outfits** section is user-generated: players upload in-game screenshots and pin the items worn (each pin has x/y on the photo). There is no builder. These posts are effectively ground-truth photos of real items on the real characters.

### 3.3 The images, the crucial detail for us

Two image families **[verified]**:

1. **`renders-v1/{256,512}/{internal_id}.webp`: 4,226 wearables.** Transparent-background 3D renders of the garment alone on an invisible mannequin, three-quarter view, A-pose (arms away from the body, legs slightly apart). **Each item is framed individually** (a ski mask fills the frame just as a pair of jeans does), so the renders are *not* positionally aligned with one another. These appear to be the game's own shop/wardrobe thumbnails. Sizes 256 and 512 px only.
2. **`icons-v1/{internal_id}.webp`: 1,162 body items, 256 px:**
   - **Tattoos:** the flat tattoo artwork on transparency (not shown on a body).
   - **Hairstyles / facial hair:** the style on a grey, untextured mannequin head (bust).
   - **Hair colours:** a 4-stripe colour swatch.
   - **Makeup:** a 3-stripe colour swatch only: **no picture of the look on a face.**
   - **Piercings / grillz:** grey mannequin close-ups of nose, mouth, ear.

So site 2 gives *what every item looks like in isolation*; it does not give *what it looks like on Jason or Lucia in a natural pose*. That conversion is the whole problem (§5).

---

## 4. The game's own customisation model

From post-launch fan guides and a community decode of PS5 save data **[research]**. The game launched 2026-11-19, so every source is days old and several hedge; items marked *unverified* should be checked before they drive a design decision.

### 4.1 Wardrobe as the player sees it

- Tabs: **Outfits, Tops, Bottoms, Footwear, Accessories.**
- Tops: hoodies, sweatshirts, long-sleeve tops, shirts, T-shirts, tank tops. Bottoms: pants, shorts. Footwear: boots, sneakers, flip flops, socks. Accessories: headwear, eyewear, jewellery, watches.
- Lucia adds: dresses, mini dresses, skirts, bodysuits, corsets, crop tops, sports bras, bikinis, leggings, heels. Her jewellery splits into earrings, necklaces, wristwear, rings. Jason has jewellery, watches and a neckwear slot.
- Masks live in their own slot (worn from the item wheel, where hats and glasses can also be toggled). Neck gaiters are "neckwear".
- Each character has a separate wardrobe and saved outfits (10 saved-outfit slots in the save data; guides say 10 or 15, plus 5 in a car trunk).

### 4.2 Internal slots (from save data, the model our app should mirror)

| Game slot | Holds | Confidence |
|---|---|---|
| `upper_layer_02` | T-shirts, tanks, polos, corsets, bustiers | confirmed |
| `upper_layer_03` | shirts | confirmed |
| `upper_layer_05` | hoodies, sweatshirts | confirmed |
| `upper_layer_06` | jackets, blazers, cardigans | confirmed |
| `lower_layer_02` | pants, shorts, skirts: **and dresses, jumpsuits, rompers** | likely |
| `undergarments_upper` / `undergarments_lower` | bras, bikinis, base layers, underwear | likely |
| `footwear_01` / `footwear_02` | socks / shoes | confirmed |
| `headwear_02` / `headwear_03` | hats / masks | confirmed |
| `eyewear`, `necklace`, `piercing` (earrings) | | named |
| `wristwear_left`, `wristwear_right` | watches, bracelets | likely |
| `armor_torso`, `phone` | body armour, phone case |: |
| `hair_style`, `hair_color` | | likely |
| `facial_hair_style`, `facial_hair_color`, `chest_hair_style` | Jason | confirmed |

- So **up to four upper layers can be worn at once** (tee + shirt + hoodie + jacket), and hat + mask + eyewear can coexist. A dress occupies the *lower* slot, so it excludes pants but not necessarily a jacket. *Unverified:* explicit hat-vs-mask or glasses-vs-mask exclusions; whether a dress also blocks upper layers 02–05.
- Garment IDs look like `garment_s01_<type>_<fr1|mr1>_<model>_<variant>`: meshes are per character (`fr1` = Lucia, `mr1` = Jason) with colour variants. This supports generating one layer per *model* and deriving colourways from it (§5).
- Gaps in the numbering (upper 01/04, lower 01, headwear 01) are unnamed.

### 4.3 Wear styles

- Each item can have a small cycle of **"Wear Style 1/2/…"**: zipped hoodie has 4 (incl. open, hood up); flannel 3; Hawaiian shirt 2 (open/buttoned); dress shirt sleeves up/down/open (*unverified*).
- Under an open shirt or hoodie the UI offers "Show Tank Top / Show T-Shirt"; "Show/Hide Shirt".
- **No tuck toggle** (tucked looks exist only as extra styles on some preset-outfit shirts). "Toggle Belt" on jeans, cargo pants and cargo shorts.
- Not found post-launch: hat backwards, pants tucked into boots.

### 4.4 Body

- **Tattoos:** up to 10 zones: head & neck, torso, back, left arm, right arm, front legs, left leg, right leg, back-left leg, back-right leg. A design comes in outline / shaded / coloured tiers. Catalogues are per character; some "matching" designs exist for both. *Unverified:* how many tattoos stack per zone.
- **Piercings:** eyebrow, nose, upper ear, earrings, lip. **Grillz:** partial and full sets.
- **Makeup:** Lucia only; **named whole-face preset looks**, not separate eye/lip/blush components. Wears off over time in game. **Nails:** Lucia only, short/long, named designs.
- **Hair:** tiers Standard / Signature / Creative. Colour is a **named preset list**; ombré and patterns are baked into Creative styles (no free highlight system).
- **Body shape:** separate muscle and body-fat levels per character (Jason 8 named shapes, Lucia 6). *Unverified* whether clothes change with it. **Out of scope**: we render one body per character.

### 4.5 Counts

gtafits' 5,390 items is the only complete count found; other catalogues are far smaller (meowdb ~500 clothes, gta6explained 168). Treat 5,390 as the working number, uncorroborated.

---

## 5. The core problem and the approaches

**We have ~5,400 isolated item images and need on-character visuals for two characters.** Site 1 shows the target look and one way to get it (a hand-produced layer per item); its creator has said publicly "I just uploaded 400 items but there are over a thousand", it stalled on per-item effort, not on data. No existing tool renders outfits on Jason at all.

Everything else in the app (catalogue, slots, saving) is routine. **Prototype 1 is a rendering spike: prove which pipeline gives good on-character results at scale.**

### Approach A: pre-baked layer per item (site 1's method, industrialised)

Offline, for each item × character: give an image-editing model the base character plate + the item render → get the character wearing the item → extract just the garment as a transparent layer → automated QA + a human review grid. The app stacks layers exactly as site 1 does.

- For: instant, deterministic, static hosting, the look the owner already likes.
- Against: thousands of generations (cost + QA); the model may alter prints/logos/text; layers cannot react to each other; alignment drift between generations (why site 1 needs a drag tool).
- Layer extraction options: (1) models with native alpha output; (2) difference against the bare base plate, then refine: depends on the model changing nothing outside the garment; (3) generate onto white and onto black and solve for alpha; (4) text-prompted segmentation (SAM 3) or a layer-decomposition model (Qwen-Image-Layered).
- Scale trick: colourways share a mesh (§4.2): generate one, then recolour/re-texture the rest against it so geometry stays identical.

### Approach B: on-demand AI render of the whole outfit

Send the base character + the selected items to an image model and show the result.

- For: the most cohesive image (real tucking, shadows, hair over collars); no per-item preparation.
- Against: ~10–20 s per render, needs a backend and a paid call per render (~$0.03–0.17), non-deterministic, small items get lost.

### Approach C: direct compositing of the game renders on an A-pose mannequin

The item renders appear to be drawn on the same body, pose and camera, only cropped differently **[hypothesis: must be tested]**. If so each render can be placed onto a base body in that pose with a per-item scale + offset; no AI touches the garment pixels.

- For: pixel-exact items, full coverage, no generation cost, instant.
- Against: stiff A-pose look; needs a matching base body per character; scale/offset must be recovered per item; flat renders include inside surfaces (back of a collar, inside of a waistband) that draw over the neck/waist unless masked.

### Chosen direction **[decision D6, D7]**

**Instant layered preview + optional AI "final render".** Prototype 1 builds the same small outfit set with **both A and C** as the instant layer source so the owner can pick after seeing them side by side, and adds B as the final-render button fed by the assembled preview.

### AI model candidates **[research: verify names, prices and behaviour at spike time; this field moves monthly]**

| Model | Price / image (~1K) | Refs | Alpha out | Why consider |
|---|---|---|---|---|
| BFL FLUX.3 Image | ~$0.05 | 10 | not documented | Lowest reported out-of-region drift → cleanest difference matte for approach A |
| OpenAI gpt-image-2.5 / 2.6 | ~$0.04 medium, ~$0.17 high; batch half | 16 | **yes** (`background: transparent`) | Native transparent layers; batch pricing |
| Google Nano Banana 2.1 | ~$0.034; batch ~$0.017 | 14 | no | Cheapest; many references → best fit for the on-demand final render (B) |
| Qwen-Image-2.1 (open weights) | ~$0.005 self-hosted | ~10 | native RGBA (untested) | Cheapest at scale, but non-commercial research licence |
| Dedicated try-on (FASHN, Vertex VTO, Kling, Leffa) | $0.06–0.15 | 1 garment | no | **Poor fit:** one garment per call, weak on jewellery/hair/tattoos, trained on real photos |

Order-of-magnitude cost for approach A over the whole catalogue: ~5,000 layers × $0.02–0.05 ≈ **$100–250 before retries**, less with the colourway trick. Prototype 1 (≈30 items, a few models, retries) fits comfortably in the $20–50 budget (D3).

### Body items need their own handling whichever approach wins

- **Tattoos (726):** wrap flat artwork onto the body zone, multiply-blend into skin, clip to a skin mask, draw under clothing. Back and back-of-leg zones need the back view.
- **Hair:** one layer per style per character, ideally split into hair-back (behind body) and hair-front (over shoulders/clothes); colour by runtime recolouring driven by the game's swatches, as site 1 does.
- **Facial hair, chest hair (Jason):** layers on face/chest, recoloured the same way.
- **Makeup (Lucia):** whole-face preset looks. The database only has colour swatches, so looks are generated from name + palette (or matched to published screenshots) and applied as a face layer.
- **Piercings, grillz, earrings, necklaces, nails:** need the portrait view to be visible; low priority at full-body scale.

### Layer stack (starting point, back → front)

`hair-back · body · tattoos (multiply, skin-masked) · skin cover-ups for base underwear · undergarments · socks · shoes ⇄ bottoms (order by hem flag) · upper_02 · upper_03 · upper_05 · outerwear-back · outerwear-front (upper_06) · necklace · face/makeup · piercings · eyewear · mask · hair-front · headwear · wristwear`

Each layer may declare `hides` (regions of the base or of lower layers to mask): borrowed from zone systems in established dress-up engines (Neopets zones, LPC generator z-positions, KiSS cels).

---

## 6. Functional requirements

### Prototype 1 (must)

- P1-1 Both characters, **Lucia and Jason**, each with a small item set (~15 each) covering every slot **[D8]**.
- P1-2 Full-body **front view**; the outfit shown as one cohesive image; every click updates **instantly** **[D4, D6]**.
- P1-3 Wear/remove by clicking. **No dragging, no manual alignment.**
- P1-4 Slots as separate, stackable positions: upper layers (tee / shirt / hoodie / jacket), bottom or dress, socks, shoes, headwear, mask, eyewear, earrings, necklace, wrist L/R; hair style + colour; facial hair (Jason); makeup (Lucia); tattoos by zone (several at once); piercings.
- P1-5 Exclusivity rules mirroring §4.2.
- P1-6 A switch between layer sources **A** and **C** for the same outfit, so they can be compared **[D7]**.
- P1-7 A **"final render"** button that produces one AI-blended image of the current outfit **[D6]**.
- P1-8 Bare-bones UI: slot list, item thumbnails, character view. No styling effort.
- P1-9 The spike records, per approach: cost per accepted layer, seconds per item, failure/retry rate.

### Later (should)

- Full catalogue for both characters; search and filters (store, type, style).
- Where to get each worn item: store, price, map; outfit total.
- Save/load outfits; share link; image export.
- **Portrait view, back view, both characters together** **[D4]**; wear-style toggles (§4.3).

### Non-requirements

Body-shape variation, nails at full-body scale, phone cases, accounts/social features, music.

---

## 7. Data model (draft)

```
Character   { id: 'lucia'|'jason', views: View[] }
View        { id: 'front'|'portrait'|'back', basePlate, width, height, skinMask }
Item        { id, name, colourway, modelKey (shared by colourways), characters[],
              category, type, slot, thumbnail, sources[], prices[], obtain, tags[] }
Source      { id, name, kind: 'store'|'magazine'|…, category, lat, lng, description }
ItemLayer   { itemId, characterId, viewId, pipeline: 'A'|'C', image, z,
              hides[], wearStyle, qaStatus, cost }
Tattoo      { …Item, zone, tier: 'outline'|'shaded'|'coloured', placement per view }
HairColour  { id, name, stops[] }
Outfit      { characterId, slots: { [slot]: itemId | itemId[] }, hairColourId, wearStyles{} }
```

Slots are the game's slots from §4.2 plus body slots from §4.4.

---

## 8. Data and asset sourcing

**Finding:** nearly every GTA 6 item site opts out of AI-agent access: gtafits, meowdb, game8, viced.gg, MapGenie and Dexerto all block AI crawlers in `robots.txt` and/or by bot protection; meowdb asks to be emailed before any crawling. Agents on this project do not crawl them. Data therefore enters the project through the owner (by hand, or by permission/export from a site operator) or from openly licensed sources.

| Need | Source | Status |
|---|---|---|
| Slot model, item IDs | `NotHGM/gta6-hash-database` on GitHub (MIT; IDs and slots only, no images) | Available |
| Item list, names, categories, stores, prices | gtafits (complete); meowdb (~500, allows data reuse with a credit link) | Via owner: see D5 |
| Item renders | gtafits renders (appear to be game shop thumbnails; origin unverified) | Via owner: ~30 needed for prototype 1 |
| Base character plates (per character, per view) | **Generated** from published official artwork/screenshots as identity reference **[D1]**. Site 1's plate is its creator's work, not reused. | To do in prototype 1 |
| Makeup looks, QA ground truth | Published screenshots/guides as reference; generated **[D1]** | To do |

Game-file extraction tools exist for leaked console dumps (texture/model exporters). **Not used**: Take-Two issued a DMCA takedown against 3,000+ repositories in November 2026 over leaked files; for a public site that route is high-risk.

---

## 9. Risks

- **IP / takedown (public site, D2):** Rockstar's fan-content policy (last updated Jan 2025) tolerates occasional *non-commercial* fan use and reserves case-by-case removal; it is written for footage and does not address fan sites, extracted assets or AI depictions. 2026 enforcement targeted leaked-file projects and AI images passed off as official screenshots. No outfit/database fan tool is known to have been taken down. Mitigations: stay non-commercial, label clearly as an unofficial fan project, no Rockstar logos, no AI output presented as real screenshots, no extracted game files, respond promptly to any notice.
- **Data access:** see §8: sources must come through the owner or by permission.
- **Rendering quality at scale:** drift and mangled prints in approach A; registration and inside-surface artefacts in approach C. Needs automated checks and a review tool.
- **Cost:** A is a one-off batch cost; the final render (B) is a per-use cost on a free public site → needs caching by outfit and a rate limit, or to be offered sparingly.
- **Small-feature visibility:** jewellery, piercings and makeup need the portrait view.
- **Research freshness:** §4 and the model table are from sources days or weeks old; re-verify before relying on them.

---

## 10. Decision log

| # | Date | Decision | Consequence |
|---|---|---|---|
| D1 | 2026-11-28 | **No owner-captured game footage.** The owner has the game but will not capture screenshots; reference material comes from online sources or is generated. | Base plates, makeup looks and QA ground truth are generated or sourced online. |
| D2 | 2026-11-28 | **Audience: public, free fan site** (non-commercial). | Follow the mitigations in §9; needs hosting eventually. |
| D3 | 2026-11-28 | **AI budget: small for the prototype (~$20–50)**; full-catalogue spend decided once cost per item is known. | Prototype 1 must measure cost per accepted item. |
| D4 | 2026-11-28 | **Views in the end product: full-body front, portrait close-up, back, and both characters together. Prototype 1: full-body front only.** (The owner ticked all four options including "front only for now"; this reading is the agent's interpretation: confirm.) | Design `View` for multiple views from the start; build `front` first. |
| D5 | 2026-11-28 | **Item data: the owner's view is that gtafits does not own the data (it is Rockstar's) and it can be used.** Agents still do not automate collection from sites that block AI agents (§3.1, §8). | Open: how the files reach the repo: see §11 Q1. |
| D6 | 2026-11-28 | **Speed: instant preview + optional slower AI final render.** | Approach D (§5): pre-prepared layers for every item, plus a render button. |
| D7 | 2026-11-28 | **Fidelity vs natural look: prototype both, then pick.** | Prototype 1 builds approaches A and C on the same items. |
| D8 | 2026-11-28 | **Prototype 1 covers both characters with a small item set.** | ~15 items each across all slots. |
| D9 | 2026-11-28 | **Full-catalogue budget must be near zero.** The owner called $150–400 "very expensive for a free project which brings me no income". This supersedes the paid-API cost estimate in §5. | Premium hosted image APIs are out for the batch. Candidate routes, all **[research/estimate: unverified]**: (1) run the open-weights model used in §15 (FLUX.2 klein 4B, Apache 2.0, ~8–13 GB VRAM) on a free Kaggle GPU notebook (~30 GPU-hours/week reported); (2) rent a GPU for a few hours (order of $2–10 for ~6,000 images at 1–3 s each); (3) approach C, compositing the game's own renders with no AI. The on-demand AI "final render" (D6) needs a zero-cost answer too or is dropped. |

| D10 | 2026-11-28 | **Scope cut: clothing first. Makeup, grillz, hairstyles and tattoos are skipped for now** ("they add a lot of hassle"). | Supersedes the body-item parts of §5, §6 (P1-4) and §13. In scope: tops, bottoms, one-pieces, footwear, and worn accessories. Roughly 4,650 character-specific layers (tops 1,839 · bottoms 792 · footwear 861 · accessories 1,014 · one-pieces 146), or ~3,640 without accessories. Base plates therefore need a finished head with hair baked in, since hair is no longer a layer. |
| D11 | 2026-11-28 | **Target budget for the whole clothing build: £45 total** (owner's question; treated as the ceiling). | Generation must use an open-weights model on free or rented compute, or a very cheap hosted endpoint. Spend in gated stages (§17). |
| D12 | 2026-11-28 | **Scrap the approach so far and rethink from the end goal**; the owner supplies the item renders. | §21, §22. |
| D13 | 2026-11-28 | **AI-made fitted layers are the method. Hard ceiling £40 for the whole build, free test first.** The no-AI mannequin look is rejected. | §24. Supersedes D11's figure. |
| D14 | 2026-11-28 | **Inputs never vary by item:** one mannequin per character, one prompt used word for word, no item name or type in the prompt. | §29. |
| D15 | 2026-11-28 | **ChatGPT Plus bought (£20). Codex does the generation and the background removal**; local cut-out code is dropped. No wording that says items come from a video game. | §31. |
| D16 | 2026-11-28 | **Two image generations per item (dress, then cut out) for now.** One generation stays an open idea. | §32. Doubles the image count. |
| D17 | 2026-11-28 | **Mannequins re-framed at 0.92 scale with headroom** so headwear fits. | §32; `codex_run/mannequins/FRAME.txt`. |
| D18 | 2026-11-28 | **Test dressing the real figures instead of the mannequins** on three items (08 dress, 11 cap, 13 T-shirt), from a separate folder. The figures are used as supplied, on their grey backdrop. The agent does not edit input images itself; if an input needs changing (for example a different backdrop), the owner has ChatGPT do it. | §33; `codex_figure_test/`. `codex_run/` unchanged. |
| D19 | 2026-11-28 | **Owner: job 08 on the real figure is the best result so far.** Try keeping the shadow the clothing casts on the body as a semi-transparent part of the layer; roll back to the shadow-free version if it does not work. | §33; backup in `codex_figure_test/_v1_no_shadow/`. |
| D20 | 2026-11-29 | **No automated quality checks.** The owner judges every result by eye; the scripts only make previews. A flag-and-redo loop is out. | `codex_figure_test/tools/check_layer.py` replaced by `preview.py`; `AGENTS.md` has no REVIEW/redo rule and skips a job once its layer exists. `codex_run/` still has the old checker. |
| D21 | 2026-11-29 | **Figure route test set grows to 20 items, chosen for a first outfit-builder prototype** (owner): good variety per character, some difficult ones. The first working builder page is to be built on these layers once they are made. | §33; jobs 21-37 in `codex_figure_test/jobs.csv`. |
| D22 | 2026-11-29 | **Owner accepted the four fixes from §34:** dressing-only copies of the figures with magenta-and-lime striped underwear (made by the owner in ChatGPT; display figures unchanged); feet keep their angle in step 1; footwear layers keep the feet and the builder hides the figure's own feet under footwear; step 2 keeps things worn on the face or hair. Re-run only the jobs that failed, plus one heel item. | §34; `codex_figure_test/for_chatgpt/`, jobs 24-28, 34-36 reset, job 38 added. |
| D23 | 2026-11-29 | **Brightness and a shorter cut-out (owner):** remake only Jason's striped copy with an exact-brightness line (Lucia's is within 3 levels); keep-brightness lines in both job prompts; cut-out prompt rewritten short with the stripes rule first and the kept feet matched to image 2's skin; Codex makes each picture once and never redoes a step; re-run 24, 27, 38. Builder colour correction only as a fallback. | §34; old prompts and results in `codex_figure_test/_run21/`. |
| D24 | 2026-11-29 | **Code may remove stray striped pieces (owner):** after the cut-out, any separate piece of the layer that is mostly magenta-and-lime stripes is made transparent. The clothing itself is still cut out only by the image model. | §34; `codex_figure_test/tools/preview.py`. |
| D25 | 2026-11-29 | **Footwear colour match in the builder (owner):** footwear layers that keep visible feet are darkened on screen by a per-layer factor so the feet match the figure's skin; on by default, "Match feet" toggle. | §34; `out/tone.json` written by `tools/preview.py`; `prototype/poc/`. |
| D26 | 2026-11-29 | **Builder (owner):** real heights in the Together view, Lucia 5'3", Jason 6'1"; the feet colour match is always on (no toggle); shadow off by default; clearer name labels. | §34; `prototype/poc/`. |
| D27 | 2026-11-29 | **Second batch: 25 more items per character** (owner), chosen for variety across every slot, with some hard cases. | §34; jobs 39-88; sheet `codex_figure_test/compare/batch2_items.png`. |
| D28 | 2026-11-29 | **Builder slots and categories rebuilt from the whole catalogue** (owner). | §34; `tools/classify_items.py` -> `prototype/poc/slots.json`. |
| D29 | 2026-11-29 | **Price and where to get each item, shown on a map like gtafits' item page** (owner; data from the owner's `gtafits-clothing-data.json`). gtafits' map tiles are not used or downloaded; the map waits for a base image the owner supplies. | §34; `tools/build_shops.py` -> `prototype/poc/shops.json`. |
| D30 | 2026-11-29 | **Keep the skin an item reveals in place of the underwear** (owner's idea, same trick as feet in footwear): at a neckline, under straps or just above a waistband, the layer carries the bare skin the dressed picture shows where the figure has underwear, so the figure's own bandeau or shorts do not show through. Test on 5 jobs first. | §34; `codex_figure_test/prompts/2_cutout.txt`; old prompt and the 08/40 cut-outs in `codex_figure_test/_run23/`. |
| D31 | 2026-11-29 | **Skin rule dropped (owner).** The neckline-skin cut-out triggered ChatGPT's safety blocks and smaller underwear on Lucia's figure was refused, so the cut-out prompt goes back to the version before D30; a bandeau showing in very deep necklines is accepted. 08's improved layer from the test is kept. Batch 2 continues. | §34; skin-rule prompt kept as `codex_figure_test/_run23/prompts/2_cutout_with_skin_rule.txt`. |
| D32 | 2026-11-29 | **The figure route is the method; project cleaned up around it** (owner). Superseded material moved (not deleted) to `_archive/` at its old relative paths; the owner's source files to `assets/source/`, base figures to `assets/figures/`, map tiles (owner's zip) to `assets/map/`; `HANDOFF.md` and `CLAUDE.md` rewritten. | §34; `_archive/`. |
| D33 | 2026-11-29 | **Item details rebuilt as a fixed panel view; the map never captures plain scrolling** (owner: scrolling got locked in the map). Zoom by Ctrl/⌘ + scroll, pinch, double-click or buttons, down to the most detailed tiles (zoom 7) and no further. Owner added zoom 6 and 7 tiles. | §34; `prototype/poc/index.html`; tiles in `assets/map/leonida-v1/`. |
| D34 | 2026-11-29 | **Map zoom and pan animated** (owner): shop focus and Show all fly there (zooming out on the way for long moves), scroll, pinch, double-click and button zooms ease around the pointer, a drag let go while moving glides to a stop. Shop names are HTML tags sized to the text (owner: text not fitting). | §34; `prototype/poc/index.html`. |
| D35 | 2026-11-29 | **Shopping list for the outfits** (owner: flexible for one, the other or both): a panel view with a Both / Jason / Lucia switch; items grouped into the fewest shops in the shortest order, shown as a numbered route on the map; ticks for items already got (saved in the browser, they drop out of the plan); items not in shops listed with how to get them; copy as text. The outfits are also saved in the browser. | §34; `prototype/poc/index.html`. |
| D36 | 2026-11-29 | **Under-layers hidden where a garment on top covers them, on screen only** (owner: T-shirt bits sticking out beside jacket sleeves). The layer files are not changed. | §34; `prototype/poc/index.html`; comparison `codex_figure_test/compare/cover_under_layers.png`. |
| D37 | 2026-11-29 | **The figure's arms are hidden too where a sleeve covers them** (owner: arms slightly misaligned with sleeves, e.g. Lucia in the Manatees jacket); cover rule tightened after a strip was cut off a T-shirt under the trucker jacket. New logo; worn-chip close icon centred. | §34; `prototype/poc/index.html`; `codex_figure_test/compare/cover_figure_arms.png`. |
| D38 | 2026-11-29 | **What is solved in the prompts and what in code** (owner left it to Claude): the image model fixes what only it can see (bare feet left in trouser layers, small items drifting); everything about how layers sit on the figure and on each other (sleeves, legs, under-layers, feet under shoes) is the builder's job on screen. Batch 3: 139 items, swimwear, bras, bandeaus, tube tops, bodysuits, clear materials and Lucia's blazers left out for now. | §34; `codex_figure_test/prompts/2_cutout.txt`; `tools/add_jobs.py`. |
| D39 | 2026-11-29 | **Arms and legs hidden where sleeves and trouser legs cover them** (owner: arms still showing behind long sleeves); **shirts and hoodies cannot go over dresses and one-pieces** (owner); **no em dashes anywhere** (owner). | §34; `prototype/poc/index.html`; `tools/classify_items.py`; comparisons `codex_figure_test/compare/cover_limbs_*.png`. |
| D40 | 2026-11-29 | **Legs and hips hidden behind bottoms, like the arms** (owner). | §34; `prototype/poc/index.html`; `codex_figure_test/compare/cover_limbs_legs.png`. |
| D41 | 2026-11-29 | **Hats sit down on the head** (owner): one general line in the dressing prompt (headwear at its natural depth, hair under it pressed flat, not perched on the hair); the builder hides the figure's own hair above a cap, hat or beanie and beside its crown down to its band or brim. Test on the 5 existing hats before the batch goes on. | §34; `codex_figure_test/prompts/1_dress.txt`; `prototype/poc/index.html`. |
| D42 | 2026-11-29 | **Site-wide pass** (owner: "do them all" after a review as a user): fast start from a list of finished layers, cut-out card thumbnails, finished items first, no pictures switch, Wearing row, phone sticky stage, undo for automatic take-offs, shop branches told apart, real shop icons, share link and saved picture, saved looks, sort and filters, Surprise me, first-visit hint, About. Hover try-on was built and then removed (owner did not like it). | §34; `prototype/poc/index.html`; `codex_figure_test/tools/manifest.py`; `assets/shop-icons/`. |
| D43 | 2026-11-30 | **Hoods and collars stay behind the face** (owner: the Heat Pullover and Camnut hoods cover part of Jason's face). The owner made a face mask of each display figure in ChatGPT (face, ears, jaw and chin painted flat green, never shown); tops, layers, jackets, one-pieces, outfits and chains are not drawn over the lower half of it. | End of the log; `pipeline/for_chatgpt/PROMPT_face_mask.txt`; `pipeline/display/<who>_face.png`; `web/js/cover.js`; `pipeline/compare/cover_face.jpg`. |
| D44 | 2026-11-30 | **Both D41 prompt changes kept** (owner, after the hat and hood test): the headwear line in `1_dress.txt` and the hood and collar line in `2_cutout.txt`. Batch 3 resumes with the normal paste. | End of the log; `pipeline/compare/hat_test.jpg`, `hood_test.jpg`. |
| D45 | 2026-11-30 | **A curated wardrobe goes first** (owner: "a well selected clean job set ... so I can actually start building cohesive outfits"): 101 basics that combine into whole outfits, in priority order, ahead of the random batch 3 picks, which wait in `jobs_later.csv`. Codex stops the run at the image limit instead of logging the rest as refused. | End of the log; `scripts/curated_jobs.py`; `pipeline/AGENTS.md`. |
| D46 | 2026-11-30 | **Each prompt names the kind of item** (owner: the bracelet came out as a headband; "let codex gain context of what kind of item it is based on which category it came from"). One line in each prompt gives the item's catalogue type and category, for example "Bracelets (Accessories)"; not the name, whose colour and invented brand words can disagree with the picture. `tools/jobs.py JOB` fills it in and writes the job's two prompts to `work/JOB/`. Partly reverses D14: still one prompt for every item, with only the kind line changing. | End of the log; `pipeline/prompts/`; `pipeline/tools/jobs.py`; `pipeline/AGENTS.md`. |
| D47 | 2026-11-30 | **Hairstyles come back as a test** (owner supplied `gtafits-hairstyles.zip`; "do a smart prompt around that specific to hair ... purposely pick some difficult ones too"). Hair is made on a short-hair base: each display figure given the game's own Buzz Cut from the owner's pictures (owner, ChatGPT), which is both the figure the hairstyle is put on and the figure shown under it. Two fixed hair prompts; colour is the character's own unless the picture is clearly dyed. 12 test styles, half of them hard. Partly reverses D10. | End of the log; `pipeline/prompts/hair_*.txt`; `pipeline/for_chatgpt/PROMPT_buzz_base.txt`; `scripts/hair_jobs.py`; `scripts/organise_hair.py`. |
| D48 | 2026-11-30 | **Cleaner stacking** (owner: "Build all three", after the layering research in `docs/research/layering.md`): shirts get their own slot, drawn under a hoodie or sweater, or over it when the shirt is worn open (read from its layer); open shirts, cardigans and hoodies can stay over a one-piece; flip flops, sandals and slides take socks off. Three upper layers stay allowed. | End of the log; `scripts/classify_items.py`; `web/js/app.js`, `stage.js`, `cover.js`. |
| D49 | 2026-11-30 | **Style tags from the shops** (owner: "add like style tags? not by guessing but given data you have"; "when I want a smart outfit I'm seeing sports stuff"): Smart, Casual, Street, Sporty, Beach, Vintage, Outdoor, read from the kinds of shop that sell each item (and a few catalogue types), as a Style filter that Surprise me follows. | End of the log; `scripts/build_shops.py`; `web/js/filters.js`. |

## 11. Open questions

- **Q1 (blocking prototype 1):** how do the ~30 prototype item images get into the repo? Options: the owner saves them by hand into `assets/source/`; or the owner obtains an export/permission from a site operator.
- **Q2:** confirm the reading of D4 (other views are for later, not prototype 1).
- **Q3:** which image-model API accounts does the owner have or want to open (OpenAI, Google, BFL, fal)? The spike needs at least one key.
- **Q4 (research):** does a dress block upper layers 02–05? Tattoo stacking per zone? Hat/mask/eyewear exclusions?
- **Q5 (to test):** are the game renders really same-pose/same-camera across items (approach C's premise)?

## 12. Sources and research notes

Sites analysed directly, 2026-11-28:
- https://luciaswardrobe.netlify.app/ (source and assets read)
- https://gtafits.com/items (one browsing session; see §3.1)

Game customisation model:
- https://outputlag.com/guides/gta-6-clothes-masks-haircuts/
- https://gta6gang.com/wiki/clothing.html
- https://libertycity.net/guides/gta-6/10652-gta-6-character-customization-clothes.html
- https://howtovideogame.com/gta-6-buy-jewelry/ · https://howtovideogame.com/gta-6-tattoos/
- https://meowdb.com/gta6/clothes · /tattoos · /body
- https://www.nextlevelguides.app/gta-6/character-customization/
- https://www.gamingbible.com/news/gta-6-hairstyle-beauty-options-guide-098503-20261125
- https://www.powerpyx.com/gta-6-all-clothing-stores-locations/
- https://github.com/NotHGM/gta6-hash-database (slots.tsv, items.tsv: MIT)

Prior art:
- https://thetab.com/2026/11/27/theres-an-addictive-website-where-you-can-plan-outfits-for-jason-and-lucia-in-gta-vi (creator quote on site 1)
- https://github.com/derekdab111-dot/Lucia-clothes1234 (hand-drawn SVG mannequin, Lucia only)
- https://thedailyneopets.com/customization-wearables/zones · https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator · https://github.com/ksadov/hackrew · https://kisekae.org/info.html

AI models and layer extraction:
- https://developers.openai.com/api/docs/guides/image-generation · https://developers.openai.com/api/docs/pricing
- https://aistudio.google.com/docs/image-generation · https://aistudio.google.com/docs/pricing
- https://www.virse.ai/blog/flux-3-image-review · https://openrouter.ai/black-forest-labs/flux-3-image
- https://genlook.app/blog/qwen-image-2-1-virtual-try-on · https://fal.ai/models/fal-ai/qwen-image-layered
- https://fal.ai/learn/tools/best-virtual-try-on-apis-2026 · https://huggingface.co/facebook/sam3

Legal:
- https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz (policy; summarised at https://neonbay.gg/news/rockstar-gta-6-spoiler-videos-takedown)
- https://mlq.ai/news/take-twos-dmca-notice-takes-down-gta-vi-pc-port-and-3007-github-repos/
- https://www.gtaboom.com/the-gta-6-ai-fake-problem-just-got-its-latest-legal-takedown-779e

---

## 13. Prototype 1 plan, the rendering spike

**Goal:** the same ~15-item wardrobe per character, wearable instantly on a full-body front view, built two ways (A and C), plus a final-render button, with measured cost and failure rates, so the owner can choose the pipeline for the full catalogue.

**Item set per character (adjust to what is supplied):** graphic T-shirt, plain tank/crop top, open shirt, hoodie, jacket, jeans, shorts (Lucia also: skirt, dress), sneakers, boots (Lucia: heels), cap, sunglasses, mask, earrings, necklace, watch, 2 hairstyles + 3 colours, 1 facial hair (Jason), 2 makeup looks (Lucia), 2 arm tattoos + 1 torso tattoo.

Steps:

1. **Inputs**: item renders and tattoo/hair icons for the set in `assets/source/<character>/` (Q1).
2. **Base plates**: generate a front plate for each character at 1024×1536 on transparency: relaxed three-quarter standing pose, minimal neutral underwear, short base hair, neutral face, no jewellery; Lucia on tiptoe so heels work. Also an A-pose plate per character for approach C. Fix these before generating any layer, every layer depends on them.
3. **Pipeline A**: script: plate + item render → image-edit model → dressed image → transparent layer (native alpha or difference matte) → auto-checks (changes confined to the slot's expected region; face/pose untouched) → contact sheet for review. Try at least two models from §5. Log cost, time, retries.
4. **Pipeline C**: test the same-camera premise on the supplied renders; if it holds, register each render to the A-pose plate (scale + offset) and mask inside surfaces.
5. **Body layers**: hair (with recolour), facial hair, makeup as face layer, tattoos warped to zone with multiply blend and skin mask.
6. **Viewer**: minimal static page: character toggle, slot list, thumbnails, stacked layers per §5's stack, A/C switch.
7. **Final render**: small local endpoint holding the API key: flattened preview + item renders → image model → one blended image.
8. **Evaluate**: per approach: item fidelity (prints/logos), cohesion, alignment without manual nudging, failure rate, cost per accepted layer. Record results here and choose.

**Done when:** both characters can be dressed head to toe from the item set with no manual alignment, the owner has compared A, C and the final render on identical outfits, and §10 records which pipeline goes forward with a projected full-catalogue cost.

---

## 14. Zero-cost feasibility attempt (2026-11-28)

The owner asked whether an early prototype is possible with **no item images and no paid API key**, to judge whether the project is worth time or money. Findings **[verified]**:

- **Local generation is out:** the owner's machine is an Apple M1 with 8 GB RAM: too small for image-editing models.
- **No API keys** are configured on the machine.
- **A free keyless route exists but is tiny:** the public FLUX.2 klein 4B demo on Hugging Face (`black-forest-labs/FLUX.2-klein-4B`, text-to-image *and* multi-reference editing, ≤1024 px, ~3–9 s per image) accepts anonymous calls, but the anonymous allowance ran out after **3 images**. The error asks for a Hugging Face token for more quota. `tools/gen.py` is the working client (stdlib only); it reads an optional `HF_TOKEN` (that path is untested).
- Other routes checked and rejected: larger demos request more GPU time than anonymous users are allowed; one popular editor demo sits behind a bot check (not bypassed); the keyless Pollinations endpoint is text-to-image only (one image per 45 s), which cannot edit a fixed character and so cannot produce layers.
- **Produced so far:** two candidate Lucia base plates in `prototype/plates/` (generic look-alike from a text description, not the real character likeness; 672×1024). No Jason plate, no item layers, no viewer yet.

**What unblocks a real zero-cost prototype:** a free Hugging Face account token in the environment as `HF_TOKEN` (no payment). The spike can also use text-described items first, so the owner does not need to supply item images to judge the look; real item renders are only needed later to test print/logo fidelity.

---

## 15. Zero-cost prototype: first results (2026-11-28)

The owner supplied a free Hugging Face token (stored in `.env`, git-ignored, as `HF_TOKEN`). Everything below was made with the free FLUX.2 klein 4B demo; no money spent, no item images supplied. **[verified]**

### What exists

- `prototype/plates/lucia.png`: `prototype/plates/jason.png`: base plates, 672×1024. Generic look-alikes from text descriptions, **not** the real character likenesses.
- `prototype/layers/lucia/`: six clothing layers: red cat crop tee, white tank, cropped denim jacket, baggy cargo jeans, white pleated skirt, burgundy mini dress. Items are text-described stand-ins, not real game items.
- `prototype/index.html`: click-to-wear viewer (character switch, slots, dress-vs-top/bottom exclusivity, fixed z-order). Run it with the `prototype` entry in `.claude/launch.json` (a static server on port 5178).
- `prototype/first_results.png`: four stacked outfits.
- Pipeline: `tools/gen.py` (generate/edit) → `tools/cut.py` (cut layer) → `tools/manifest.py` (viewer data); `tools/batch.py` runs the whole wardrobe in `prototype/items.json` and **resumes where it stopped**.
- Quota: the free account ran out after about 8 generations in one day. 28 of the 34 planned items (all of Jason's layers; Lucia's shoes, hair, accessories, tattoos, makeup) are **not generated**. Hugging Face PRO ($9/month) advertises 40 minutes of this GPU quota per day.

### Findings

1. **The edit model keeps the body almost pixel-identical** when asked to add one garment (even this small free model, ~4 s per image). So a layer cut by differencing against the plate, stacked back on the plate, is visually the same as the model's own full render. Approach A works at the single-item level.
2. **Layering problems seen with naive difference cutting** (the owner's concern, confirmed):
   - The model also changes the body *inside* a garment's opening (shading, underwear under an open jacket). Pure differencing puts those pixels in the jacket layer, which then covers the tee or dress beneath it.
   - The black base underwear shows above low waistbands and leaks into layers.
   - No shadows are cast from one layer onto another.
3. **Garment-only layers stack well.** A stand-in fix, discarding changed pixels that still look like skin or base underwear, made tee-under-jacket-over-jeans read as one outfit. It is a hack: it leaves small patches (jacket shadow, dark dress folds) and cannot work for skin-toned or black garments.

### What to do next (in order)

1. Replace the stand-in cut with a real garment mask: either generate on a **key-colour body plate** (body in flat chroma green, so everything not garment keys out) or use **text-prompted segmentation** of the dressed image. Test both on the jacket and the dress.
2. Give the plates **skin-tone base underwear** (or cover-up patches as site 1 does).
3. Finish the wardrobe (`tools/batch.py`), especially the untested kinds: shoes, hair, hat over hair, eyewear, jewellery, tattoos, makeup, and all of Jason.
4. Then test what the stand-ins cannot: real item renders as reference input (print/logo fidelity) and real character likeness.

---

## 16. Test of approach C: no-AI compositing of the game's renders (2026-11-28)

Done with the twelve real item renders already captured in one screenshot during the site analysis (each only ~133 px, so image quality in the test figure is far below the real 512 px renders). No new access to any item site; no AI. Scripts: `tools/noai_extract.py`, `tools/noai_measure.py`, `tools/noai_assemble.py`. Figure: `prototype/noai_test.png`. **[verified, small sample]**

### Measured

- **Every render is zoomed to fill its own frame** (each fills 0.74–0.88 of its cell whether it is a watch or a full outfit). Real-world scale is therefore lost and must be recovered per item.
- **Stance is consistent between items.** Scaling a pair of sneakers so the gap between the two shoes equals the gap between the two jeans hems gives a shoe 0.27× the jeans' height, physically right, and the shoes land under the hems. Lucia's and Jason's sneaker renders have identical pair geometry.
- **Camera turn is not identical between items** (left/right asymmetry ranged 0.90–1.60 across four tops; low confidence at this resolution). Small differences, but not one shared camera.
- **Accessories are product shots with their own camera** (watch upright in close-up, necklace as a tilted loop, sunglasses three-quarter). They are not drawn in position on a body.

### Result

- **Clothing renders can be assembled into a coherent outfit with no AI**, using simple measured rules (stance for shoes, waist width for tops). The result looks like the game's own "outfit" thumbnails: a headless mannequin in an A-pose, with pixel-true prints. Cost: nothing per item.
- **It does not sit on today's AI-made body.** Laid over the relaxed-pose Lucia plate, the jeans are wider than her legs, her bare feet show beside the shoes and the A-pose sleeves do not match her arms. The renders only fit a body in exactly the mannequin's pose, shape and camera.
- Not covered by renders at all: hair on the character, makeup looks, tattoos on skin (the database has flat art, busts and swatches: §3.3).

### Conclusion

Approach C is real but it is a different product look: a **stiff A-pose mannequin**, not the natural stance of site 1. It becomes "on the character" only with a body made to match the mannequin. Untested idea for that: skin-tight renders (bodysuit, leggings, bikini) trace the mannequin's exact body, so they could define a matching A-pose body generated once per character (a handful of free generations), after which every clothing render registers to it by rule. Needs about 15 full-size renders from the owner, including one skin-tight item per character.

---

## 17. Clothing-only build inside £45: staged plan (2026-11-28)

Scope per D10, ceiling per D11. Workload: ~4,650 layers, ~6,000 generations allowing 30% reruns, each about 0.7 megapixel. Prices are **[research, late 2026: re-check before spending]**.

| Route for the batch | Est. cost for ~6,000 generations | Notes |
|---|---|---|
| Free Kaggle GPU notebook, FLUX.2 klein 4B (Apache 2.0) | £0 | ~30 GPU-hours/week reported; slow GPU; speed unmeasured |
| Rented RTX 4090 (~$0.35–0.70/h) | ~£5–10 | 1–3 s per image claimed → 2–5 h of compute, tripled for setup and reruns |
| Hosted klein 4B at fal's listed $0.005/megapixel | ~£15–25 | Listing conflicts with others; verify |
| Hosted klein 4B at BFL/OpenRouter $0.014/image | ~£65 | Over budget |
| Premium models (gpt-image, FLUX.3, Nano Banana) | £80–250 | Over budget |

Stages, each a gate: stop if it fails:

1. **£0: prove quality on real items.** Needs ~15 real item images from the owner. Fix the layer cut (key-colour body or garment segmentation), test print fidelity, shoes, hats, eyewear, and Jason. Free daily allowance.
2. **£0: real-likeness base plates** for both characters with hair baked in and skin-tone underwear.
3. **≤ £5: pilot of ~200 real items** on the chosen cheap route. Measure seconds per image, reject rate, true cost per accepted layer.
4. **≤ £25: full clothing batch**: then review grid and reruns. Keep ~£15 in reserve.
5. **£0: build and host the app** (static hosting free tier; ~4,650 WebP layers ≈ 150–250 MB).

**Not solved by money:** (a) obtaining the ~4,200 source item images, agents do not collect them from sites that block AI agents (§3.1, §8), so this depends on the owner or on a site operator's export; (b) the owner's review time (~4–6 hours for one pass); (c) unknown reject rate and print fidelity of a small model on real items, "polished across the entire wardrobe" cannot be promised before stage 3.

---

## 18. Source survey for the full clothing catalogue (2026-11-28)

The owner asked for another source holding every clothing item with images and locations. Searched: general web, GitHub repository search, Hugging Face and Kaggle datasets, wikis, free developer APIs, map sites. **[verified by direct checks unless marked]**

| Source | Clothing coverage | Images | Access position | Outcome |
|---|---|---|---|---|
| gtafits.com | Complete (5,390 items; ~4,200 wearables) | Isolated transparent renders | Blocks bots; robots.txt disallows AI agents | Not collected (§3.1) |
| game8.co "List of All Clothes" | Large per-character lists with slot, price, shop | Unverified | Blocks AI agents | Not collected |
| meowdb.com | ~500 items | Frames from gameplay video | Asks to be emailed before crawling | Not collected |
| gta6gps.com | 237 items from three store groups (thrift, Stock 305, Drip Drops); all 67 clothing stores with map coordinates | In-game changing-room screenshots on the character, 424×320 | robots.txt allows all crawlers, **but the terms ask not to copy data in bulk or scrape automatically** | One sample viewed; not collected |
| wikily.gg GTA 6 wiki | 255 clothing lines with price ranges and counts; 89 outfit bundles; 83 store markers | None for clothing | robots.txt explicitly allows AI agents | Text only |
| informant.gg | 128 outfits, not items |: | Allows AI agents | Not an item catalogue |
| thegameswiki.com | Item tables per search results | None reported | HTTP 429 on every attempt | Not read |
| vice-city.app API, viceforge.app API | No clothing collections |: | Free keys | Not useful for clothing |
| gtadb.org | Map data only (CC BY 4.0) |: | Open | Useful later for map and geocoding |
| GitHub / Hugging Face / Kaggle | No GTA 6 clothing dataset; only the MIT hash database (IDs and slots) |, |, | Nothing new |

**Conclusion:** gtafits is the only complete clothing catalogue with per-item images. No alternative source both has the full set and permits automated collection. The full image set reaches the project only through the owner. Facts (item names, types, prices, store names, coordinates) are partly available from sources that permit access.

## 19. Owner's ChatGPT test and division of work (2026-11-28)

The owner gave ChatGPT's image generator two in-game changing-room screenshots (a graphic hoodie, a patterned balaclava) and asked for (a) one image of a character wearing both, then (b) the two items as separate PNG layers. Read from the owner's screenshots only; not measured.

- **(a) Combined image: strong.** Natural standing pose, cohesive lighting, and the hoodie graphic and balaclava pattern closely preserved. It also shows that **on-character screenshots work as item references**: isolated renders are not required as input.
- **(b) "Layers": not usable as layers.** They are standalone product shots: the hoodie is drawn symmetric with sleeves spread, at a different scale and pose from the character in (a); the balaclava is at a different head angle. Backgrounds are flat black/white rather than verified transparency. They would not sit on the body from (a). Fidelity is proven; **alignment to a fixed body is not.**
- **Test that would settle it:** give the model one fixed base-body image and ask it to edit that exact image, adding one item and changing nothing else, once per item; then cut each layer by difference against the base (`tools/cut.py`) and stack them in the viewer. What matters is how much of the image changes outside the garment.
- **Division of work for this test:** ChatGPT's generator runs in the owner's account, so the owner runs those generations and saves the outputs into the project; the agent cuts, measures alignment, stacks and shows them in the viewer. IP exposure of using Rockstar's characters and artwork on a public site is as recorded in §9 and is the owner's decision.
- **Budget note:** ChatGPT's image model is among the premium routes priced out by D11 unless a subscription covers the volume: see §20.

## 20. ChatGPT Plus + Codex as the batch engine: limits research (2026-11-28)

Owner's idea: buy the £20/month Plus plan, point Codex at a folder of item images with a prepared instruction file, and let it work through the catalogue with its built-in image generator.

**Official (chatgpt.com/codex/pricing, read 2026-11-28) [verified]:** Plus is £20/month with "expanded and faster image creation"; Pro starts at £89/month with "unlimited" image creation subject to abuse guardrails. Codex usage on Plus is a 5-hour allowance (15–160 messages on the default model) plus a weekly limit. **No image count is published for any plan.**

**Reported by users (openai/codex issue #49214, open, 6 comments, Sep–Nov 2026) [research]:**
- Codex's built-in image tool has its **own 24-hour cap, shared with ChatGPT's image generator**, that does not appear in the Codex usage dashboard. It returns HTTP 429 `usage_limit_reached` with a 24-hour reset while the general meters still show 40–95% left.
- **Plus:** one user was cut off after 97 images in a task; another had 328 images in the preceding 24 hours when cut off.
- **Pro:** about 2,350 images in one 24-hour window, then about 1,750 in the next, the cap moved.
- The tool supports editing an input image with a reference image and `transparent_background=true`.
- Third-party guides (quoting OpenAI) say image turns use the general Codex allowance 3–5× faster than text turns, and that a single shared token-based allowance for ChatGPT and Codex is due in December: both unverified.

**Arithmetic for ~4,650 layers (~6,000 generations with reruns):** at roughly 100–330 images/day on Plus, the catalogue takes about 3–8 weeks of daily runs, i.e. one to two billing months (£20–40). That is inside D11 only if the cap holds and the reject rate is low. Generating several variants of every item multiplies the count; generate once, auto-check alignment with `tools/cut.py`, and regenerate only failures.

**First-party figure (owner's screenshot of the ChatGPT upgrade prompt, 2026-11-28):** "Upgrade to Plus … up to 300 advanced images per day." This matches the upper user report (328 in 24 hours). At 300/day the ~6,000 generations take about 20 days of running at the cap every day, so **one billing month (£20) is the best case**, two the cautious plan. Still unconfirmed: that Codex's image tool draws on the same 300 (users report it does), and how much the separate Codex 5-hour and weekly allowances allow. The screenshot's checkerboard background also indicates the output was a transparent image. The owner's free-tier image allowance is used up until the next day at 5:06 PM.

**Risks:** the cap is "up to" and has changed week to week; the weekly Codex allowance may bite before the image cap; a December metering change is rumoured; alignment to a fixed body with this model is still unproven (§19).

**Simplified plan (owner's challenge, 2026-11-28: "are you overengineering this?"):** follow site 1's recipe and automate it. One base body per character → one image-model edit per item → cut the garment → stack in a plain page. Dropped: approach C, GPU/Kaggle routes, the final-render button, extra views, the game's internal slot model. Kept: automation across the catalogue and an automatic alignment check so no drag tool is needed.

**One-shot ChatGPT test (files in `prototype/chatgpt_test/`):** `base_jason_1024x1536.png` (the original stand-in body, resized to the model's native portrait size so the output canvas equals the input canvas), `item_hoodie.png` (the owner's own screenshot), `PROMPT.txt`. The prompt asks for an **edit of the base image**, the dressed character, not a floating garment, for three reasons: it is the request image models handle most reliably; the unchanged body in the output lets us measure drift and automatically re-register each result to the base (the replacement for site 1's drag tool); and the garment can then be cut by difference. Canonical canvas from now on: **1024×1536**.

**Intended per-item pipeline if the test passes:** fixed base (1024×1536) + item image → edited image → auto-register to the base using untouched body areas → cut garment layer → automatic checks (size, drift outside the garment, layer inside its slot's region) → accept, or regenerate once. One generation per item. Open refinements: neutral-coloured base underwear so dark garments cut cleanly; native transparent output as an alternative to cutting.

**One-shot test result (2026-11-28, free tier, first attempt): PASS on alignment. [verified]** Output `prototype/chatgpt_test/fa47b6c4-….png`, scored with `tools/score_edit.py`; figure `prototype/chatgpt_test/result_stack_check.png`.
- Canvas came back 1024×1535 (one pixel short of the input).
- **Body position held to within 1 pixel**: head 0/−1 px, both legs 0/+1 px, hands 0/0 px; best global fit is scale 1.000 with zero shift. No re-registration was needed.
- The untouched body was lightly re-rendered (paler skin, shorter underwear; 3–9 grey levels of 255 difference). Irrelevant, because only the garment is kept.
- The chest graphic, hood, drawstrings, pocket and cuffs match the reference closely; sleeves follow the arms and both hands sit where they were.
- The cut layer stacked on the original base lines up at neck, shoulders and cuffs. **The cut itself is ragged at the hem and pocket** because a black hoodie over black base underwear gives the difference cutter nothing to see, the known base-underwear problem, not a model problem.
- Not yet tested with this model: two or more separately generated layers stacked together; shoes, hats, eyewear; the female body; the Plus-tier model.

**Next fixes before any batch:** a generation copy of each base body with key-coloured underwear (identical otherwise) so dark garments cut cleanly, or native transparent output; take skin statistics from the edited image when cutting; then a three-item stacking test (top, bottoms, shoes).

**Follow-up result and change of method (2026-11-28).** The owner asked the model, in the same chat, to remove the man and background and keep only the hoodie in place on a transparent canvas. **It failed:** the model produced a symmetric front-on product shot on white, re-posed and re-sized. Together with the owner's first attempt this shows a consistent behaviour: **asked for a garment with no body, this model draws a catalogue product shot.** Asked to edit a picture that contains a body, it holds position to the pixel. The owner's objections stand: the agent's difference cutter is the wrong way round, and the job should take one generation.

**Green-screen method (one generation, no cutting skill needed): built, model step untested.**
- `tools/make_key_base.py` makes a green-screen copy of each base body: same outline, pose and shading, body in saturated green, background flat pale green. Files: `prototype/chatgpt_test/green_jason_1024x1536.png`, `green_lucia_1024x1536.png`.
- The model is asked only for what it already does well: *dress the figure in this picture, change nothing else* (`prototype/chatgpt_test/PROMPT_green.txt`).
- `tools/key_cut.py` then removes everything that is still green or unchanged from the green base. No black-on-black problem, no skin to confuse with fabric, openings (neck, cuffs, hem) come out empty.
- **Checked:** on five simulated inputs (existing layers pasted on the green body, with tone shift and noise added) the recovered layer matched the true layer 99.4–99.8%.
- **Not checked:** whether the model keeps the mannequin green, keeps position as it did with the realistic body, renders fabric without a green cast, and stays faithful to prints. Green or mint areas in a garment's print can be mistaken for the screen; the key colour should then be chosen per item (a second base in another colour).
- Display is unchanged: layers are shown on the realistic base body, which shares the mannequin's outline.

**Green-screen test result (2026-11-28, free tier), the one-generation method works on this item. [verified]** Files in `prototype/chatgpt_test/`: `green_result_hoodie.png` (model output), `green_result_hoodie_layer.png` (after `tools/key_cut.py`), `green_result_stacked.png`, `green_result_check.png`.
- The model kept the mannequin green and the background pale green, and dressed it. The graphic survived, including its mint-green part.
- `key_cut.py` produced a complete, clean layer: intact hem and pocket, empty neck opening and cuffs. Stacked on the realistic base it sits correctly at neck, shoulders, cuffs and hem, and is visually equivalent to the model's own dressed render of the realistic body.
- The model redrew the mannequin more freely than it redrew the realistic body: head about 6 px left and 10 px up and slightly larger, hands reshaped, legs smoothed (outline overlap ~91%). The garment still fits the realistic body; watch this on head and hand items.

**Owner's correction (2026-11-28): the prompt must be generic.** Both prompts so far named the garment ("hoodie", its pocket, drawstrings), so they did not test a batch workflow. Replaced by `prototype/chatgpt_test/PROMPT_generic.txt`, which names no item and no category: it refers only to "the item image 2 is centred on". A batch may add one automatic line from the catalogue (the item's category) if the fully generic wording picks the wrong item in busy screenshots. **Untested.** The most informative next single generation is the generic prompt on a different kind of item (for example the owner's balaclava screenshot), which tests generic wording and a head item at once. The agent does not ask the owner to spend generations without saying what each one settles.

**Gates before paying:** (1) run the fixed-body edit test on the free tier (three images); (2) if it passes, buy one month, run a 200-item pilot in the first two days to measure real daily throughput and reject rate; (3) continue only if the projection fits two months.


---

## 21. Reset and new direction (2026-11-28)

**Owner's decision (D12):** scrap the approach so far and rethink from the end goal, with the agent free to choose. The owner states they will be able to obtain the gtafits item renders themselves. Sections 5, 13, 17 and the generation plans in 19-20 are superseded by this section; their findings remain valid as evidence.

**What the evidence says.** Every route tried so far manufactures a new picture of each item (one AI generation per item per character, about 4,650 in all), then fights alignment, cutting, daily caps and review time. But the renders already *are* pictures of each item on the game's body, in one stance (§16): the only thing missing is where each one goes on a shared canvas.

**Proposed direction: a mannequin builder made from the game's own renders. No per-item AI.**
- Each character gets an original, neutral shop-style mannequin (not the character's likeness) in the pose the renders were drawn in.
- Each render is placed on that canvas by a stored scale and offset. Colourways of one garment share an identical outline, so placement is solved once per outline and reused; outlines are grouped automatically by comparing alpha masks.
- Placement is estimated automatically (stance and width rules as in §16, plus fitting the outline to the mannequin's body region) and corrected where needed in a small internal calibration page. That is the owner's or agent's one-off work, not a drag tool for visitors.
- Clothing and headwear go on the mannequin. Small accessories that the game renders as product shots (watches, rings, necklaces, some eyewear) are shown in a tray beside it, as in a fashion flat-lay, rather than forced onto the body.
- The page also carries what gtafits has and site 1 lacks in bulk: every item, with store and price, an outfit total and a shareable link.

**Why this is the better trade.** Generation cost: none. Daily caps: none. Coverage: every render supplied, on day one. Fidelity: pixel-exact prints. Deterministic and instant. **What is given up:** the natural-pose, photoreal person of site 1; the result looks like the game's own outfit previews on a mannequin.

**Optional later, not part of the build:** a realistic render of a finished outfit, produced per outfit (not per item) from the assembled mannequin image, either by the owner for featured outfits or by visitors in their own image tool.

**Unproven, to be settled by a one-day spike on about 40 full-size renders:** that placement by rule looks right across tops, bottoms, shoes, dresses, jackets and headwear; how much camera angle varies between renders; how the look reads at full resolution (the only test so far used three items at 133 px).


---

## 22. Item renders in the project (2026-11-28)

The owner supplied every clothing render. They now live in `assets/items/` (see `CLAUDE.md` for the layout); the original dump folder was renamed and restructured at the owner's request, and its spreadsheet was replaced by `catalog.json` / `catalog.csv` (same rows, without the download-address column). **[verified]**

- **4,215 items**, each a **256×256** transparent WebP. This is the smaller of the two sizes the renders exist in; a 512 px set would be sharper on a large figure.
- By wearer: Lucia only 1,946 · Jason only 1,776 · both 493. So Lucia can wear 2,439 and Jason 2,269.
- By category: tops 1,654 · accessories 808 · footwear 783 · bottoms 775 · one-pieces 145 · other 50 (46 full outfits, 4 body armour). 257 types.
- **1,658 distinct garments** once colourways are merged (same item name, same wearer). Placement only has to be solved per garment, not per file.
- Not included, per D10: hair, makeup, tattoos, piercings, grillz. Also not included: prices and store locations.


---

## 23. Mannequin proof of concept (2026-11-28)

Built to show the direction in §21 before more time is spent. **[verified in the browser]**

- Page: `prototype/mannequin/index.html` (run the `prototype` server, open `/mannequin/`). Click to wear or remove; one item per slot; a one-piece replaces top and bottom but keeps a jacket; accessories go in a tray. Five preset looks. Preview of all looks: `prototype/mannequin/looks_preview.png`.
- 28 of Lucia's 2,439 items: 6 tops, 3 jackets, 6 bottoms, 3 one-pieces, 4 footwear, 3 headwear, 3 tray accessories. All are the supplied renders; nothing is AI-generated.
- Mannequin: an original neutral figure built by `tools/poc_place.py` from the outlines of skin-tight renders (a full-body suit for torso and legs, a long-sleeve top for the arms, socks for the feet) plus a drawn head, neck and hands. It is a rough placeholder.
- Placement (`tools/poc_place.py`, inputs `prototype/mannequin/items.json`): rules by kind. Tops, jackets and one-pieces are sized from the width of the torso part of the garment and hung from the shoulder line; trousers from waist-to-ankle height, with width from the gap between the hems; shorts and skirts from the waistband; shoes from the gap between the pair; caps and masks from head width. Each kind has a fit factor set by eye.

**What it showed**
- The approach produces a readable outfit on a figure, with exact prints, instantly, from the renders alone.
- 18 of 25 placed items were right on the first pass with the starting fit factors; 7 were adjusted after one look (three jackets, two hooded tops' or shorts'/skirt's size, and one pair of baggy jeans that also needed widening and a sideways nudge).
- **The camera angle is not the same for every render.** The baggy jeans are drawn more side-on than the other trousers and the body, so they come out narrow and off-centre until stretched. A per-garment horizontal stretch hides it, but it is a real limit of this approach and will recur.
- Renders show their own insides (the back of a collar, the inside of a waistband). Without a body in front they read as open garments; visible on shorts, skirts and wide necklines.
- Full-length items are enlarged about 2x from 256 px and look soft. Small items are fine.
- The mannequin's look decides how good the page feels, and the placeholder is not good enough for a finished product.

**Not done:** Jason; the other 2,411 Lucia items; automatic grouping of colourways; a calibration page; prices and stores.


---

## 24. Fitted AI layers within £40: researched plan (2026-11-28)

**Owner's decision (D13):** the mannequin proof of concept (§23) is rejected ("horrible"). The product must look polished and professional with a true outfit-builder feel. AI-made fitted layers are accepted as the way. **Hard ceiling £40 for the whole build, with a free test first** that shows the result that would be paid for. §21 and §23 are superseded.

### Engine: research findings

| Route | Cost for the whole catalogue | Free test | Status |
|---|---|---|---|
| **Cloudflare Workers AI, FLUX.2 klein 4B** | about £10–16 in usage, plus a paid Workers plan (about $5/month: verify) | **10,000 units a day free ≈ 50 images a day**, by API | Prices **[verified on Cloudflare's pricing page]**; image-input call format and output quality on our task **untested** |
| ChatGPT Plus + Codex | £20 per month, one to two months | 2–3 images a day | Quality proven on one item (§20); daily cap undocumented |
| FLUX.2 klein 9B on Cloudflare | about £90 | 7 images a day | Over budget |
| Google image models by API | about £75+ | No free image tier on the API | Over budget |
| Aggregator "free" models |: | No free image model exists there | Ruled out |

Cloudflare rates: $0.011 per 1,000 units; klein 4B costs 5.37 units per 512×512 input tile and 26.05 per 512×512 output tile. One 1024×1536 result from a 1024×1536 base plus one item image ≈ 194 units ≈ **$0.0021**. klein 4B is the model that kept the body pixel-stable in §15.

**Workload:** Lucia can wear 2,439 items and Jason 2,269 → **4,708 layers**. With a quarter redone ≈ 5,900 generations ≈ $13. Generating every item twice and keeping the better ≈ $20.

### Method (carried over, because it worked)

The green-screen method of §20: the model dresses a green copy of the figure in one generation; `tools/key_cut.py` removes the green and leaves a fitted transparent layer; layers are shown on the realistic figure. Automatic checks on every result (figure drift against the base, layer inside its slot's region) decide accept or regenerate.

### Layering model

Order, back to front, following the game's slots (§4.2): figure · socks · shoes · bottoms · one-piece · inner top (tees, tanks, corsets) · shirt · hoodie/sweatshirt · jacket · neckwear · mask · eyewear · headwear · wrist.

- **Tops sit over bottoms**; trousers sit over shoes. The game has no tuck toggle.
- **Inner layers are trimmed to the outer layer.** When a jacket or hoodie is worn, layers beneath it are masked to that garment's filled outline at the arms and sides, so bulky sleeves cannot poke out; they still show through the front opening and below a cropped hem. The outline mask is computed once per layer.
- **Footwear replaces the feet.** Shoe layers are made on the realistic figure and keep everything below the ankle (shoe plus any visible skin), and the figure's own feet are hidden when footwear is on. This is what lets sandals and heels show skin correctly.
- **A one-piece** replaces bottoms and inner tops but keeps a jacket. Hat and mask can be worn together.
- **Colourways keep one shape.** The first colourway of a garment is generated normally; the others are generated with that result as an extra reference, so changing colour does not make the garment jump.
- **Depth:** a soft contact shadow under each upper layer.
- Out of scope for the first version: wear styles (open/closed, hood up), rings and earrings.

### Figures

Two original figures (a woman and a man), not likenesses of the game's characters: relaxed stance with arms slightly away from the body, flat feet, short or tied-back hair so hats and hoods sit cleanly, plain muted basics. 1024×1536. Fixed before any layer is made.

### Inputs

The supplied renders are 256 px; small prints are only a few dozen pixels across at that size and the model will guess at them. The 512 px versions should be used for the paid run.

### Stages and gates

1. **Free test (£0):** with a free Cloudflare account and API token, about 50 generations a day. Day one: both figures and about 22 layers each, covering every slot and the hard layering cases (tee under an open jacket, hoodie under a jacket, dress with jacket, boots with jeans, sandals, cap with mask). Built into a finished-looking builder page. This is the result that would be paid for.
2. **Decision:** if print fidelity is not good enough, compare three of the same items through ChatGPT's free tier and choose between Cloudflare (about £15–20 all in) and one month of Plus (£20).
3. **Paid run:** whole catalogue, automatic checks, a review page for the rejects.
4. **Site:** builder page with search, saved outfits and share links; static hosting.


---

## 25. Cloudflare engine test: failed on quality (2026-11-28)

The owner supplied a free Cloudflare account ID and API token (in `.env` as `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`). Client: `tools/cf_gen.py`. Eight generations run, about 1,600 of the day's 10,000 free units. Figures: `prototype/cloudflare_test/`. **[verified]**

**Works:** the token; the call format (multipart fields `prompt`, `width`, `height`, `input_image_0`, `input_image_1`); 1024x1536 output in 4-7 seconds; cost as in §24.

**Fails:**
- **Green-screen method:** the model redraws the green mannequin in a different stance and bleeds green into the clothing. Blue jeans came out pale green and were mostly removed with the screen; a burgundy jacket came out brown with a green collar and cuffs.
- **Realistic figure, two input images:** the face, build and stance are redrawn on every call; feet and knees move 10-15 px. Colours are not held: the burgundy jacket came out brown, light-blue jeans came out grey and slim-cut. A T-shirt print was approximated, not copied.
- **Realistic figure, one image plus a text description:** legs still moved about 18 px, so the second image is not the cause.
- At 672x1024 the movement was smaller (3-7 px) but still not the near-pixel stability seen on the public demo in §15.

**Conclusion:** FLUX.2 klein 4B as hosted here does not hold the figure or the item's colours well enough for fitted layers. Not explored: step count, guidance or seed settings, which the hosted endpoint does not document. **The only engine that has passed both tests is ChatGPT's image model** (§20: figure held to 1 px, colours and print kept, green-screen clean), which costs £20 for one month of Plus and so still fits D13's £40 ceiling. Its free tier allows a few images a day.

**Base figures:** `prototype/BASE_FIGURE_PROMPT.txt` is the specification any base figure must meet (canvas, framing, pose with arms clear of the torso, flat feet, hair close to the head, skin-tone basics, flat grey background, even light). It describes a generic figure and does not name or describe the game's characters; base images of those characters, if wanted, are produced by the owner.


---

## 26. Stricter clothing prompt on the owner's two figures (2026-11-28)

The owner supplied two base figures made to `prototype/BASE_FIGURE_PROMPT.txt` (now `prototype/figures/jason.png`, `prototype/figures/lucia.png`, 1024x1536) and asked for the clothing prompt to stay true to perceived fit, texture and material, because the model was "imagining" generic garments. **[verified]**

**Prompt:** `prototype/CLOTHING_PROMPT.txt`. Three explicit fidelity rules (fit and cut; material and texture; colour and details), an instruction not to swap the item for a typical garment of its kind, and the item's own name and type filled in automatically from the catalogue (the name carries colour and material words such as "Burgundy Suede" or "Light Faded Indigo").

**Run:** Cloudflare FLUX.2 klein 4B, three items per figure, realistic figure plus item render. Figures: `prototype/cloudflare_test/new_prompt_jason.png`, `new_prompt_lucia.png`. About 3,100 of the day's 10,000 free units used in total.

**Clothing fidelity improved markedly.**
- Burgundy suede bomber: now burgundy suede with dark collar and ribbed hem (was brown with a different collar).
- Men's light-wash jeans: now light blue denim (was grey). Still wrong in cut: tapered instead of regular, and the distressing is missing.
- Faded-red crop top: correct colour, cropped length and chest lettering.
- Varsity jacket: navy body, white sleeves, red bands; chest letters approximated.
- Baggy cargo jeans: baggy, with cargo pockets, mid-blue.
- Graphic T-shirt: lettering right, picture approximated.

**The figure is still redrawn on every call.** Faces and builds differ between results; heads move 2-8 px and feet 10-24 px; once the base shorts changed colour. Layers cut from these would not line up on the base figure.

**Conclusion:** the owner's prompt direction is right and is kept for any engine. The remaining blocker on this engine is holding the figure still, which no prompt wording has fixed. ChatGPT's model remains the only one shown to hold a figure to the pixel (§20).


---

## 27. Layers on this engine: cutting from the real figure vs green screen (2026-11-28)

The owner asked for a proof of concept built from layers, and pointed out that results were losing item details (the belt and chain on the baggy cargo jeans). Two cutting methods were run on Cloudflare FLUX.2 klein 4B. Figures in `prototype/cloudflare_test/`. About 4,100 of the day's 10,000 free units used. **[verified]**

**A. Cut the clothing off the realistic figure** (`tools/layer_from_result.py`: realign the result to the base by body outline, then keep pixels that are neither background nor skin). `cut_from_real_figure_failed.png`. **Not usable.** Faded denim reads as skin and leaves large holes; skin patches stay in tops; one result realigned wrongly; the model changed the base shorts' colour and that came through. The owner called this a mess and asked why the green screen was not being used.

**B. Green screen with the strict prompt** (`prototype/CLOTHING_PROMPT_GREEN.txt` + `tools/key_cut.py`). `green_strict_raw.png`, `green_strict_stacked.png`. Much better than the first green test in §25, which used the loose prompt:
- The mannequin stays green and roughly in place.
- **Cuts are clean:** whole garments, no holes, no skin patches; jeans and jackets stack correctly.
- **Details return:** the baggy cargo jeans now have their belt, hip chain and cargo pocket; the men's jeans have their belt and distressing.
- **Remaining defect 1: green leaks into colours.** The bomber's collar and hem ribbing came out dark green; the navy varsity jacket came out teal with brownish bands; the men's jeans carry a green cast. Thin pale halos at some edges.
- **Remaining defect 2, the service rejects some results.** Two of six (a T-shirt and a crop top) failed with "Your output has been flagged". Not worked around.
- The demo figures' black basics show at the waist under low-rise jeans; the skin-tone basics of `prototype/BASE_FIGURE_PROMPT.txt` avoid that.

**State of play:** the green-screen method is the right cut (the owner's point) and the strict prompt is the right prompt. On this engine the screen colour contaminates the clothing and some items are refused. ChatGPT's model showed neither problem on the one item tested (§20). Untried here: a different screen colour, or a neutral grey mannequin.


---

## 28. ChatGPT produces a ready fitted layer directly (2026-11-28)

**Engine comparison, same mannequin plate, item image and prompt** (`prototype/chatgpt_compare/`): for Lucia's baggy cargo jeans, ChatGPT's model reproduced the wide baggy leg, three stacked cargo pockets per side, the speckled wash, belt and hip chain, and kept the grey mannequin in place. Cloudflare's model kept only the belt and chain on a generic straight leg (`my_jeans_result.png`). The owner's image of the ChatGPT result was pasted in chat and is not on disk.

**Direct layer test** (`test_this.png` in the project root, overlay in `prototype/chatgpt_compare/test_this_overlay.png`). In the same chat the owner then asked: keep the exact image dimensions and remove everything but the jeans, leaving a transparent layer that fits the mannequin. **[verified]**
- The file is a real transparent PNG: 84.2% fully transparent, 15.2% opaque, 0.5% soft edge.
- Size 1024x1535, one pixel shorter than the 1024x1536 plate.
- **Placed exactly as delivered, with no scaling, moving or cutting, it fits the figure:** waistband at the hips, 93.6% of the leg area covered, legs 10-57 px wider than the body toward the hem as a baggy cut should be, hems at the ankles.
- Belt, chain and pockets intact. A faint pale outline is visible against a dark background.

**What this changes.** On ChatGPT the model can deliver the finished layer itself, so the cutting tools (`key_grow.py` and the others) are not needed there; they remain only as checks. This contradicts the earlier failure in §20, where asking for a layer produced a re-posed product shot. The differences this time: the picture being edited was the grey mannequin, not a realistic person, and the request spelled out same size, same position and transparent everywhere else.

**Open:** it took two generations (dress the mannequin, then strip to the layer); whether one request can do both is untested. Tested on one item only. Daily volume and the 300-a-day figure are as in §20.

**Also done:** the owner supplied the 512 px renders; all 4,215 were verified (512x512, same IDs) and replaced the 256 px files in `assets/items/`. A small builder page (`prototype/builder/`) holds about six Cloudflare-made layers per figure; it is superseded in quality by the ChatGPT result above.


**Hip-fit check (owner: "the hip fit looks off").** `original.png` (ChatGPT's dressed mannequin) and `test_this.png` (the stripped layer) are both in the project root; picture in `prototype/chatgpt_compare/hip_check.png`. **[verified]**
- **The strip step did not change the jeans.** Same width (421 px), outlines overlap 96.2%, and edges match to within 0-3 px from waistband to knee. The only loss is about 16 px of hem at the bottom.
- **The misfit comes from the first image.** ChatGPT redrew the mannequin slimmer than the one supplied: its waist and arms sit inside Lucia's real outline, and its hands are in different places. The jeans were fitted to that slimmer mannequin.
- **On Lucia's real outline** the jeans overhang her body by 16 px on each side at the waistband, but by the lower hip the overhang is 11 px on the left and only 1 px on the right. So the jeans sit roughly 5 px left of centre and are too narrow through her right hip, where a baggy cut should stand off.
- **Causes to address:** the supplied mannequin is a soft, blurry silhouette that invites redrawing; the prompt's "keep the mannequin's shape" was not fully obeyed. **Fixes to try:** a crisper, more solid mannequin plate; stronger wording that the mannequin's outline must not be slimmed; an automatic check of the mannequin's outline in every result, rejecting those that drift; a small sideways correction from the measured offset.


**Correction to the hip-fit check (owner's observation, 2026-11-28).** The owner pointed out that in `original.png` the jeans sit flush on the mannequin's waist, while on the supplied mannequin and on Lucia the waistband stands off. Measured just above the waistband (`prototype/chatgpt_compare/two_mannequins.png`): the mannequin ChatGPT drew is 41 px narrower than the supplied one at the ribcage but **23 px wider right above the waistband** (216 px against 193 px). The waistband is 233 px wide; the supplied mannequin and Lucia are 200 px wide there. So the earlier description "ChatGPT redrew the mannequin slimmer" was wrong at the waist: it narrowed the ribcage and **widened the waist and hips to meet the jeans**, then fitted the jeans snugly to that. The jeans themselves were not altered afterwards; the layer is ChatGPT's own file placed unchanged. The two mannequin shapes are: the one supplied (Lucia's true outline) and the one the model redrew.

Earlier evidence to use: ChatGPT held a *realistic* figure to within 1 px when dressing it (§20), and it kept position when stripping to a layer here. It is the soft grey mannequin that it reshapes. **Next test:** the same two steps with the realistic figure as image 1 instead of the grey mannequin.


**One-request layer attempt (`gpt_result.png` in the project root; overlay `prototype/chatgpt_compare/gpt_result_overlay.png`).** The first one-request prompt was answered with code instead of image generation; after adding an explicit instruction to use the image model and not code, the model generated the layer. **[verified]**
- Correct: real transparent layer at 1024x1536; the jeans are redrawn faithfully (baggy leg, three stacked pockets per side, speckled wash, belt, chain).
- **Wrong size and position.** Against the fitted two-step layer it is 1.23x as wide and 1.13x as tall; the waistband is 228 px too high (on her ribcage) and the hems stop 166 px above her feet.
- **Cause:** with no mannequin in the output there is nothing to anchor the item to, so the model frames it to suit the canvas. Instructions about position given only in words did not hold.
- **Rework (`prototype/chatgpt_compare/PROMPT_ONESHOT.txt`):** one generation that returns the mannequin wearing the item, mannequin and backdrop unchanged, with explicit wording that the mannequin must not be reshaped to meet the clothing and that a gap is correct where the item is wider than the body. The mannequin and backdrop are then removed locally with `tools/key_grow.py`, at no generation cost. Untested.


**Third attempt (`next_test.png` in the project root): one generation with the mannequin kept in the picture, stripped locally.** Overlays: `prototype/chatgpt_compare/next_test_overlay.png`, `next_test_hips.png`; stripped layer `next_test_layer.png`. **[verified]**
- **The mannequin held its shape.** Just above the waistband it is 3-11 px narrower than the supplied one (it had been 23 px wider); head top and feet are within 1-2 px; whole-figure outline match 94.6%.
- **Position and scale are right**, and `tools/key_grow.py` stripped the mannequin and backdrop cleanly with no extra generation.
- **The stand-off at the waist is gone**: the waistband is flush with her outline.
- **Over-corrected.** Through the hips the jeans are now 6-16 px *inside* her outline on each side, and the waistband sits about 66 px lower than in the earlier result, so her base shorts show above the band and down both hips. Cause: the prompt said the waistband must be "no wider than the body" and that trousers sit "at the mannequin's hips"; the model obeyed both literally.
- **Prompt change (`PROMPT_ONESHOT.txt`):** the item's edge must be on or outside the mannequin's outline at every height, touching it where the item grips and standing away where it is loose; the waistband keeps the rise shown in the item image.
- **Base-figure note:** low-rise bottoms will show the figure's shorts unless the base basics are cut lower or a cover rule is added (the reference site uses skin-coloured patches for this).


**Fourth attempt (`next_test_2.png`): adjusted coverage wording.** Overlays `prototype/chatgpt_compare/next_test_2_overlay.png`, `next_test_2_hips.png`; layer `next_test_2_layer.png`; check tool `tools/check_fit.py`. **[verified]**

| Attempt | Item edge vs her hips (per side) | Waistband top | Width | Leg coverage |
|---|---|---|---|---|
| Two-step (`test_this.png`) | up to 14 px outside | y 575 | 421 px | 89.9% |
| One generation, v1 (`next_test.png`) | 7-18 px inside | y 641 | 371 px | 89.9% |
| One generation, v2 (`next_test_2.png`) | **1-7 px inside (near flush)** | y 634 | 403 px | **93.8%** |

- The mannequin held again (5-9 px narrower just above the item; head and feet within 1 px). Canvas came back at the full 1024x1536.
- Through the hips the jeans now follow her outline: no stand-off and no strip of her shorts down the sides.
- **Still off:** the waistband stays about 60 px lower than in the first result despite the instruction to keep the item's rise, so the top of her shorts shows above the belt. Partly a base-figure matter (see the note above).
- **Status:** this prompt (`PROMPT_ONESHOT.txt`) plus local stripping is the best method so far for bottoms: one generation per item, fitted to the figure. Tested on one item on one figure. Next: other kinds of item (top, jacket, shoes, hat), Jason, and the base shorts showing above low waistbands.


**Top test with the same prompt (`top_test.png`, Anna Rex Crop Top on the light Lucia mannequin).** Files in `prototype/chatgpt_compare/top_test/`. Reusable prompt template: `prototype/CLOTHING_PROMPT_CHATGPT.txt` (item name and type are filled in from the catalogue). **[verified]**
- **Mannequin held better than in the jeans runs:** every measured row below the top is within 1-6 px of the supplied mannequin; whole-figure outline match 97.5%; neck within 1-2 px; head and feet within 1-2 px.
- **The top fits her:** on the shoulders and sleeves it is 2-14 px outside her outline, from ribs to hem within 2-9 px; neckline at her neck; hem above the navel (cropped stayed cropped); her own bandeau is fully covered. Lettering and monogram intact.
- **First two-layer outfit from this method** (`outfit_on_lucia.png`): the top plus the jeans from the previous test, each made in one generation and stripped locally. They stack without adjustment, with a 63 px bare midriff between hem and waistband.
- **Edge fix:** the strip step left a thin pale line on necklines and hems (pixels blended with the light mannequin). `tools/clean_edge.py` recolours the outer 4 px of a layer from the pixels just inside; applied to both layers, the line is gone (`edge_before_after.png`).
- Canvas came back 1024x1535 again; the tools pad it.
- **Method as it stands, per item:** light or dark mannequin plate + item image + `CLOTHING_PROMPT_CHATGPT.txt` -> one generation -> `tools/check_fit.py` (strips with `key_grow.py` and measures) -> `tools/clean_edge.py`. Proven on one bottom and one top on Lucia. Untested: jackets, shoes, headwear, Jason, and volume.


**Jacket test with the same prompt (`jacket_test.png`, Flying Bravo Baseball Jacket on the mid-grey Lucia mannequin).** Files in `prototype/chatgpt_compare/jacket_test/`. The template now takes the mannequin's shade as a field and has one added line: worn the way the item image shows it (open stays open, closed stays closed, hood down stays down). **[verified]**
- **Mannequin held to 0-4 px everywhere measured**; head and feet exact. The mid-grey shade came back as supplied (tone 126).
- **The jacket fits her:** on the shoulders, sleeves to the wrists with her hands emerging at the cuffs, hem at the waist. White sleeves separated cleanly from the mid-grey mannequin. Chest lettering, sleeve patch, pocket welts and striped collar, cuffs and hem are all present.
- **Three-layer outfit** (`outfit_on_lucia.png`: jeans + crop top + jacket, each one generation): stacks with no adjustment. Only 0.8% of the top's pixels fall outside the jacket, at the neckline where it should show; no sleeve pokes out. The trimming rule planned in §24 was not needed for this combination (a slim top under a roomier jacket); a bulky layer under a slim one is still untested.
- Minor: a one-to-two pixel line of her shoulder shows along the top of one sleeve; the jeans' hip issue is as before.
- **Proven so far on Lucia with one prompt:** a bottom, a top and a jacket. Untested: shoes, headwear, one-pieces, Jason, and running in volume.


---

## 29. One mannequin per character (2026-11-28)

**Owner's decision (D14):** the process is meant to be automated and handed to ChatGPT Codex in bulk, so the inputs must not vary by item. The earlier kits used light, mid and dark mannequins chosen per item; that is dropped.

- **Standard inputs:** one mannequin image per character, `prototype/mannequins/lucia.png` and `prototype/mannequins/jason.png` (mid grey, on pale green), and one prompt, `prototype/CLOTHING_PROMPT_CHATGPT.txt`, which is the same text for every item and both characters, with nothing filled in. The only input that differs per item is the item's picture. `tools/make_kit.py` now writes only that picture.
- **Why mid grey:** it contrasts with white, black and coloured clothing alike. It is the shade used in the jacket test (navy body, white sleeves), where the mannequin held to 0-4 px and both colours separated cleanly. The light shade was used for the jeans and top tests; the dark shade has never been run through ChatGPT.
- **Why shades were varied before:** the local strip step tells clothing from mannequin partly by tone, so white on a light mannequin or black on a dark one was hard to separate. That was a workaround in the agent's tooling, not something the generation needs.
- **Remaining risk:** clothing that is itself neutral mid grey. In a sample of 703 items, 5.4% are mostly neutral mid grey, largely sunglasses lenses and silver frames. The strip follows edges as well as tone, so these may still separate; untested. If they do not, the fallback is to have ChatGPT strip that minority itself in a second request, not to add mannequins.
- **Shape of the bulk run:** a jobs file made by script, one line per item with the character's mannequin and the item image, all sent with the same prompt file; Codex loops over it with its image tool and saves each result under the item's ID; the agent's tools then check, strip and clean every result and list the rejects for another pass.
- **No item wording in the prompt (owner, same day):** the prompt had still carried the item's name and type on one line, which made it a different prompt per item. That line is now just "Image 2 is a reference picture of one clothing item on a white background." The jeans, top and jacket tests all ran with the name in the prompt, so the name-free prompt is untested; the shoes and cap tests are its first run. If the model misplaces an item without being told what it is, the fix must be wording that applies to every item, never a per-item fill-in.

---

## 30. ChatGPT refused the shoes result (2026-11-28)

First run of the name-free prompt on the standard mid-grey Lucia mannequin, item "Eris Rook 1 High Basics (Aquamarine & Fuchsia)". ChatGPT answered: "the image we created may violate our content policies". The check ran on the picture it generated, not on the request.

- **Likely cause (not proven):** the mannequin is a smooth, shaded, bare body shape. Jeans, a top or a jacket cover a large part of it; shoes cover almost none, so the result is a bare body shape in trainers. The Cloudflare engine also refused a pair of trainers on the mid-grey mannequin (§27 run log) and passed another pair on the dark one, so the check is not consistent from run to run.
- **Not known:** whether a second try passes, whether the cap (same bare mannequin) passes, and whether a refused picture counts against the daily image allowance.
- **Rule for the bulk run:** a refusal is logged against the item and retried once; items refused twice go on a reject list. No item-specific wording is added to get an item through.
- **If refusals repeat on small items (shoes, headwear, eyewear, jewellery):** change the one mannequin for every item so it reads as a dressed shop dummy (plain grey fitted shorts and top drawn onto it), and re-run one earlier test to confirm fit is unchanged. Still one mannequin per character and one prompt.

### 30.1 Follow-up the same day

- **Shoes refused again** in a new chat with the same inputs. Two refusals out of two for "Eris Rook 1 High Basics (Aquamarine & Fuchsia)".
- **Cap passed** on the same bare mannequin with the same name-free prompt ("Always Late Cap (Deep Red)", `prototype/chatgpt_compare/cap_test/`). So a bare mannequin on its own does not cause a refusal, and the dressed-dummy change in §30 is on hold.
- **Cap result:** mannequin body unchanged (0 px shift); lettering and colour kept; the cap sits on the head at the right size and position when put on Lucia (`cap_on_lucia.png`, `cap_compare.png`). First item made with the name-free prompt, so placing an item without being told what it is works for headwear. Two defects: ChatGPT redrew the mannequin's head as bald (the standard mannequin's head outline includes Lucia's hair), which does not matter for the layer because the head is stripped; and the cut under the brim is stair-stepped and leaves a small dark blob at the back strap, which is the local strip step's fault and is to be fixed there.
- **Open question:** whether the refusal is about footwear on this mannequin in general or about this shoe's design. The other shoe refused earlier by the Cloudflare engine was also an "Eris Rook 1 High". The catalogue has 783 footwear rows, 205 of them Eris-branded, 51 of them Rook 1 High.
- **Next test:** "Ankle Work Boots (Brown)" on the same mannequin with the same prompt (`prototype/chatgpt_compare/boots_test/boots_2_item.png`). Passes: the refusal is tied to that sneaker design and such items go on the reject list. Refused: footwear on the bare mannequin is the trigger and the mannequin is changed for every item as in §30.
- **Noticed:** footwear renders include a white ankle stub above each shoe. The model may draw it as a white sock. To be checked on the first footwear result.

### 30.2 Boots result, and footwear without the image model (2026-11-28)

- **Boots passed the content check but the result is unusable.** ChatGPT replaced the mannequin with a different one: head top 50 px lower, feet 85 px higher, lower legs 30-50 px narrower, different arms and hands. It also drew the white ankle piece from the item picture as white socks. Result kept at `prototype/chatgpt_compare/boots_test/boots_result.png`.
- **Footwear through ChatGPT is 0 for 3:** two refusals (sneakers) and one redrawn mannequin (boots). Tops, bottoms, a jacket and a cap all kept the mannequin. Working assumption, not proven: when asked for footwear the model redraws the whole body, and that redrawn bare body is what the content check refused on the sneakers.
- **Alternative tested: place the item picture directly on the feet, no image model** (`tools/place_shoes.py`). Footwear is rigid, and in a sample of 60 footwear pictures the pair is always drawn at the same scale and the same left-right position, centred vertically. So one fixed placement per character works for every item: each shoe is scaled to 0.78 and set so its sole meets the figure's foot and its opening meets the leg. The figure's bare feet are hidden while footwear is worn.
- **Result on Lucia** (`prototype/chatgpt_compare/shoes_noai/four_shoes.png`, `full_outfit_on_lucia.png`): boots, coloured high tops, white high tops and grey low tops all sit at a believable size and position, with the item's exact colours and details. With jeans, top, jacket and cap it makes the first complete five-item outfit.
- **Defects still open:** the white sock or ankle piece in the picture is kept, and its flat top shows as a rim around the leg; removing it by colour destroys white and pale grey shoes, so it needs a cut by shape. Sandals, flip flops and heels, where the bare foot must show, are untested. Knee-high boots are drawn at a different size in the sample and are untested. Jason is untested.
- **Effect on the plan if this holds:** footwear is 783 of 4,215 catalogue rows, so about a fifth of the image-model work, and the category with the refusals, drops out of the ChatGPT run.

### 30.3 Sneakers passed with a fictional-brand note (2026-11-28)

- **Owner's finding:** the refused sneakers went through once a sentence was added at the end of the prompt saying the item is a virtual render of a fictional brand, not a real design. So the refusals were about the item looking like a real branded product, not about the bare mannequin. The guess in 30.2 that a redrawn bare body caused them was wrong.
- **Result** (`prototype/chatgpt_compare/shoes_test/`): mannequin kept (shift 1 px, leg widths within 2 px, head and feet in place). The shoes follow her foot angle, which the placed-picture method in 30.2 cannot do, and cover all but 387 of 13,948 bare-foot pixels; the figure's feet are hidden while footwear is worn, so those do not show. The model drew a short white sock above each shoe from the item picture's ankle piece.
- **Prompt change, for every item:** `prototype/CLOTHING_PROMPT_CHATGPT.txt` now ends with a note that image 2 is a render of a fictional item from a video game and that its brand, logo and lettering are invented and not a real-world brand or product. Still one prompt with nothing filled in. The note does not claim the picture is free of copyright, because the renders are game art; it states only what is true. This wording differs from the owner's sentence and is untested.
- **Footwear plan:** back to ChatGPT with the one prompt, since it now works and fits the pose better. `tools/place_shoes.py` stays as the fallback for items still refused. Not yet known: whether the note also stops the mannequin being redrawn, as happened on the boots run that did not have it.

---

## 31. Codex test folder and a new cut-out method (2026-11-28)

**Owner's decisions (D15):** the fit from ChatGPT is good; the local cut-out is not good enough and is replaced. ChatGPT Plus bought (£20 of the £40 budget). Codex is to do the generation and the background removal, first on one item, then on 10-20 varied items, from one sub-folder and one pasted prompt.

**Folder:** `codex_run/`, self-contained, opened directly in Codex.
- `AGENTS.md` - the fixed process and rules Codex follows. `START_HERE.txt` - the two messages the owner pastes (one item, then the rest).
- `jobs.csv` - 20 jobs: 12 for Lucia, 8 for Jason, covering jeans, T-shirt, crop top, hoodie, denim and bomber jackets, shirt, skirt, shorts, swim shorts, dress, sneakers, heels, boots, cap, beanie, sunglasses, watch. Chosen to include white, black, cream, mid-grey and fuchsia items.
- `prompts/1_dress.txt` - word-for-word copy of `prototype/CLOTHING_PROMPT_CHATGPT.txt`. `prompts/2_key.txt` - new.
- `tools/make_layer.py`: `tools/jobs.py`, `tools/sheet.py`, own `.venv` (numpy, pillow, scipy) so Codex installs nothing.

**Method, two pictures per item:**
1. *Dress* - mannequin + item picture + prompt 1, as before.
2. *Key* - the picture from step 1 + prompt 2: the model repaints everything that is not clothing (backdrop, mannequin, shadows) flat magenta and leaves the clothing untouched.
3. `make_layer.py` - the magenta picture only says where the item is. The item's pixels are taken from picture 1, so the second pass cannot blur lettering or detail. Within 6 px of the outline the edge is re-decided from picture 1's own colours, and the two pictures are aligned first, so a few pixels of drift in picture 2 do not matter. Output: 1024x1536 transparent PNG at `out/<character>/<item id>.png`, a four-panel preview, and a row in `report.csv` with OK / REVIEW / FAIL.

**Why this shape:** Codex's built-in image tool has no transparent-background setting (per copies of its image skill; OpenAI's own page not checked), so "ChatGPT removes the background" has to mean a flat key colour that is removed locally. Having the model say what is clothing replaces the tone-and-edge guessing in `tools/key_grow.py`, which is retired for this route.

**Tested / not tested:** the script was run on the five existing ChatGPT results with stand-in magenta pictures made from the old layers (outline wobbled 3.5 px, shifted 3 px): it recovered the shift exactly and the cap's stair-stepped brim came out smooth. No real magenta picture from the model has been seen. Unknown: whether Codex passes the prompts and reference images through unchanged, whether the model keeps the clothing in place in step 2, whether it returns 1024x1536, and how fast two images per item use up the Plus allowance (OpenAI's pricing page says image generation counts against the general Codex limit, several times faster than a normal turn).

**Cost note:** two images per item doubles the image count for the full run (about 9,400 for 4,708 layers). If step 2 proves reliable but the allowance is the limit, the cheaper variant to try is a single picture on a mannequin that is itself a flat key colour.

**First Codex run (2026-11-28):** made no pictures. `AGENTS.md` asked for a 1024x1536 size setting, Codex's built-in image tool has none, and the instructions told it to stop when a step could not be done as written. Fixed: the size request now lives only in the prompt text, Codex saves whatever size comes back, and `make_layer.py` resizes and flags only a wrong aspect ratio.

**Second Codex run (2026-11-28):** made no pictures. Codex read the note at the end of prompt 1 ("a virtual render of a fictional item from a video game ... reproduce it exactly as shown") and declined to recreate a video game asset. The owner then pasted the prompt and two images straight into Codex and it generated the sneakers picture without trouble. Owner's instruction: no wording anywhere that says the item is a video game asset, and simpler instructions. Done: the note now reads "any brand name, logo or lettering on the item is fictional. It is not a real-world brand or a real product."; `AGENTS.md` is cut to the three steps and a few notes; `START_HERE.txt` messages are one line each.

**Third Codex run and change of step 2 (2026-11-28):** with the simplified instructions Codex completed job 01 by the magenta route: the clothing did not move between the two pictures (0 px), and the cut was clean (kept in `codex_run/_magenta_run/`). Owner's decision: drop the magenta picture, because an item in the key colour would be cut away; have Codex remove the backdrop and mannequin itself and deliver the transparent PNG. In the owner's own trial that worked on the sneakers except that the socks were removed. Changes: step 2 in `AGENTS.md` now says to take away only the backdrop and the mannequin and keep everything that is not in the bare mannequin picture, naming socks and other small parts, and to choose a key colour absent from the item if one is used; `prompts/2_key.txt` and `tools/make_layer.py` are removed; `tools/check_layer.py` lines the delivered layer up with the worn picture, and flags a layer that is missing something the mannequin wears, still contains mannequin, was redrawn, or has no transparency. The checker was tried on made-up cases (shifted layer, socks cut off, nothing cut, head left in) and caught each; it has not seen a real Codex cut-out.

**Step 2 wording made generic (2026-11-28, owner):** the cut-out step must not name socks or any other kind of item. It now says: remove two things only, the green backdrop and the plain grey mannequin body; everything else in the picture stays, whatever it is and however many pieces; do not judge what belongs to the item; if in doubt, keep it. The checker no longer counts a redrawn mannequin (for example a head redrawn without hair) as missing clothing.

**Fourth Codex run (2026-11-28):** job 01 finished, but Codex cut the jeans out of the worn picture with its own code instead of using the image model (layer identical to the worn picture pixel for pixel; kept in `codex_run/_code_cut_run/`). Owner wants the removal done by image generation, as in the manual trial. Step 2 is now an image-generation step again with its own fixed prompt, `prompts/2_cutout.txt`: the model regenerates the picture with only the backdrop and the mannequin taken away, everything else kept in place, on a transparent background or, failing that, a flat colour of its own choosing that appears nowhere in what remains. Codex only turns that flat colour into transparency. `AGENTS.md` says not to cut the clothing out with code.

**Fifth Codex run: job 01 works end to end (2026-11-28).** Two image generations (dress, then cut-out with `prompts/2_cutout.txt`). The cut-out came back as a 1024x1536 PNG with real transparency. Measured against the worn picture: no shift (0, 0), left and right edges within 1 px, nothing missing, soft edge (about 8,000 partly transparent pixels) with no grey or green rim on dark or light backgrounds. The clothing is regenerated, not copied (mean colour difference 8.8 of 255 inside the item), with belt, chain, pockets and wash intact. On Lucia it reads as a finished layer. This is the first result where both fit and cut are good enough. Still one item only: 19 jobs untested, including white, grey, small and footwear items and all of Jason.
**Open idea (owner):** get the same transparent result from one generation instead of two, which would halve the image count for the full run. The earlier one-picture attempt (§28) came out 1.23x too wide and 228 px too high because nothing in the output anchored the size; any one-generation prompt has to be tested against this job 01 layer for position before it is trusted.

**One-generation trial on job 01 (2026-11-28).** Codex made `codex_run/work/01/one_shot.png` with a single image generation: a 1024x1536 PNG with real transparency and a clean soft edge. It is a separate drawing of the jeans, so it cannot match the two-step layer pixel for pixel; what was compared is how each sits on Lucia's outline.
- Waist (row 640): body 391-635, two-step 389-636, one-shot 384-635. Both grip the waist.
- Hips (row 760): body 358-670, two-step 354-670, one-shot 343-674. One-shot stands up to 15 px further out on the left.
- Height: one-shot waistband 17 px higher, hems 28 px lower (they pool over the feet); overall 419 x 888 px against 400 x 843.
- Body left uncovered between waist and ankle: 1,627 px two-step, 1,114 px one-shot, of 166,229.
Verdict: usable on this item and nowhere near the earlier one-picture failure (1.23x too wide, 228 px too high). It is looser and longer than the two-step result, within what a baggy cut allows. One item is not enough to drop the second generation: with no body in the picture nothing anchors the size, and small items (cap, sunglasses, watch, shoes) are where that is most likely to show. The prompt Codex used for the one-generation run was not saved in the folder.

---

## 32. First full Codex run of 20 items, and the changes after it (2026-11-28)

All 20 jobs ran by the two-generation route (results kept in `codex_run/_run1/`). No refusals. Every layer came back transparent, on the full canvas, in place (largest shift 1 px), with clean edges. Jeans, tee, crop top, hoodie, both jackets, shirt, skirt, shorts, swim shorts, dress, sneakers, boots, cap and sunglasses all read as wearable layers on the figures. Owner keeps two generations for now (D16).

**Defects found**
1. *Hidden parts invented in the cut-out pass.* Where the mannequin showed through or in front of the clothing, the model removed it and drew what would be behind: the inside back of the dress through its slit, the inside of the neckline on both T-shirts, a strap of inner collar across Jason's throat on the bomber jacket, the inside of trouser hems. On the figure these sit on top of the body.
2. *No room above the head.* Jason's head top was 24 px from the canvas edge (Lucia's 17). The slouch beanie was squashed down over his eyebrows.
3. *Shoulders evened out in the dress pass.* On Jason's T-shirt and Cuban shirt the model shaved 1,458 and 2,762 px off one shoulder of the mannequin to make it symmetrical, so his real shoulder shows as a strip of skin beside the garment. Smaller on Lucia (120-440 px).
4. *Clear material.* The acrylic heels came out as grey blocks: the mannequin seen through the clear part was kept as grey. Not fixed.
5. *Checker fault.* On the watch the checker "nudged" a correctly placed layer 13 px off the wrist because its match on a tiny item was poor.
6. Known and unchanged: the figures' base shorts and top show above low waistbands and under open or cropped tops.

**Changes**
- `prompts/2_cutout.txt`: wherever the mannequin or backdrop is visible the result is empty, with a sharp edge where the clothing's edge is; nothing is filled in and nothing hidden is drawn.
- `prompts/1_dress.txt` and `prototype/CLOTHING_PROMPT_CHATGPT.txt` (kept identical): the mannequin is not symmetrical and each side stays as it is.
- Mannequins and figures re-framed (D17): originals scaled to 0.92 and set at x=41, y=123 on the same 1024x1536 canvas, giving about 140 px above the head. `codex_run/mannequins/FRAME.txt` holds the transform; a layer goes back on a full-size figure by shifting (-41, -123) and scaling by 1/0.92. `prototype/mannequins/` now holds the re-framed mannequins; the full-size originals are `prototype/plates2/*_mid.png`.
- `tools/check_layer.py`: nudges only on a clear match of 6 px or less; flags a mannequin that step 1 reshaped (more than 600 px shaved off or added). Re-scoring run 1 with it flags jobs 13 and 14 for that reason.

All of this is untested: no job has been run since the changes.

**Job 19 re-run on the new setup (Jason's slouch beanie).** Check OK: nudged 0, differs 4.0, missing 1.2%, leftover 3.0%, mannequin grown 71 px, shaved 0. The image tool returned the cut-out already transparent. **Headroom works:** the beanie's top is at y 91 (run 1: y 2, touching the edge) and on the figure it sits above the eyebrows instead of over them. **New defect:** on his left (picture left) the beanie stands 12-15 px off the temple. In the worn picture the dress pass shaded that gap dark grey; the cut-out pass treated it as mannequin and emptied it, as the new wording asks. On the figure that shows as background between brim and temple, with a thin rim line hanging beside the eye. Small, visible close up. Shoulders, hidden parts and fit at the smaller scale are not tested by this item.

---

## 33. Test: dressing the real figure instead of the mannequin (2026-11-28)

**Owner's question (D18):** would ChatGPT do better fitting the clothes to the real Jason and Lucia than to the grey mannequin? §28 already listed this as the next test after the mannequin was seen being reshaped; it was never run.

**Folder:** `codex_figure_test/`, a copy of the `codex_run/` method, opened in Codex on its own. `codex_run/` is untouched.
- Inputs: `figures/jason.png`, `figures/lucia.png` = the same re-framed figures used for previews in `codex_run/` (0.92 scale, headroom, flat grey backdrop 115), as supplied. One figure per character, the same for every item.
- Jobs: 08 Scoop Neck Side Slit Dress (Lucia; slit and neckline, the hidden-parts defect), 11 Always Late Cap (Lucia; her real hair, where the mannequin head was drawn bald), 13 Crew Neck T-Shirt (Jason; the shoulder-evening and neckline defects). Same job numbers and item pictures as `codex_run/`, so they compare directly with the mannequin route once those jobs are re-run there.
- `prompts/1_dress.txt`: the `codex_run` dress prompt with the mannequin wording changed to a person in plain skin-tone underwear on a flat mid grey backdrop. Uncovered parts keep the same face, hair, skin and underwear; "no strip of skin or underwear shows beside the item". Everything else is word for word.
- `prompts/2_cutout.txt`: the `codex_run` cut-out prompt with two changes. It takes away the grey backdrop and the person's skin, face, hair and underwear. It gets **a second image, the bare figure**, as the reference for what to take away ("anything in image 1 that is not backdrop and is not in image 2 stays"), because the figure's skin-tone underwear would otherwise look like clothing. Still fixed for every item.
- `AGENTS.md`: same three steps; step 2 attaches the worn picture and the figure.
- `tools/check_layer.py`: compares against the bare figure instead of the mannequin, allowing the figure to come back up to 2 px off. It finds the grey backdrop from the picture's corners and takes the body outline from the figure itself. Columns `body_shaved_px` / `body_grown_px`.

**Dry run of the checker** on stand-in files (Jason's figure with the job 19 layer composited, in the scratchpad): correct layer OK; face skin left in the layer flagged (leftover 50%); a shoulder strip turned to backdrop flagged (shaved 6,825 px); top of a red beanie missing from the layer flagged. **Weak spot:** a grey item over the grey backdrop looks like unchanged backdrop, so leftover is overstated (11% on the grey-green beanie) and missing parts there go unseen. None of the three test items is grey.

**Untested:** everything that matters. Whether ChatGPT refuses a realistic person in underwear, whether it keeps the person in place and unchanged, and whether it takes the person away cleanly in step 2, including hair over clothing and skin through openings. Also how the grey backdrop affects cutting grey items.

**Job 08 result (Scoop Neck Side Slit Dress, Lucia).** No refusal. Check OK: nudged 0, differs 9.1, missing 0.1%, leftover 0.1%, body shaved 27 px, grown 0. The cut-out came back already transparent. Side by side with run 1's mannequin result: `codex_figure_test/compare/08_vs_mannequin_run1.png`. **[verified]**
- **Step 1 held Lucia in place:** best shift 0,0; arm, leg and foot edges within 1-2 px on every measured row; face redrawn in place (mean colour difference 13 of 255).
- **Slit fixed:** her leg shows through the slit. In run 1 the cut-out invented the inside back of the dress there, covering the leg. The dark strip of the back panel kept in the slit is visible in the worn picture too, so it is real, not invented.
- **Sides fixed:** no strip of body beside the dress. Run 1 left a strip of skin and base top down her right side.
- **Fit and fabric:** same length, slit side and strap shape as the item picture; ivory crochet texture kept.
- **Still showing: the figure's own base top.** Step 1 drew her without the bandeau under the scoop neck. On the figure the bandeau shows across the neckline and as a small sliver beside her left armhole. This is open problem 3 in HANDOFF (the figures' basics), not a fault of the layer.

**Shadow experiment (D19), set-up.** In job 08's worn picture the dress darkens her leg either side of the slit (about 5,000 px, skin at about 0.7 of its bare brightness), plus small patches at the cleavage and one armpit. The v1 layer has none of this, so on the figure those areas are lighter than in the worn picture.
- `prompts/2_cutout.txt`: no longer removes "any shadow on them". The visible-person rule now excepts the shadow. A new paragraph says to keep shadow the clothing casts on the skin as a soft, dark, partly transparent area with no skin colour or texture, darkening image 2 the way image 1 shows, and to add none. The background must be transparent; only on the flat-colour fallback is the shadow left out. Still one fixed prompt; the examples it gives are generic ("next to an edge or opening of the clothing").
- `tools/check_layer.py`: alignment and `differs` now compare the layer laid over the bare figure, so a kept shadow is not read as a colour error. New column `shadow_kept_pct`: of the darkening the worn picture shows on skin within 60 px of the item, the share the layer brings back. It flags nothing. Dry run: v1 layer -0.9%; a stand-in with a code-made shadow 84%, both OK.
- Job 08 reset to rerun step 2 only, on the same `1_worn.png` (one generation). Rollback: `codex_figure_test/_v1_no_shadow/ROLLBACK.txt`.
- Unknown: whether the image model will draw partly transparent pixels on request at all. So far its transparent output has been opaque with soft edges.

**Shadow experiment result (2026-11-29): did not work; rolled back to v1.** One generation (step 2 only, same `1_worn.png`). Check OK, but `shadow_kept_pct` -3.5%: no shadow on the skin. The layer's alpha is the same kind as v1: clear or solid, partial values only along edges (3,424 partly transparent pixels against 3,526 in v1). Instead the model drew a thin **solid** dark line on the fabric edge: about 1,000 px along the slit's left edge (colour about 82,74,65) and the outer edge of one strap. Picture: `codex_figure_test/compare/08_shadow_try.png`. With three cut-outs all showing only edge softness (jobs 19, 08 v1, 08 v2), the image tool's transparent output looks like a matte with no semi-transparent interior. So shadows are not something step 2 can be asked for. The attempt is kept in `codex_figure_test/_v2_shadow_try/`. Prompt, check script, job 08 files and report are back to v1, checked file by file against `_v1_no_shadow/`.

**Jobs 11 and 13 (2026-11-29).** No refusals. Both figures held in place in step 1 (best shift 0,0). Pictures: `codex_figure_test/compare/11_vs_mannequin_run1.png`, `13_vs_mannequin_run1.png`, `13_neck_ghost_mannequin.png`.
- **11 Always Late Cap (Lucia):** sits naturally on her real hair, at the right size; as good as or better than the mannequin version. The first cut-out was just the cap and correct. The old check counted the brim's shadow on her forehead as missing clothing and asked for a redo; the redo kept her bandeau and shorts in the layer. The first cut-out was put back as the layer (the redo is kept as `work/11/2_cutout_redo.png`). This false redo is why the checks were dropped (D20).
- **13 Crew Neck T-Shirt (Jason):** fit good. The large wedge of shoulder skin from run 1 is down to a 4-5 px sliver on his left shoulder (427 px). **Defect, as in run 1: the cut-out made a ghost-mannequin picture.** Where his neck went into the collar it drew the inside back of the shirt and the back neckband, which on the figure covers the base of his neck and the slope of his shoulders. The prompt's "do not draw the inside or the back" did not stop it.
- **Prompt change (`prompts/2_cutout.txt`, untested):** a new paragraph says the result is not a ghost-mannequin product picture; where the neck, arms or legs went into the clothing the opening stays empty, showing only background, never the inside, back, collar band or lining. Job 13 is reset to redo step 2 only on the same `1_worn.png`; the old cut-out is `work/13/2_cutout_before.png`.

**Job 13 re-run with the anti-ghost-mannequin paragraph (2026-11-29): neck fixed, layer unusable.** The saved try (`work/13/2_cutout_try2.png`) has the neck opening empty, showing only the front neckband and the thin back edge, with no inside back of the shirt. But both tries kept Jason's base shorts, and the second painted a fake checkerboard into an opaque RGB picture instead of transparency (Codex's note; the first try, "with a halo", was not saved). Counting the cap redo, 3 of 5 figure-route cut-outs have kept the figure's underwear. Possible cause: the new paragraph said "where the neck, arms or legs went into the clothing", which fits shorts. **Prompt changes (untested):** the underwear belongs to the person and is always taken away, even where it shows next to the clothing; the opening wording is now "at a neckline, sleeve or hem"; never draw a checkerboard to show transparency. Prompt as used for that try: `work/13/2_cutout_prompt_try2.txt`. Job 13 reset again (step 2 only).

**Job 13, third cut-out with the underwear and checkerboard lines (2026-11-29): works.** One clean piece, real transparency, shorts gone, and the neck opening empty: on the figure his neck shows through the collar as in the dressed picture (`codex_figure_test/compare/13_neck_before_after.png`: dressed / first cut-out / this one). **Still there:** a thin strip of his own skin along the top of his left shoulder, from the collar to the sleeve, also present in the first cut-out. It comes from step 1, which drew the T-shirt's shoulder slightly lower than his real shoulder. Much smaller than the mannequin's wedge in run 1. The current `prompts/2_cutout.txt` (anti-ghost-mannequin, underwear always goes, no checkerboard) is the version to use; jobs 08 and 11 were cut with the earlier wording and look right.

**Seen, not used:** `codex_figure_test/figures/jason_swim_base.png` appeared at 00:12 on 2026-11-29: Jason in a skin-tone brief instead of shorts, 1024x1536, grey backdrop. No job uses it; it was not made by the agent.

**POC item set (D21, 2026-11-29).** 17 new jobs (21-37) added to the 3 done, making 10 items per character, so each slot has options to mix. Item pictures are the 512 px renders laid on white, made the same way as `codex_run/items/` (checked identical for jobs 08 and 13). Sheet: `codex_figure_test/compare/poc_items.png`.

| Slot | Lucia | Jason |
|---|---|---|
| Top | 21 Striped Cropped Tank (Gray & Gold); 22 Baddie Zipped Hoodie (Lilac), cropped, hood | 13 Crew Neck T-Shirt (White, done); 29 Short Sleeve Shirt (Beige Botanical), worn open; 30 Heat Pullover Hoodie (Gray Heather Melange) |
| Outer | 23 Andy's Biker Jacket (Black Distressed Leather), open | 31 Distressed Trucker Jacket (Medium Sand Wash) |
| One-piece | 08 Scoop Neck Side Slit Dress (done) | - |
| Bottom | 24 Baggy Jeans (Indigo Pinstripe); 25 High Waisted Denim Shorts (Medium Faded Indigo), belted | 32 Slinger Regular Fit Jeans (Raw Indigo); 33 Flat Pocket Cotton Cargos (Green Duck Camo) |
| Footwear | 26 Eris High Tops (Gray, White & Red), with socks; 27 Gladiator Strap Sandals (Almond), toes show | 34 Classic Athletic Shoes (White & Red), with socks; 35 Moc Toe Boots (Dark Brown Leather) |
| Head / face / neck | 11 Always Late Cap (done); 28 Oval Cat Eye Shades (Tortoiseshell & Brown) | 36 Slouch Beanie (Gray Moss Skull Print), same item as `codex_run` job 19; 37 Classic Cuban Chain (Gold) |

Chosen as difficult: the open patterned shirt (bare chest between its fronts, worn over or without the tee), the grey hoodie on the grey backdrop, two hoods (Lucia's long hair), black leather, sandals with bare toes, sunglasses and a thin chain (small), an Eris sneaker (that brand was refused before the fictional-brand note), and the camo and pinstripe patterns. The run is 34 image generations.

**Barebones builder page (2026-11-29, owner: prepare the frame while the 17 jobs generate).** `prototype/poc/index.html`, one static file, served by the existing `prototype` server at `/poc/`. It reads `jobs.csv` and loads layers from `codex_figure_test/` through a link (`prototype/poc/data`), so new layers show after a refresh. Slots come from each job's category and type (Tops with "jacket" in the type become the jacket slot). One item per slot; the dress and top/bottom exclude each other; fixed drawing order shoes, bottom, dress, top, neck, jacket, eyes, head. Tested in the browser pane with the three finished layers on both characters. The old `prototype/builder/` (Cloudflare-era layers) is left as it was.

---

## 34. First 20-item run on the real figures (2026-11-29)

Jobs 21-37 ran with the current prompts (`prompts/2_cutout.txt` with the anti-ghost-mannequin, underwear and checkerboard lines). No refusals, the Eris sneaker included. Sheets: `codex_figure_test/compare/run20_lucia.jpg`, `run20_jason.jpg`; close-ups `run20_feet_*.png`, `run20_heads.png`, `run20_openfronts.png`, `run20_hoods.png`. **[verified by eye]**

**Works:** striped crop tank, both hoodies (hood down, neck opening empty), black biker jacket, denim trucker jacket and the open botanical shirt (the gap between the fronts is empty on all three, no inside back drawn), both jeans, both shorts, the chain, and the beanie (sits on his real hair above the eyebrows, no gap at the temple, better than the mannequin version in §32). Both figures stayed in place in step 1.

**Defects:**
1. *Underwear kept in the layer in 6 of 17 cut-outs:* 24 jeans, 25 shorts, 26 high tops, 27 sandals, 28 sunglasses (Lucia's bandeau, and in 27 and 28 her shorts too) and 36 beanie (Jason's shorts). Lucia's bandeau is kept in almost every job where it stays visible; Jason's boxer shorts only once. The model judges "what was put on" partly by what looks like clothing, and the bandeau looks like a top.
2. *Sunglasses dropped:* step 1 put them on her correctly; step 2 left them out entirely (and kept her underwear). Probably taken away with the face they sit on.
3. *Feet:* the bare figures' feet are angled (the foot on the picture's right turns outwards). Step 1 draws the shoes straighter and slightly shorter, so on the figure the real toes stick out under the front of the shoes (26, 34, 35) and the sandal soles do not line up with her feet (27).
4. *Jason's left shoulder:* a thin strip of his own shoulder shows beside every top (13, 29, 30); step 1 draws that shoulder a few pixels narrower. Softened by the builder's drop shadow.
5. *Known, not a layer fault:* the figures' own basics show through openings (bandeau inside the open jacket, the zip of the hoodie, the dress's neckline).

**Proposals put to the owner (not yet decided):**
- *Patterned underwear on the dressing figures only* (owner's idea): a second copy of each figure, made by ChatGPT, identical except the underwear is a loud pattern that no item has, used as image 1 in step 1 and image 2 in step 2. The display figures stay as they are. Then step 2 can name exactly what to take away. Advice: bold diagonal stripes in two colours no item uses (for example magenta and lime) rather than a checkerboard (the catalogue has checkered items, and the model's fake transparency is a checkerboard) or text (reads as a logo). Risks to check: the copy must line up with the display figure pixel for pixel outside the underwear (measured before use), and the pattern may tint see-through or thin clothing.
- *Feet in step 1:* each foot keeps its exact angle and position, a foot turned outwards stays turned out, and footwear is drawn on each foot as it is, covering the whole foot to the toes.
- *Heels and sandals:* the figures stand flat; heels need an arched foot. Proposal: when footwear is worn, the cut-out keeps the bare foot inside and around the footwear (one conditional sentence, the same prompt for every item), and the builder hides the figure's own feet below the ankle while any footwear is worn (the stage colour equals the figure backdrop, so a clip is invisible). This also fixes the rotation mismatch and sandal toes. Needs one heel job to test.
- *Sunglasses:* step 2 keeps anything worn on the head, face, ears or neck, even where it sits on the face or hair.

**Changes made (D22, 2026-11-29).** Previous prompts and the run-20 results of the reset jobs are kept in `codex_figure_test/_run20/`.
- *Dressing base:* `jobs.csv` has a new `base` column, `figures/<who>_striped.png`, used as image 1 in step 1 and image 2 in step 2 (`AGENTS.md`, `tools/jobs.py`). `figure` stays the display figure, used by `preview.py`, `sheet.py` and the builder. The striped copies do not exist yet: the owner makes them in ChatGPT from `codex_figure_test/for_chatgpt/` (the two figures as the jobs use them, `PROMPT_striped_underwear.txt`: change only the underwear's colour to bold 45-degree magenta and lime stripes, everything else unchanged). They must be checked to line up with the display figures before a run.
- *`prompts/1_dress.txt`:* image 1 is described as a person in magenta-and-lime striped underwear; each foot keeps its exact position and angle and an outward-turned foot stays turned out; footwear points the way each foot points and is as long as the foot, toes included; a high heel lifts the heel of the foot while the toes stay put.
- *`prompts/2_cutout.txt`:* image 2 is the striped figure; every magenta-and-lime striped part is the person's and is always taken away; feet in footwear stay with it from the ankles down (toes, heels, skin between straps), bare feet are taken away; anything worn on the head, face, ears, neck or hands (glasses, a hat, jewellery) stays even where it sits on the face or in the hair.
- *Re-run set:* 24 jeans, 25 shorts, 26 high tops, 27 sandals, 28 sunglasses, 34 trainers, 35 boots, 36 beanie, plus new job 38 Twisted Strap Stilettos (Pale Gold), a strappy heel that leaves most of the foot showing. 18 generations. This brings the set to 21 items.
- *Builder (`prototype/poc/`):* while footwear is worn the figure is clipped below its foot line (Jason row 1400, Lucia row 1420 of 1536, where the foot starts to widen); the stage colour equals the figure backdrop, so the clip does not show. Footwear layers get only the soft drop shadow, not the tight edge, so no dark line is drawn across the ankle.

**Striped dressing copies checked (2026-11-29).** The owner made `figures/jason_striped.png` and `figures/lucia_striped.png` in ChatGPT with the stricter prompt in `for_chatgpt/PROMPT_striped_underwear.txt` (lists every part that must stay the same). Against the display figures: outline 99.45% (Jason) and 99.30% (Lucia) the same, no shift, every measured row from head to feet within 0-2 px, the same top and bottom rows; the only outline differences are loose strands of Lucia's hair. Faces barely changed (0.6% and 1.8% of the head area changed noticeably); the backdrop came back 4-5 levels lighter (115 to 119-120), which does not matter. Overlay: `codex_figure_test/compare/striped_outline_check.png`. Cleared for use.

**Codex used the plain figures (2026-11-29).** The owner started the re-run in a Codex chat that had been open since before the change; it attached `figures/lucia.png` (the plain figure) instead of the new `base` column. Jobs 24, 25 and 26 were dressed from the plain figure (bandeau colour difference 12-15 against the plain figure, about 47 against the striped one) and job 25's layer again carried the plain underwear. The owner stopped the run. Those outputs are kept in `codex_figure_test/_plain_by_mistake/`.
**Fix:** the striped copies now sit at the paths Codex already uses, `figures/jason.png` and `figures/lucia.png`; the display figures moved to `display/` (`preview.py`, `sheet.py` and the builder read them from there); the `base` column is gone and `AGENTS.md` again says "the job's `figure` file". Even an old Codex chat now attaches the striped figure. `jason_swim_base.png` (unused, origin unknown) moved to `_spare/`. `START_HERE.txt` says to start a new Codex chat for each run.

**Re-run with the striped figures (2026-11-29).** Jobs 24-28, 34-36 and the new heel job 38, dressed from the striped copies. Sheet: `codex_figure_test/compare/run21_rerun.jpg`.
- Striped underwear carried into the layer in 1 of 9 (24 baggy jeans kept the striped bandeau), against 6 of 17 with the plain underwear. Sunglasses (28) now work. All five footwear jobs, the stilettos included, came back as footwear with the feet kept; the builder's foot clip works with them (owner: "the shoe trick is a SICK idea"). The boots' padded collar shows its lining around the leg, as drawn in the dressed picture.
- *Foot skin is lighter than the figure.* Brightness (luma) of the same skin at each stage:

| | display | striped | dressed (step 1) | layer (step 2) |
|---|---|---|---|---|
| Lucia shins | 101 | 104 | 112-113 | - |
| Lucia feet, sandals (27) | 123 | 126 | 135 | 143 |
| Lucia feet, heels (38) | 123 | 126 | 149 | 162 |
| Jason shins | 110 | 122 | 130-137 | - |

  The striped copy explains about +3 for Lucia and +12 for Jason; every ChatGPT generation then lightens the picture again (the dressing step +8 to +15, the cut-out a further +8 to +14 on the kept feet). A mock-up of correcting each layer's colour to the figure, measured from the skin the dressed picture shares with the figure, brought the sandal foot close to the leg but greyed white shoes and tinted white straps, and under-corrected the feet because the cut-out lightens them more than the rest (`tone_demo` in the scratchpad, not kept).

**Changes after the re-run (D23, 2026-11-29).**
- `for_chatgpt/PROMPT_striped_underwear.txt`: "do not lighten the picture at all: the skin keeps its exact tone and brightness", and the backdrop stays exactly as dark. Jason's striped copy is to be remade from `for_chatgpt/jason.png` and saved over `figures/jason.png`; the current one is kept in `_spare/jason_striped_v1.png`. It will be measured against `display/jason.png` (aim: within about 3 levels on skin and backdrop).
- `prompts/1_dress.txt`: the light stays exactly as in image 1, same brightness, exposure, contrast and colour; skin and backdrop keep their exact tone.
- `prompts/2_cutout.txt` rewritten, about 40% shorter: image 1 and 2 in one line each; a "Take away" list (backdrop; skin, face and hair; the magenta-and-lime striped underwear, all of it, no stripes anywhere in the result); a "Keep" list (everything else worn, however small; things worn on the head, face, ears, neck or hands; with footwear the feet from the ankles down, with exactly the skin colour and brightness of image 2's feet); openings stay open, now naming the top of a shoe or boot, and no ghost-mannequin picture; what is kept comes back unchanged, including its brightness; transparent background, no checkerboard.
- `AGENTS.md`: make each picture once; never redo a step or make extra versions; the owner decides what to redo.
- Jobs 24, 27, 38 reset (results in `_run21/`).

**Jason's striped copy remade (2026-11-29)** with the "do not lighten" prompt. Brightness against `display/jason.png` (luma): backdrop 115 -> 117 (old copy 119), shins 110 -> 118 (old 122), thighs 104 -> 109 (117), chest 127 -> 131 (139), arms 128 -> 134 (138), face 92 -> 93 (99), feet 133 -> 140 (144). About half the old shift (+2 to +7 instead of +8 to +13); still above the 3-level aim. Outline 99.32% the same, no shift, outer edges within 4 px on every row. In use at `figures/jason.png`; the first copy is in `_spare/jason_striped_v1.png`.

**Re-run of 24, 27, 38 with the D23 prompts (2026-11-29).** Sheet `codex_figure_test/compare/run22_rerun.jpg`, feet `run22_feet_before_now.png`.
- 24 baggy jeans: clean, no stripes.
- 27 sandals and 38 stilettos: the striped bandeau came back in the layer as a separate piece above the footwear (the striped shorts were taken away). With the short prompt the stripes still slip through: 2 of 3 here, 1 of 9 in the run before.
- Foot skin against the figure's bare feet: sandals +20 -> +14, stilettos +40 -> +24 (luma). The brightness lines help; the feet still read slightly lighter than the legs.

**Stray-stripe clean-up (D24, 2026-11-29).** `tools/preview.py` (step 3, which Codex already runs) first finds the separate pieces of the layer (alpha above 25, 8-connected) and makes transparent any piece over 200 px that is at least 35% stripe colour with both colours present (each at least 15% of the stripe pixels). Stripe colours from the striped figures: magenta about (190-217, 3, 120-134), lime about (131-147, 190-219, 31-41); tested as magenta = red > 80, green < 0.35 x red, blue > 0.4 x red; lime = green > 100, blue < 0.4 x green, red 0.45-0.9 x green. `work/JOB/2_cutout.png` stays as delivered. Run on all 21 layers (backup of every layer before: `codex_figure_test/_run22/out_before_clean/`): only 27 and 38 changed, one piece of about 20,500 px each (the bandeau); the footwear is untouched. It also catches the run-21 striped-jeans layer (one piece, 20,452 px). Stripes touching the item, rather than separate from it, are not handled; none seen so far.

**Footwear colour match, shown to the owner, not decided.** `codex_figure_test/compare/idea2_footwear_colour_match.png`: the builder would darken each footwear layer on screen by a per-layer factor measured from the kept foot skin against the figure's bare feet (27: RGB x 0.89/0.89/0.85; 38: 0.90/0.87/0.86), so the feet match the legs; the footwear darkens by the same factor. Layer files unchanged.

**Stripe rule checked against the whole catalogue (2026-11-29, owner asked whether magenta or lime clothing would be removed).** The rule was run on every separate piece of all 4,215 item renders: no piece would be removed. 74 items have more than 5% magenta, 8 more than 5% lime, and 8 contain both; the highest is Marcus Blake Bandana (Abstract Tiles) at 32% magenta and lime together (39% of that magenta). The real stray pieces measure 91-92% stripe colour, almost exactly half each. The rule was tightened accordingly: a separate piece is removed only if at least 70% of it is stripe colour and magenta is between 30% and 70% of that. It still removes the bandeau from 27, 38 and the run-21 jeans; a 70% threshold leaves more than double the margin to the closest catalogue item.

**Footwear colour match (D25).** `tools/preview.py` measures, for footwear only, the kept foot skin in the layer (pixels below the builder's foot line, opaque, close to the figure's foot-skin hue) against the figure's own bare feet, and writes the per-channel factor to `out/tone.json` when there are at least 2,000 skin pixels (sandals 7,474 and stilettos 7,268; high tops 0, trainers 0, boots 191, so closed footwear is left alone). Factors: 27 = 0.892/0.876/0.867, 38 = 0.897/0.876/0.885 (clamped to 0.7-1.1). The preview's middle panel shows the corrected look; the layer file is not changed. The builder reads `tone.json`, builds an SVG colour-matrix filter per job (sRGB) and applies it before the shadow; "Match feet" toggles it. The builder's shadows moved from CSS rules to the same per-layer filter string. Checked in the browser pane: both factors load and apply (an extreme test value darkened the layer as expected).

**Builder: Jason and Lucia together (2026-11-29, owner invited it).** `prototype/poc/` has a "Together" view, on by default: both figures side by side, each in their own outfit. Each figure is cropped to columns 200-824 of its 1024 canvas (all figures and all 21 layers sit within 271-764, leaving about 70 px either side for wider items); both are shown at the same pixel scale as they were made. Clicking a figure picks who the item list dresses; the active name, above the head, is highlighted. "Together" off gives the single full figure as before. Feet hiding, colour match and shadows work per figure. Checked in the browser pane at 1440x900 and phone size (375 wide) with full outfits on both.

**Builder changes (D26, 2026-11-29).**
- *Heights:* each figure's height in its canvas is taken from eye level to the floor divided by 0.936 (eye height is about 93.6% of stature), which leaves hair out: Jason eyes row 241, floor 1497, about 1,343 px; Lucia eyes row 265, floor 1508, about 1,328 px. They were drawn almost the same height. In the Together view the tallest (Jason, 73 in) stays at full size and Lucia (63 in) is scaled by 0.872 around her feet and lifted 11 px (0.716%) so both stand on Jason's floor line. Figure and layers scale together. The single view is unscaled.
- *Feet colour match:* always applied where `out/tone.json` has a factor; the "Match feet" button is gone.
- *Shadow:* off by default; the Shadow button turns it on.
- *Name labels:* dark chips with white text above each head; the one being dressed is a pink chip with white text.
Checked in the browser pane at 1440x900.

**Builder layout rebuilt around the two-figure view (2026-11-29, owner: "feels a bit janky").** `prototype/poc/index.html`: title bar across the top; on the left the stage at full window height (width follows from its proportions) with a small bar under it for the view (Both / One) and Shadow; on the right a dressing panel that scrolls on its own: Jason / Lucia tabs (pink underline on the one being dressed), a "Wearing" strip of chips for what that character has on (thumbnail, name, x to take off, "Clear all"), a row of category links that jump to each section (a pink dot marks categories with something worn), and compact item grids (104 px tiles). Clicking a figure on the stage still switches the tab. The page itself no longer scrolls on desktop. On narrow screens (900 px and below) the stage takes the screen width and the panel follows below. Checked in the browser pane at 1440x900 and 375x812: stage proportions correct, every control works. The previous page is in the scratchpad only (`index_before_layout.html`), not kept.

**Builder polish pass (2026-11-29, owner: cards not uniform; commit to categories; production look and feel).** `prototype/poc/index.html`:
- *Cards:* one fixed design, all the same size: square thumbnail on a grey tile like the stage, name held to two lines, colour on one line with an ellipsis; selected = pink ring and a check badge; items not made yet are dimmed with a "Coming soon" label. Measured: every card 149 x 221 px at 1440 wide.
- *Categories as filters:* a pill row, "All" first, then each slot this character has items in, with counts; choosing one shows only those items, "All" shows everything in slot order; a pink dot marks categories with something worn. The row scrolls sideways with a fade on the side that has more.
- *Search:* "Search <name>'s wardrobe" filters by item name; empty results get a message.
- *Tabs:* Jason / Lucia with a round face picture cut from each display figure (face centres 507,246 and 503,262).
- *Wearing:* one line of chips with a count, sideways scroll with fades, x to take off, "Clear all".
- *Stage bar:* Both / One as a segmented control, Shadow as a switch. Brand "Fit for Two" with a "Prototype" tag.
- Shared spacing, radius and colour tokens; hover, pressed and keyboard-focus states; ARIA states on tabs, toggles and cards.
Checked in the browser pane at 1440x900 and 375x812 (filters, search, empty state, character switch, uniform card sizes, no sideways overflow on the phone).

**Click flash fixed (2026-11-29).** Hovering a worn card no longer swaps its pink ring for the hover border (the worn style now wins), and clicking updates the cards in place instead of rebuilding the grid, so the card under the pointer keeps its hover state.

**Second batch (D27).** Jobs 39-63 Lucia, 64-88 Jason, item pictures made as before, `jobs.csv` now 71 jobs (`codex_figure_test/_run22/jobs_before_batch2.csv` is the copy before). Lucia: 5 tops (lily graphic crop tee, black halterneck, striped drawstring crop, red flannel shirt, white graphic sweatshirt), 3 jackets (green varsity, red zipped varsity, black blazer), 3 one-pieces (graphic T-shirt dress, green tartan satin slip dress, red coveralls), 7 bottoms (black pleated mini skirt, polka-dot ruched skirt, training leggings, olive baggy cargos, black wide suit trousers, camo cargo shorts, black/pink basketball shorts), 4 shoes (canvas low tops, cream ballet flats, tan work boots, black block-heel sandals), bucket hat, slim silver sunglasses, bead choker. Jason: 7 tops and layers (yellow and black graphic tees, pink tank, black rib polo, grey flannel shirt, red hoodie, blue basketball jersey), 4 jackets (leather bomber, black suit jacket, navy varsity with leather sleeves, navy track jacket), 6 bottoms (ivory linen trousers, striped joggers, utility trousers, navy cargo shorts, ivory chino shorts, grey slim jeans), 4 shoes (suede Chelsea boots, foam slides, black high tops, chestnut brogues), flat-brim cap, pixel bucket hat, yellow sunglasses, rose-gold watch. 100 generations.

**Slots and categories from the whole catalogue (D28).** The catalogue's types are not reliable on their own ("Tops/Top" holds biker and trucker jackets; "Jewelry" mixes rings, earrings, bracelets, chains and body chains; "Masks" holds face bandanas and neck gaiters; "Bodysuits" holds rompers, jumpsuits and a swimsuit; "Other/Outfit" is 46 full outfits), so `tools/classify_items.py` decides from category, type and item name and writes every one of the 4,215 items to `prototype/poc/slots.json` with a slot, a browse group and a kind.
- *14 slots, one item each:* head (hats, caps, beanies, headscarves), eyes (glasses), mask (masks, face bandanas, gaiters), ears (earrings, headphones), neck (necklaces, body chains), wrist (watches, bracelets, rings), jacket (jackets, blazers, gilets, body armour), layer (shirts, hoodies, sweatshirts, cardigans, jerseys: worn over a top), top (tees, tanks, crop tops, polos, long sleeves, bodysuits, bras, bikini tops), one-piece (dresses, jumpsuits, swimsuits, overalls), outfit (full outfits), bottom, socks, shoes.
- *What an item takes over:* dresses, jumpsuits, rompers, coveralls and swimsuits take top and bottom; bib overalls take only the bottom (a top shows under them); a full outfit takes top, layer, one-piece and bottom. Taking over works both ways (putting shorts on removes a dress).
- *Drawing order, back to front:* socks, shoes, bottom, top, one-piece, outfit, layer, neck, jacket, wrist, mask, ears, eyes, head. Socks also hide the figure's feet.
- *Browse groups:* Tops, Shirts & hoodies, Jackets, Dresses & one-pieces, Outfits, Bottoms, Shoes, Hats, Glasses, Masks, Jewellery; inside a group, kinds as sub-filters (for example Shirts & hoodies: Shirts, Hoodies, Sweatshirts & knits, Jerseys). Whole-catalogue counts are printed by the script (for example Lucia tops: T-shirts 226, crop tops 136, tanks 114, bras 72, swimwear 45, bodysuits 23, long sleeves 20).
- Checked on all 71 jobs (two fixes: shorts named "Cargos" go by their type; track jackets get their own kind) and in the browser pane (top + layer + bottom together; a dress removes top and bottom but keeps the layer; shorts remove the dress; sub-filters work).

**Price and where to get it (D29).** The owner's `gtafits-clothing-data.json` has, for 4,216 items, the price (or range), how it is obtained (shops, award, collectible, pickup, wardrobe only) and the shops selling it with coordinates on the site's map; 200 shops in six categories. Matched to our catalogue by render id: 4,215 of 4,216. `tools/build_shops.py` writes `prototype/poc/shops.json` (382 KB): 4,105 items with a price, 3,828 sold in shops, 261 obtained another way.
- *How gtafits shows it (one item page looked at in the browser):* price under the title; a "Sold at" section with a Leaflet map of Leonida in their own tiles, zoomed to the item's shops, each marked with an icon for the shop's category; below it a card per shop (icon, name, category, "View on map").
- *In the builder:* price on every card; the outfit total in the Wearing strip; an ⓘ on each card opens item details in the panel (item, colour and kind, price, Wear it / Take off, then "Sold at N shops" with a map and shop cards, or "How to get it" with the source's note). Clicking a shop card zooms the map to it. The map draws in the source's coordinate square (256 x 256, x = lng, y = -lat); every shop is a faint dot, this item's shops are coloured category icons; zoom buttons and drag. Works for items not made yet too.
- *Map base:* gtafits' tiles are their own images on their CDN and are not loaded or downloaded (standing rule against bulk-downloading from item sites). `MAP_IMAGE` in the page takes a base image covering the same 256 x 256 square; one is needed from the owner.

**Neckline and waistband skin (D30, 2026-11-29).** The stopped batch-2 run showed the problem: on 40 Deep Halterneck the dressed picture has a deep V with bare cleavage (ChatGPT drew no underwear under it), but the cut-out took that skin away, so on the display figure her plain bandeau shows in the V; the scoop-neck dress (08) does the same. The open jacket (45) rightly kept the striped bandeau visible, so the rule must stay at an item's edges or an open jacket could come back with a bare chest.
- `prompts/2_cutout.txt`: "Keep" list: skin the item reveals in place of the underwear. Where image 2 has the striped underwear but image 1 shows bare skin right at the item's edge (inside its neckline, between or under its straps, or just above its waistband), that skin stays, matching the skin next to it in image 2. Anywhere else skin goes, and the striped underwear always goes. The openings rule now excepts this skin.
- Test: 08 (dressed from the plain figure, re-cut), 40 (re-cut), 41 V-neck drawstring crop top (cut-out pending), 47 T-shirt dress and 48 tartan slip dress (both steps). Untested: whether the model keeps exactly that skin and no more, and whether the kept skin comes out lighter than the figure, as the feet did.

**Accidental run and a backup idea (2026-11-29).** The owner first ran the neckline test in the old Codex chat by accident (it wrote cut-outs for 08, 40 and 41 at 02:53-02:55 and a dressed picture for 47; 08's dressed picture was left unchanged), then started it in a new chat. Files are left alone while the new chat runs; afterwards, anything it skipped is cleared and re-run.
Backup idea (owner): give the display figures smaller base underwear so less of it shows under clothing layers. `codex_figure_test/for_chatgpt/PROMPT_smaller_basics_lucia.txt` with `for_chatgpt/lucia.png` (the display figure): a narrower strapless band that still fully covers the chest and plain fitted briefs with a lower waistband and no leg, same matte opaque skin-tone fabric, worded as neutral athletic basics for a fashion fitting model so it does not trip filters; everything else unchanged and no lightening. If adopted: measure alignment against the current display figure (the existing layers stay valid only if the body is unchanged), and remake the striped dressing copy from the new figure. Not decided.


---

## 35. Store map on the reference site (2026-11-29)

Owner asked for the map tiles behind the "Sold at" panel on a gtafits item page. Looked at the one page the owner linked, in the browser, and stopped there (§3.1 still applies: no collecting from that site or its CDN by the agent).

- The panel is a Leaflet map. Tiles are 256x256 JPGs at `https://cdn.gtafits.com/gta6/map/tiles/leonida-v1/{z}/{x}/{y}.jpg`; zoom levels 2 and 4 were seen loading. Store markers are icons from `.../gta6/map/icons/clothing-v1/`. Minimum and maximum zoom and the map's coordinate system were not read.
- Not downloaded. Routes open to the owner: ask the site's operator for the tile set or permission; collect them as a visitor, as with the item pictures; or use a map from a source that allows reuse, in which case the store coordinates in the owner's data have to be matched to that map.
- For a "sold at" panel the app does not need a zoomable tile pyramid: one map picture and a marker position per store is enough.
After the owner paused the new chat (it was doing the wrong thing; it had written nothing), the accidental old-chat outputs were looked at and archived to `codex_figure_test/_run23/accidental_old_chat/`: they did not keep the neckline skin (08 and 40 still show the figure's bandeau), so that chat most likely used the earlier cut-out wording. Kept: the dressed pictures of 08 (original, plain-figure), 40 and 41 (02:44). The test paste in `START_HERE.txt` now spells out per job which steps to do.

**Neckline skin test result (2026-11-29).** Comparison: `codex_figure_test/compare/neck_skin_test.png`.
- 08 scoop-neck dress (re-cut): worked. The layer carries a patch of skin inside the neckline (soft top edge), so the figure's bandeau no longer shows; the cleavage detail is softer than in the dressed picture, and the patch is about 16 levels lighter than the figure's skin there (luma 159 against 143). The slit stays empty (her own leg shows).
- 40 deep halterneck (re-cut): no skin kept; the figure's bandeau still shows in the V.
- 41 V-neck crop top (cut): fine, but did not need the rule (the V ends above the bandeau).
- **47 T-shirt dress and 48 tartan slip dress: the cut-out was blocked by ChatGPT's safety system as "sexual", twice each** (47: output moderation; 48: input moderation, the request itself). No cut-out had been blocked in any earlier run, so the skin rule is the likely trigger. Their dressed pictures (03:05) are kept.
- Verdict: 1 of 2 necklines fixed and 2 of 5 cut-outs blocked; too risky for the bulk run, where tops and dresses are a large share. Recommended: put the cut-out prompt back to the version before D30 (`_run23/prompts/2_cutout.txt`) and hide the underwear by giving the display figures smaller base underwear instead (the backup the owner is trying), which changes one picture per character and adds no per-item risk.

**Rolled back (D31, 2026-11-29).** The owner's smaller-underwear edit of Lucia's display figure was refused by ChatGPT. `prompts/2_cutout.txt` is back to the version before D30 (identical to `_run23/prompts/2_cutout.txt`); the refusal notes for 47 and 48 are archived to `_run23/refused_neckline_test.txt` so those jobs are retried. Kept from the test: 08's layer (bandeau hidden), 40's and 41's cut-outs (no extra skin), and the dressed pictures of 47 and 48. Batch 2 state: done 39, 40, 41; dressed, cut-out missing 42, 43, 45, 47, 48; to do 42 jobs; 89 generations. Paste: "Do the rest of the jobs, then run .venv/bin/python tools/sheet.py. If a job already has work/JOB/1_worn.png, keep it and do steps 2 and 3 only."

**Cut-outs as card pictures (2026-11-29, owner: see how it would look).** The builder can show each item's own layer as its card picture instead of the original render: on load it measures every finished layer's outline in the browser (alpha above 24 on a 1/8 size copy, so nothing is written into the Codex folder while a run is going) and places the layer so that outline fills 84% of the square, centred; hover zooms around the garment. Items not made yet keep the render. A top-bar switch "Item pictures: Renders / Cut-outs" (default Cut-outs) compares the two. Seen in the browser pane on 25 finished layers: garments show front-on as they sit on the figure, consistent across the grid; footwear cut-outs include the feet.

**Map tiles and clean-up (D32, 2026-11-29).**
- The owner supplied `gtafits-map-tiles-z0-5.zip` (1,365 JPEG tiles, 256 px, zoom 0-5, with `info.json`: Leaflet CRS.Simple, lat -256..0, lng 0..256, the same square as the shop coordinates). Extracted to `assets/map/leonida-v1/`, linked into the builder as `prototype/poc/map`. The item map now draws the tiles: zoom level chosen from the map's on-screen size (max 5), the whole-map tile underneath while detail loads, only the visible tiles plus one tile margin are fetched (49 for the five-shop stilettos view, 26 when one shop is focused), scroll-wheel zoom, drag (no credit line on the map, owner). Seen in the browser pane.
- Clean-up: `_archive/` holds `codex_run/` (mannequin route), all of `prototype/` except `poc/`, 22 earlier scripts from `tools/`, 11 early test pictures from the project root, and the previous `HANDOFF.md`/`CLAUDE.md`. `assets/source/` holds the owner's gtafits data JSON and both zips (`tools/build_shops.py` updated; its output is byte-identical). `assets/figures/` holds the owner's full-size figures and `BASE_FIGURE_PROMPT.txt`. `.gitignore` updated. Left for when Codex is idle: moving the run folders inside `codex_figure_test/` to `_archive/codex_figure_test/`.

**Item details and map rebuilt (D33, 2026-11-29, owner: "when i try to scroll down im locked into the map").** Cause: the details scrolled inside the panel and the map took every scroll-wheel turn for zooming, so a scroll that reached the map stopped there.
- *Structure:* details now take over the whole panel as a fixed view that does not scroll (the Wearing strip, search, filters and item grid are hidden; the Jason / Lucia tabs stay, and switching character, Back or Esc closes it). Top: Back, then one strip with the picture, name, colour and kind, price and a large Wear it / Take off button. Below: "Sold at N shops", the map filling the rest of the height, and the shop list in its own scrolling column beside it. Panels under 1240 px wide put the list under the map; on a phone (900 px and below) everything stacks, the page scrolls normally, the map is 300 px high and only pans sideways under a finger so vertical swipes scroll the page.
- *Map behaviour:* a plain scroll over the map is never captured (a short "Use ⌘ + scroll to zoom the map" hint shows instead); zoom with Ctrl/⌘ + scroll or a trackpad pinch (zooms towards the pointer), double-click, or the + / − buttons. The view takes the map box's own shape instead of a fixed 16:10. Zoom range: from the whole map to one pixel of the most detailed tiles per screen pixel, never past it (the + button greys out there).
- *Shops:* hovering a shop in the list highlights its pin and shows its name; hovering a pin highlights its row. Clicking a pin or a row zooms to that shop, marks the row, shows the name above the pin and a "Show all shops" button; clicking again or that button goes back to all. Nothing is rebuilt when the focus changes. The second line of a shop row is the shop's kind (the area is already in its name).
- *Tiles:* the owner added `gtafits-map-tiles-z6.zip` (4,096 tiles) and `gtafits-map-tiles-z7-part1/2.zip` (16,384 tiles), extracted into `assets/map/leonida-v1/6` and `/7` (zoom 0-7 now, 118 MB); zips in `assets/source/`. At closest zoom a map box of 386 px shows about 3 map units (zoom 7 tiles at 128 px per unit).
- Checked in the browser pane at 1440x900, 1100x800 and 375x812: no page or panel scroll lock, plain scroll passes through, zoom limits, pin click (with drag told apart by movement over 4 px), row and pin hover, focus and reset.

**Map animation (D34, 2026-11-29, owner: "animate the zoom and pan on the map").** One frame loop in the map: an animation moves the centre and the zoom, and every frame sets the view and adds tiles.
- *Fly:* clicking a shop (pin or row) and "Show all shops" fly to the new view along the smooth zoom-and-pan path of van Wijk and Nuij (the one d3 uses): a long move zooms out on the way and back in, instead of racing across the map at close zoom. 0.4-1.2 s by distance, eased in and out. Measured: whole view to one shop 0.8 s; shop to a far shop 1.2 s, zooming out to about 4x on the way.
- *Zoom:* Ctrl/⌘ + scroll, pinch, double-click and the + / − buttons ease to the new zoom (0.2-0.4 s) with the point under the pointer held still (measured drift under 0.5 px); quick turns or clicks add up to one goal; the zoom limits still hold (the buttons grey out at the goal).
- *Glide:* letting go of a drag while it moves carries the map on and slows it to a stop (about 0.25 s time constant); grabbing the map stops any movement.
- *Drawing:* dots and pins are drawn once at unit size and scaled by one CSS value per frame, so they keep their screen size without redrawing. Tiles are added one by one as the view moves; coarser levels already loaded stay underneath, trimmed to the view, so nothing goes blank mid-zoom; finer levels go when zooming out. The level switches to finer tiles once the current ones would be stretched more than 1.2x.
- *Shop names (owner: "text not fitting"):* the name over a hovered or focused pin was an SVG box sized from a guessed text width, so long names overflowed it. Now an HTML tag sized to its text, placed above the pin each frame, moved under it when there is no room above and kept 6 px inside the map's edges. Checked with "Ferruccio Tucci - Waning Sands" in the middle and at the right edge.
- Checked in the browser pane at 1440x900 by sampling the view during each movement (the pane runs animation frames slowly while hidden, so frames were driven by a 16 ms timer for the measurements).

**Shopping list (D35, 2026-11-29, owner: "a smart way to compile a shopping list when the outfit(s) are built … for 1 / other or both").**
- *Where:* a "Shopping list" button with the item count in the bar under the stage (both outfits), and the "Outfit $…" total in the Wearing strip, which opens the list for that character. The list takes over the panel like item details (Back or Esc closes; clicking a figure goes back to dressing).
- *Whose:* a Both / Jason / Lucia switch with each one's item count. It opens on Both when both wear something, otherwise on the one who does. An item both wear is one row marked ×2 with both faces, priced twice.
- *Summary:* what is left to get (price range where the source gives one), how many items and shops, how many are not sold in shops or have no price, and, for Both, each one's share.
- *The trip:* items sold in shops are grouped into the **fewest shops that sell all of them** (exact search over the smallest sets of shops, branching on the item with fewest shops, capped), and among those the **shortest route** (shortlisted by a quick nearest-neighbour length, then the exact shortest open path, Held-Karp). Each item is bought at the first stop on the way that sells it, so one stop can serve both characters. Stops are numbered cards (shop, kind, item count, subtotal, the items with picture, colour, who and price), and the map shows them as numbered pins joined by the route; hovering or clicking a card or pin highlights the other and flies to that shop, "Show whole trip" goes back. Planning 12 items takes about 60 ms.
- *Not in shops:* rewards, collectibles and pickups are listed in their own card with how to get them.
- *Got it:* tapping an item ticks it off; it moves to a "Got" section (saved in this browser as character + item) and the plan is worked out again for what is left; "Untick all" puts them back. Ticks stay when the outfit changes, so an item already got stays ticked.
- *Copy list:* plain text grouped by stop (shop, kind, each item with colour, who and price, then the not-in-shops items), for notes or a chat.
- *Saved outfits:* both outfits are now kept in this browser too, so the list is still there after a reload (only finished layers are restored).
- *Map:* the route mode adds numbered pins and a cased pink line; pins are now sized in screen pixels (about 23 px) on any map size, and fitting leaves 36 px round the shops so pins and names are not cut at the edges (both also apply to the item details map).
- Checked in the browser pane at 1440x900 and 375x812 with six items each (12 items: 11 shops; one item ticked: 10; Jason only: 5; a reward item shows under Not in shops; the same shop serving both characters; copy text; outfit restored after reload).

**Shopping list follow-ups (2026-11-29, owner).**
- *Header aligned:* the list's top row is now a bar with Back on the left, "Shopping list" centred and Copy list on the right, all on one centre line (Back had kept the details view's top alignment).
- *Clearer way in:* the Wearing strip's total is now a pink button reading "Shopping list · $… ›" with a bag icon, opening the list for that character. On phones the strip goes onto rows (Wearing and Clear all, then the chips, then the button across the full width) so the chips are no longer squeezed out.
- *Coming soon cards:* the whole card is greyed out (faded to 38%, picture in greyscale), lifting a little on hover so the ⓘ details still read; before, only the picture and text were dimmed.

**Covered under-layers (D36, 2026-11-29, owner: "you shouldnt see the tshirt bits underneath it … sleeves sticking out under the jacket sleeve").** Each layer was made on the bare figure, so a T-shirt or sweatshirt can be a few pixels wider than the jacket over it and show as a sliver or an outline beside its sleeves and sides. The builder now cuts those parts out of the under-layer when it draws it; nothing is drawn or generated and the layer files are untouched (a jacket covers shirts, hoodies, tops, one-pieces and outfits; a shirt or hoodie covers tops and one-pieces).
- *Rule, row by row of the garment on top:* under-layers are hidden beyond the outer edge of a sleeve (to the canvas edge), 6 px beyond its edge at the shoulders and body, and in the gap between a sleeve and the body, as long as the body side carries on 12 px further down (otherwise it is a slanted or short hem a longer top may hang from). Never in a gap at the body's centre line (the front opening of an open jacket or shirt) and never below the hem, so open fronts, longer tops and hoods still show.
- *Arms and body* are told apart from the display figure: below the armpits the arms stand apart from the body (backdrop keyed, rows where the body is over 150 px wide and both arms are over 20 px), and above the armpits the body's side is carried straight up; body centre lines measured at x = 516 (Jason) and 512 (Lucia).
- Tried first on 10 pairs (white tee under trucker, bomber, suit, varsity; hoodie under varsity; flannel under track jacket; Lucia's tee under biker and varsity; sweatshirt under bomber; hoodie under biker) with a Python copy of the rule: sleeve slivers and side outlines gone; two first versions were wrong (one cut hoods off at the collar, one hid a longer T-shirt under the biker jacket's slanted hem) and were fixed before the rule went in. Comparison: `codex_figure_test/compare/cover_under_layers.png` (before | after for each pair). The builder's version gives the same hidden pixels as the Python copy (276,104 for the trucker jacket, 275,551 for the LC Wrath jacket); about 20 ms per garment, cached. `?cover=0` on the builder URL shows layers uncut, to compare.
- Not covered: pieces sticking out above a shoulder line or below a cuff, and layers under bottoms or one-pieces (not part of this rule).

**Cover rule fixed and extended to the figure (D37, 2026-11-29, owner).**
- *The strip under the trucker jacket:* in rows where only one of the jacket's cuffs reaches down, the leftmost run was the right cuff, so "everything beyond the sleeve" took in the whole row, T-shirt included. Now a side only counts when its run is on that side of the centre line.
- *What counts as a sleeve:* below the armpits, a run standing wholly apart from the body (within 8 px); above the armpits, only for a garment that has such sleeves, a run reaching past the body's side. Before, the side edge of a tank top just past the body's line counted as a sleeve. A sleeve must also carry on 30 px further down before anything beside it is hidden, so arms and long sleeves coming out of a short sleeve (whose hem is slanted in this pose) are left alone.
- *The figure (owner: "hide characters arms from those top layers … they just slightly misalign"):* a garment with sleeves (top, one-piece, outfit, shirt/hoodie, jacket) now also hides the figure beyond the outer edge of its sleeves and in the sleeve-to-body gap, by the same rule, plus 6 px beyond the shoulders of a sleeved garment (this also takes away Jason's thin shoulder strip beside tees). Nothing beyond a garment's edges is taken from the figure otherwise, so arms beside tank tops, halters and dresses with straps, and hands below cuffs, are untouched (checked: the tank top hides 0 figure pixels). The hidden parts show the stage colour, which matches the backdrop.
- Checked on 16 single garments (tee, tank, polo, hoodie, jersey, suit, bomber, trucker over tee; Lucia's Manatees jacket, tee, crop tank, halter, scoop dress, slip dress, flannel, coveralls) and 12 pairs including a tee under a sleeveless jersey (tee sleeves kept), hoodies under jackets (hoods kept) and open fronts. Comparisons: `codex_figure_test/compare/cover_figure_arms.png` (singles) and `cover_under_layers.png` (pairs, replaced). The builder's masks match the Python copy pixel for pixel (trucker 229,306 under-layer / 228,550 figure; Manatees figure 201,723; tank figure 0).

**Header and chips (2026-11-29, owner).** The brand is now a logo: a pink-to-orange rounded tile with two overlapping white hangers, "Fit for Two" with "Two" in a pink-orange gradient; the Prototype pill is an uppercase tag on the same centre line (measured). The × on worn chips is an icon centred in its circle (measured 0 px off).

**Batch 2 results and batch 3 (D38, 2026-11-29).** Batch 2 finished: 49 of 50 layers made. Owner found: Jason's Side Stripe Joggers (76) and Lucia's Pre-Loved Baggy Cargos (53) kept the bare feet in the layer; Jason's watch (88) sits about 35 px off the wrist in the layer although the dressed picture has it on the wrist; Lucia's Single Breasted Blazer (46), worn open, was blocked at the cut-out ("sexual", output moderation). Also seen: the linen pants (75) and slim jeans (80) let the figure's leg show beside the trouser leg, the same misfit as the arms. The white socks on several shoes are in the item renders themselves, so those layers are right.
- *Prompt (only what the image model alone can fix):* `2_cutout.txt` take-away list now names bare feet ("skin, face, hair and bare feet ... except feet in footwear"), and the keep paragraph adds "A small item such as a watch, bracelet or earring stays on exactly the same spot of the body." The previous text is in `_archive/codex_figure_test/redo_batch2/2_cutout_before_batch3.txt`.
- *Code (builder, on screen):* arms and legs misfitting sleeves and trouser legs, under-layers sticking out, feet under shoes.
- *Re-runs:* cut-outs of 53, 76 and 88 moved to `_archive/codex_figure_test/redo_batch2/` (their dressed pictures are kept, so only step 2 runs again, now with the new lines).
- *Parked:* job 46 (Lucia's open blazer) taken out of `jobs.csv` (row in `_archive/codex_figure_test/redo_batch2/parked_46_lucia_blazer.csv`, dressed picture kept in `work/46/`). Lucia's blazers, swimwear, bras, bandeaus, tube tops and bodysuits wait for a way past ChatGPT's filter (idea to try: a dressing copy of Lucia in a striped T-shirt for open outerwear, the cut-out removing it like the striped underwear; owner's call).
- *Batch 3:* `tools/add_jobs.py` (new) picks a varied set per character from the whole catalogue, a count per group and kind, one item per base item, priced items first, repeatable; it writes the item pictures (render on white, 512 px) and the job rows. Jobs 89-227: Lucia 70 (14 tops, 8 shirts/hoodies/sweats/jerseys, 7 jackets incl. body armour, 6 dresses, 2 jumpsuits, 1 outfit, 12 bottoms incl. 3 skirts, 9 shoes incl. heels and knee boots, 4 hats, 2 glasses, a bandana and a ski mask, necklace, watch, bracelet), Jason 69 (13 tops, 13 shirts/hoodies/sweats/jerseys, 9 jackets incl. an open blazer and body armour, 2 outfits, 13 bottoms, 10 shoes, 4 hats, 2 glasses, gaiter, chain, watch). One pick replaced by hand (119: a strappy cut-out maxi dress for a strapless mini dress). Contact sheet of the items checked before writing.
- *Clean-up:* with Codex idle, the run folders (`_run20`-`_run23`, `_v1_no_shadow`, `_v2_shadow_try`, `_plain_by_mistake`, `_spare`) and three stray striped-figure files moved to `_archive/codex_figure_test/`. Paths in this document like `codex_figure_test/_run23/...` are now `_archive/codex_figure_test/_run23/...`.
- Owner corrected: shirts and hoodies should NOT go over dresses and one-pieces (builder change pending).

**Limb rule, one-pieces, em dashes (D39, 2026-11-29, owner).**
- *Why arms still showed:* the sleeve-to-body gap was only hidden when the sleeve "carried on 30 px lower at the same x"; the arms angle outwards in this pose, so 30 px lower the sleeve's inner edge has moved about 20 px and the check failed. A sleeve also had to stand wholly clear of the body's line, which sleeves overlapping it by a few px did not.
- *Now:* a sleeve is a run whose middle lies beyond the body's side, and "carries on" means that side still has a sleeve 30 px lower (anywhere). On top, a limb rule from the display figure itself: below the armpits the arms are the figure's runs beside the body, below the crotch the legs are the runs either side of the centre line; wherever a garment covers at least 60% of an arm or leg in a row, and still does 16 px lower, the part of that limb outside the garment's edges is hidden (gaps inside the garment, a slit or mesh, stay). Sleeved garments (tops, shirts/hoodies, jackets, one-pieces, outfits) cover arms; bottoms, one-pieces and outfits cover legs.
- Checked on 16 garments for arms (flannels, coveralls, sweatshirt, hoodies, bombers, varsity, Manatees, suit, track, tees; tank, halter, crop tank and sleeveless jersey untouched) and 20 for legs (jeans, cargos, joggers, linen pants, leggings, skirts, shorts, the slit dress): the skin between sleeve and body is gone on the flannels, coveralls and jackets, the leg strips beside the linen pants and slim jeans are gone, slits and hands stay. Builder masks equal the Python copy pixel for pixel (Lucia flannel figure 263,459; linen pants 2,246; tank 0; trucker under-layers 249,343). Comparisons: `codex_figure_test/compare/cover_limbs_arms.png`, `cover_limbs_legs.png`.
- *One-pieces:* dresses, jumpsuits, rompers, coveralls, swimsuits and bib overalls now also take over the shirt/hoodie slot (122 items in `slots.json`), so a shirt or hoodie takes a one-piece off and the other way round; jackets still go over them. (A pasted note on how the game handles slots, unverified, agrees: dresses clear top and bottom, some outerwear over dresses.)
- *Em dashes:* removed from the builder (page title "Fit for Two | Outfit builder", empty price "-", "Nothing yet. Pick something below") and from SPEC, HANDOFF and CLAUDE.md (117 replaced by colons or commas). Price ranges keep their en dash.

**Legs and hips behind bottoms (D40, 2026-11-29, owner: "do same for legs behind bottoms").** Two gaps in the D39 leg rule:
- *The legs started too low:* the crotch was taken as the first row with no body run within 10 px of the centre line, which on Lucia is row 922 although her legs part at row 855 (on Jason 839), so the upper thighs were never checked. Now the crotch is the first row (below 700) with a gap right at the centre line.
- *The hips had no rule:* from the waistband down to the crotch the figure is one body run, and thin strips of hip or thigh showed beside trousers, mostly on the figure's right. Now bottoms, one-pieces and outfits also cover that run: where the garment covers at least 85% of it in a row (and 16 px lower), the part outside the garment's edges is hidden. 85% rather than 60% so a waistband that dips at the sides does not take skin above it.
- Checked on 16 bottoms and one-pieces: the strips beside the regular and slim jeans, cargo shorts, leggings, suit pants, linen pants and chino shorts are gone; skirts, the slit, hands and ties stay; the tops of the dresses and coveralls are untouched. Skin or underwear above a low waistband is the figure's own and stays (hiding it would leave a hole). Builder equals the Python copy pixel for pixel (linen pants 2,621; leggings 1,596; slit dress 322; flannel arms unchanged at 263,459). Comparison: `codex_figure_test/compare/cover_limbs_legs.png` (replaced).

**No uncut flash on a change (2026-11-29, owner: "shows a pre-clipped view for a split second").** Each change used to rebuild the stage at once with every layer as its plain picture, then swap in the cut canvas when its masks were ready (about 70 ms the first time a garment is worn), so the uncut layer showed for a moment. Now the new outfit is built in a hidden frame over the old one; each layer reports when it is final (the plain picture decoded, or the canvas cut and drawn), and only when all are does the new frame fade in (0.18 s) and the old one go. Quick changes in a row drop frames that are not ready yet, so only the last appears. This also hides layers still loading. Checked in the browser pane: masks cleared, a jacket put on over a tee (old outfit stays until the cut one is ready, then the crossfade), and three jackets clicked in a row (two unfinished frames dropped, one shown).
- *Follow-up (owner: "I can still see the clipping"):* the frames were transparent, so while the new one faded in, the old outfit's arms and T-shirt bits showed through the parts the new one cuts away, then vanished when the old frame was removed. Each frame now has the stage colour behind it, so the new outfit fully covers the old one and the change is a plain dissolve (0.2 s) with nothing popping off at the end.

**Batch 3 stopped at the image limit; hats (D41, 2026-11-29).**
- *Limit:* Codex stopped making pictures at job 111 with "usage_limit_reached" (ChatGPT Plus), resetting at 22:21 GMT the same day (about 17 h later). Made before it: the 3 re-runs, 19 new items (89-107) and the dressed pictures of 108-111. With batch 2 earlier that day this is roughly 150 image generations before the limit. Every job after 111 was logged in `refused.txt` with the limit error; those lines are archived (`_archive/codex_figure_test/redo_batch2/refused_batch3_usage_limit.txt`) and the file cleared, so the jobs run again.
- *Re-runs:* the new cut-out lines worked. The joggers (76) and baggy cargos (53) layers no longer hold feet, and the watch (88) now sits on the wrist where the dressed picture has it.
- *Hats (owner: hats sit weirdly):* the dressing prompt says the hair stays exactly as it is, so the model perches each hat on top of the hair (Jason's cap and both bucket hats sit above the hairline). `1_dress.txt` gets one general bullet after the footwear one: "Headwear sits down on the head at its natural depth, the way it is worn: the head goes up inside it and the hair under it is pressed flat. It does not perch on top of the hair. Hair it does not cover stays as in image 1." (Previous prompt: `_archive/codex_figure_test/hat_test_before/1_dress_before_hats.txt`.) The cut-out prompt already removes hair and keeps the hat. Builder: with a cap, hat or beanie on (not visors or headbands), the figure's hair above the hat and beside its crown down to its band or brim (the last row nearly as full as the fullest) is hidden, so the original hair does not show around a hat that sits lower. Checked on the current 5 hats (no harm: their hair is already under them) and against a Python copy (equal).
- *Test set up:* the 5 hats (11 Lucia cap, 36 Jason beanie, 61 Lucia bucket hat, 85 Jason cap, 86 Jason bucket hat) moved to `_archive/codex_figure_test/hat_test_before/` (dressed pictures, cut-outs, layers, previews); `START_HERE.txt` has the test paste for after the limit resets. If the hats sit well, the normal run resumes (batch 3 still has 7 hats, 148-151 and 220-222); if not, the dressing prompt goes back.
- *Hats, firmer (owner: "I don't like how the hats sit on the head ... presumably because of the prompt"):* the headwear bullet now reads "Headwear is worn on the head itself, never perched on top of the hair: it sits down to its natural depth, the hair under it is pressed flat, and its band or edge goes around the head at the forehead, about a finger's width above the eyebrows for a cap or beanie. It is the size it really is on this head. Hair it does not cover stays as in image 1." (First version kept as `_archive/codex_figure_test/hat_test_before/1_dress_first_hat_line.txt`.)
- *Hood backs across the neck (owner: recurring on the Camnut Hoodie 69 and Hurricane Cropped Zip Hoodie 106):* in the dressed pictures the neck stands in front of the back of the hood, but the cut-out takes the neck away and then draws the back of the hood straight across where the neck was, so on screen a band of hood crosses the front of the neck at chin level (the hood wraps all the way round). The first fix here read it backwards (keep the hood inside that shows) and was replaced before any run. `2_cutout.txt` now says: "Whatever the body hides in image 1 stays hidden. The neck stands in front of the back of a hood or collar: where the neck was, the result is empty in the neck's exact shape, and the hood or collar is never drawn across it. Do not draw the inside, back or lining of the item." (Previous: `_archive/codex_figure_test/hat_test_before/2_cutout_before_hood.txt`.) The San Fierro jacket (73) is left as it was (owner: ignore it).
- *Test (13 generations, after the limit resets):* the 5 hats in full, and the cut-outs of 69 and 106 again, plus job 13 (Jason's white crew-neck T-shirt, the case the openings rule was written for: the back of the T-shirt drawn where his neck was) to make sure the new wording does not bring that back. Dressed pictures kept; old cut-outs, layers and previews in `_archive/codex_figure_test/hood_test_before/`. Paste in `START_HERE.txt` (HAT AND HOOD TEST).
- *Both / One (owner: "janky, it tries to animate", then "can we add some animation?"):* switching changed the stage's shape at once, so the old picture stretched to the new shape before the new one faded in. Now the stage eases to its new size (0.34 s) while the old picture, held at its own size and centred, fades out (0.18 s) and the new one, already at its final size, fades in (0.26 s, starting 0.1 s in), so nothing stretches. No animation on first load or with reduced motion; a second switch during one finishes the first at once. Checked: going to One the stage went 517 to 424 px wide over about 0.35 s, the old picture stayed 517 px, the new one 424 px, and nothing was left behind after. Outfit changes still crossfade.

**Shopping list scope (2026-11-29, owner).** Briefly made "Both" unavailable unless both characters wear something; the owner preferred it as it was, so it is back (Both available whenever anyone wears something).

**Site-wide pass (D42, 2026-11-29, owner: review the site as a user, then "do them all").** Walked through as a first-time visitor on desktop (1440 and 1024 wide) and phone (375): first visit, dressing both, browsing, details and map, shopping list, view switches. Changes:
- *Start-up:* the page used to download every finished layer in full (67 MB, 250 requests, 8.6 s before anything showed) to find out which items were ready and to measure them for the card pictures. Now `codex_figure_test/tools/manifest.py` keeps `out/manifest.json` (each finished layer's version, outline box and card thumbnail) and `out/thumbs/<who>/<id>.webp` (the layer cut to its box, 256 px; a preview, the layer file is unchanged). `tools/preview.py` updates the entry for its job at the end, so Codex keeps it current without any change to its instructions; `manifest.py` with no argument rebuilds it (done: 81 layers, 1.2 MB of thumbnails). The page reads the job list, catalogue, slots, shops, manifest and colour factors together (about 100 ms on the local server, 4 MB, 21 requests) and fetches a layer only when it is worn, with `?v=<version>` so the browser keeps it until Codex changes it (the old `?t=<now>` refetched everything each visit). A spinner on the stage and placeholder cards show while it loads.
- *Cards:* finished items show their own cut-out (thumbnail), others the render; the Renders / Cut-outs switch is gone. Finished items come first in every list, then a "Coming soon" divider with the count.
- *Layout:* worn items get their own full-width row under "Wearing", with the Shopping list button and Clear all above them. Header: Looks, Share and About buttons (icons only on phones); the Prototype tag hides under 420 px, so a 375 px phone no longer lays the page out wider and zooms it. On phones the stage and its bar stay at the top (sticky, 42% of the screen height) while the wardrobe scrolls underneath, and details, the shopping list and saved looks open just below it.
- *Undo:* when an item comes off because another took its place (a dress takes the top and bottom, a shirt takes a dress off) or after Clear all, a message on the stage says what came off with an Undo. Styled like the site (dark panel, thin border, pink dot and Undo), on the stage above its bar (owner: the first version did not feel part of the site).
- *Shops:* 18 shop names appear more than once; all but one are real branches far apart in the same district, so in any list where two share a name they are labelled by where they are (north/south or east/west, numbered from north for more). The one true duplicate (same name, same spot) is merged in `tools/build_shops.py` (199 shops). The owner's `gtafits-shop-icons.zip` (one map pin per shop type) is in `assets/shop-icons/` (zip in `assets/source/`), linked as `prototype/poc/shop-icons`, and used for the map pins (a pink ring when focused), the shop rows and the shopping list stops; the drawn icons stay as a fallback.
- *Share:* Share menu with Copy link (a `#look=j:<item ids>~l:<item ids>` link that rebuilds both outfits; opening one replaces the outfits with an Undo) and Save image (a PNG of the stage as shown, both figures at their real heights or one, with a strip: site name, each character's item count and cost, total; footwear colour factors applied; the optional shadow is not drawn). On phones that can share files, Share... sends the picture.
- *Saved looks:* both outfits under a name, kept in this browser with a small picture; open one to wear it (Undo), delete (Undo).
- *Sort and filter:* Filter panel with sort (recommended, price low to high, high to low), price (under $50/$100/$250/$500), colour (12 colours read from the colourway names, an item can be in more than one) and shop (every shop that sells something, grouped by kind); a count on the button. Surprise me: a random outfit for the character from finished items that pass the filters (top or one-piece, bottom, shoes, sometimes a shirt, jacket, hat, glasses, chain, watch), with Undo.
- *First visit:* one line over the stage ("Pick clothes on the right, and tap a character to choose who you are dressing", "below" on phones) until something is worn or it is closed; remembered.
- *About:* what the site is, that Coming soon items are still being made, and a fan-project disclaimer (not affiliated with Rockstar Games or Take-Two; prices and shops from community data). No source named, after the owner removed the map credit; the owner may want to decide on crediting.
- *Removed:* hover to try on (built, owner did not like it).
- Checked in the browser pane: data load, filters (price, colour, sort, shop, reset), Surprise me, share link round trip, the saved picture (1248 x 1706, both figures and totals), saved looks (save, wear, delete, undo), About, share menu, undo message, first-visit hint, phone layout (no sideways overflow at 375 px, sticky stage, list below it). Not checked in Safari (canvas and sharing differ there).
- *Colour filter removed (owner: "they don't work properly"):* colours read from the colourway names were too unreliable. The Filter panel keeps sort, price and shop.

**Watches under sleeves (2026-11-29, owner: "watches should sit underneath long sleeves").** The wrist slot (watches, bracelets) is now drawn after bottoms and before tops, one-pieces, outfits, shirts and jackets, and those garments count as covering it, so the cover rule also hides any part of a watch beside a long sleeve. A short sleeve does not reach the wrist, so the watch shows. Checked: Jason's watch (88) with a T-shirt shows the watch at its spot; with the suit jacket over it the same spot shows the sleeve.

**Local models: example outputs (2026-11-29, owner).** `prototype/research/local_models.html` (served at /research/local_models.html) gathers published examples for the open models that could run on the owner's PC (RX 6950 XT, 16 GB): FLUX.2 and FLUX.2 [klein] (Black Forest Labs' fashion guide and VTEdit-Bench figure 7), Qwen-Image-Edit-2509/2511 (model cards) and FASHN VTON v1.5 (release post), with VTEdit-Bench's try-on scores (open models only: FLUX.2 [dev] average rank 2.2, Qwen-Image-Edit-2511 3.0, FLUX.2 [klein] 5.6). Pictures load from the original pages; none shows a figure kept pixel for pixel, so only our own test can settle it.

**More room for clothes (2026-11-29, owner: on a MacBook "almost half" the panel is controls).** Measured in a 1280 x 680 window: the Jason/Lucia tabs, the Wearing block and the search area took 51% of the panel (299 of 591 px), leaving one row of cards. Now:
- one top row: a compact Jason/Lucia switch (round faces, 26 px) on the left, the Shopping list total and Clear all on the right;
- the worn items on one slim row with their label beside them;
- Filter and Surprise me on the same row as search (icons only on phones);
- while the clothes are scrolled, the worn row slides away (the figures show what is worn) and comes back at the top; only when there is plenty to scroll, so it cannot flicker.
Result: controls 34% of the panel at the top (items area 290 to 389 px), 27% while scrolling (433 px). Phone: the switch spans the top, Shopping list and Clear all under it. Item details keep the top row; the shopping list and saved looks hide it as before. Checked in the browser pane at 1280 x 680 and 375 x 812.

**Hat and hood test (2026-11-30).** Codex ran the D41 test (the 5 hats in full, the cut-outs of 69, 106 and 13 again; dressed pictures of 13, 69 and 106 unchanged). Hats: Jason's cap (85) and bucket hat (86) no longer perch above the hair, the beanie (36) and Lucia's bucket hat (61) sit lower with the band or brim at the forehead, Lucia's cap (11) is about as before (it already sat well); 85 still rides a little high at the front. All five cut-outs are clean, and the builder hides the hair 61 shows beside its crown. Hoods: the band of hood across the neck is gone on 69 and 106, and the T-shirt (13) keeps a clean neckline. Comparisons: `pipeline/compare/hat_test.jpg`, `pipeline/compare/hood_test.jpg`. 89 layers now. The owner kept both prompt changes (D44); `START_HERE.txt` has the normal paste again.

**Face kept in front of hoods and collars (D43, 2026-11-30, owner: "Heat Pullover Hoodie and Camnut Hoodie both cover Jason's face partially").** The dressing step draws Jason's head slightly lower than the display figure, so a hood that sits under the jaw in the dressed picture lands on the jaw and chin on screen (Lucia's three hoodies are fine). The figure's outline cannot say where the jaw is (from the front the jaw and chin sit in front of the neck, inside the outline), and a background-free figure from ChatGPT would be redrawn a few pixels off, while keying the flat backdrop already gives the exact outline. So the owner made a face mask of each display figure in ChatGPT: the face, ears, jaw and chin painted flat green (`pipeline/for_chatgpt/PROMPT_face_mask.txt`, saved as `pipeline/display/<who>_face.png`, never shown). Both line up with the display figures (best shift 0 px, one piece following the real jawline and stopping at the neck); ChatGPT left Lucia's eyes, lips and a few strands unpainted, so holes enclosed by the green count as face (a first version filled each row edge to edge, which bridged her cheek and ear and took the tip off a shirt collar; replaced).
- *Builder:* tops, layers, jackets, one-pieces, outfits and chains are not drawn over the lower half of the face (from the middle of the mask down: cheeks, jaw, chin). The upper half is left so a cap that comes with an outfit keeps its brim; hats, glasses and masks are other slots and untouched. Without the mask files nothing changes. The mask is built once per figure (about 100 ms for both).
- *Checked* on all 50 finished torso layers: 6 touch the lower face, the Camnut (178 px), the Heat Pullover (139), the Liberty City Swingers jacket's collar (77) and 1 to 4 px on three others. The first three now sit behind the jaw; the rest look the same. A sliver of backdrop between the Camnut's hood lining and Jason's neck, below the jaw, is unchanged. Comparison: `pipeline/compare/cover_face.jpg`.

**Curated wardrobe queued (D45, 2026-11-30, owner: "prepare a well selected clean job set now to run overnight in codex so i can actually start building cohesive outfits").** The 89 finished layers were random picks for variety, so they do not make whole outfits (Jason: two pairs of jeans, few plain tops; Lucia: 18 tops but few bottoms and shoes). `scripts/curated_jobs.py` queues 101 picks chosen by eye from contact sheets of the renders: plain tees and tanks, blue and black jeans, chinos, linen and suit trousers, joggers, shorts, skirts, simple dresses, white and black sneakers, boots, loafers, heels, sandals, a few shirts, knits, jackets, a blazer and simple accessories, in neutrals (black, white, grey, navy, denim, olive, taupe, ivory) that combine with each other and with the finished layers. Run order is the priority, Jason and Lucia alternating: core tops, bottoms and shoes; then shirts, dresses, skirts and more shoes; then layers and accessories; then more colours of the same basics. Left out: swimwear, bras, bodysuits, Lucia's blazers and plunging one-pieces (a cross-strap romper was swapped for a zipped one), clear materials. `jobs.csv` now holds the finished jobs, the 4 dressed pictures that need only a cut-out (108-111), then the picks (jobs 228-328); the other 113 unstarted batch 3 jobs moved to `pipeline/jobs_later.csv` (old list in `_archive/pipeline/before_curated/`). About 150 generations fit before the image limit (roughly 70 jobs), so the queue is longer than one night on purpose. `AGENTS.md` gets one line: at the usage limit Codex stops the run instead of logging every remaining job in `refused.txt` (cleared; the old lines archived).

**Curated run results (2026-11-30).** Codex finished all 101 curated jobs and the 4 cut-outs of 108-111 in about 85 minutes (01:08 to 02:31) without reaching the image limit: 103 new layers, 192 in all. Contact sheets of every preview, checked by eye:
- *Good:* 98, including all of Jason's tops, jeans and shoes, the jackets, dresses, skirts, the sunglasses, chains, watch, bangles, beanie and both pairs of earrings.
- *Empty layers (4):* Lucia's cuffed jeans (231), beach shorts (259), pleated mini skirt (263) and jersey mini skirt (302). The dressed pictures are right; the cut-out kept her striped bandeau and dropped the clothing, then the finishing step removed the stripes, leaving nothing. 4 of 16 bottoms on Lucia, none on Jason (whose figure has no striped top).
- *Wrong item:* the Braided Leather Bracelet (328) was dressed as a headband with a tie; its render (a loop with a cord) reads as either.
- *Refused (2):* the cut-outs of the High Waist Bike Shorts (269) and the Side Stripe Mini Dress (273): blocked at input as sexual, twice each.
- *Small:* the gold hoops (280) came out cream; the "Black" racer jacket (276) is brown, as its render is.
- The skin strip beside Jason's left shoulder in some previews is the display figure showing past the layer; the builder already cuts it (arms and shoulders under clothes), checked with three tops.

The 4 empty layers and their cut-outs, and the bracelet's layer, cut-out and dressed picture, moved to `_archive/pipeline/redo_2026-11-30/`, so the next run redoes the 4 cut-outs and the bracelet in full; 269 and 273 are retried as usual. 187 layers in the builder.

**Item kind in the prompts (D46) and the second curated round (2026-11-30).** The prompts named no item since D14, so the model guessed what the item was from its picture, which failed twice in this run in two ways: the bracelet became a headband, and in the cut-out the bandeau was taken for the item. The owner suggested using the catalogue category.
- *Prompts:* `1_dress.txt` adds after the image 2 line: "Kind of item: ITEM_KIND. The kind tells you where the item is worn; image 2 decides everything else about it." `2_cutout.txt` adds: "The item to keep is of this kind: ITEM_KIND. The striped underwear is never the item." ITEM_KIND is the catalogue type and category, for example "Bracelets (Accessories)" or "Mom Jeans (Bottoms)". The name is left out: its colour words can disagree with the picture (the brown "Black" racer jacket) and its invented brand words could end up printed. The previous prompts are in `_archive/pipeline/prompts_before_D46/`.
- *How Codex gets it:* `tools/jobs.py JOB` writes `work/JOB/1_dress.txt` and `work/JOB/2_cutout.txt` (the prompt files with the kind filled in, nothing else changed) and `AGENTS.md` says to use those. The kind is taken from `jobs.csv` as it stands, so a type that is a shop label (such as "Froogal Sleeveless Tops") goes in as it is; batches should stick to clothing types.
- *Test:* the 6 cut-outs and the bracelet run first in the queue, so they show whether the line helps before the rest of the run is judged.
- *Round 2 queued:* `scripts/curated_jobs.py` adds 204 picks, again chosen by eye from contact sheets: more shoes (canvas, suede and court sneakers, Chelsea and logger boots, brogues, loafers, ballet flats, platform and knee-high boots, sandals, slides), jackets (suede bomber, biker, racer, Harrington, chore, denim, track, blazer), more bottoms (regular, slim, loose, baggy, bootcut and wide-leg jeans, cargos, chinos, linen and suit trousers, joggers, shorts, skirts), shirts, polos, knits, hoodies, five dresses and skirts for Lucia, then caps, hats, sunglasses, watches, chains, earrings and bracelets, then more colours of the same pieces. Three picks that looked risky for the filter were swapped out (a T-shirt dress with a shell print on the chest, a zipped romper with a deep neckline, a bra-like cropped tank). The script now keeps the job number of a pick that is already unstarted (the bracelet, and four parked batch 3 jobs), keys jobs by character and item so a unisex item can be queued for both, and rebuilds `jobs_later.csv` instead of appending to it. `jobs.csv`: 187 finished, 6 cut-outs, then 209 jobs (328, then 329-532 and the four parked ones); 109 parked jobs remain in `jobs_later.csv` (old lists in `_archive/pipeline/before_round2/`).

**Local server open to the network (2026-11-30).** `python3 -m http.server` listens on every address by default and the Mac's firewall is off, so while it ran, any device on the same network could read any file in the repo, `.env` included (checked from the Mac's own network address). `.claude/launch.json` now binds it to 127.0.0.1. The site going down was not a crash: the Claude app stops the preview server it started when it tidies up the session.

**Hairstyle test set up (D47, 2026-11-30).** The owner's `gtafits-hairstyles.zip` (in `assets/source/`) holds 348 pictures: 90 hairstyles for Lucia, 68 for Jason, 68 creative styles, 43 facial hair styles and 79 hair and facial hair colours. They are 256 px, each style on a grey display head turned three-quarters, in a neutral dark brown, since the game picks the colour separately (a few creative styles are dyed). `scripts/organise_hair.py` unpacks them to `assets/hair/<jason|lucia|shared>/<type>/<name>.webp` with `assets/hair/catalog.json`, using the 8-character code in each picture's address as the id, like the clothing.
- *The base:* a hairstyle is a layer over the figure, so a style shorter than the figure's own hair would show the old hair under it (Lucia's high ponytail and curls). Each character gets a short-hair copy of the display figure from ChatGPT, with the game's own Buzz Cut (both characters have one in the set) attached as the reference picture, in the character's own colour (`pipeline/for_chatgpt/PROMPT_buzz_base.txt` with `<who>_buzz_cut.png`, saved as `display/<who>_buzz.png`). A first version described the cut in words; the owner pointed out that one of the real hairstyles should be used. A buzz cut is under every style, undercuts and fades show it where they are shaved, and the Buzz Cut itself needs no layer: it is the base. The hairstyle is put on this same figure (not the striped dressing copy: there is no clothing to tell apart from underwear, and the hair is then drawn on exactly the head shown under it), and the builder will show the layer over it.
- *Dressing prompt* (`prompts/hair_1_dress.txt`): image 2 is a hairstyle on a grey display head turned three-quarters; only the hair and anything worn in it count, shown from straight in front on the unchanged head (which must not turn to match), at its real size (each length reaches the same point: eyebrows, jaw, shoulders, chest), with the same cut, sections tied up, texture, braid count, loose strands and accessories. Colour: the person's own natural colour (the buzz cut keeps it), unless image 2 is clearly dyed. Hairline: the person's own, unless a fringe covers it or a style shaves it.
- *Cut-out prompt* (`prompts/hair_2_cutout.txt`): keep every part of the hair longer or fuller than in image 2 (the buzz-cut base) and anything worn in it; take away the person, the backdrop and the buzz cut that image 2 already has; gaps between strands and braids stay open; no hair drawn behind the head or neck; strand ends and flyaways kept as fine as they are.
- *Jobs:* `scripts/hair_jobs.py` writes `pipeline/hair_jobs.csv` (same columns as `jobs.csv`, jobs H1-H12) and the pictures, on white at 512 px. Jason: Crew Cut, Side Part Curtains, Long Wavy Ear Tuck, and the hard ones Shaggy Rock Star (volume, flyaways), Tied Box Braids (thin braids, gaps) and Platinum Undercut Mullet (dyed, shaved sides, hair behind the neck). Lucia: Long Wavy Side Part, Straight Bob, Pixie Cut, and the hard ones Voluminous Curls, Goddess Box Braids and Twin Bun & Tied Headband (Leopard Print) (buns and a printed headband seen from the front). `tools/jobs.py` and `tools/preview.py` take the H numbers: hair jobs get the hair prompts, no stripe check, a preview on the short-hair base, and no manifest entry until the builder has a hair slot. `AGENTS.md`: hair jobs only when asked; `START_HERE.txt` has a HAIR TEST paste.
- *What the test should settle:* whether the hair lines up with the head (the dressing step drew Jason's head slightly low, D43), whether a three-quarter picture turns into a believable front view, whether fine strands survive the cut-out, and whether Lucia keeps her auburn. Builder: a hair slot drawn over tops and jackets and under hats (the hair-under-hat rule then applies to the hair layer), with the short-hair figure under it; colours could later be a tint.

**Short-hair bases checked (2026-11-30).** The owner made both in Codex from the paste in `START_HERE.txt`. Jason's lines up with his display figure (face best shift 0 px across, 1 px up; body and backdrop within 1 level); the cut matches the game's Buzz Cut. Lucia's lines up exactly (best shift 0, 0) and keeps her auburn colour; her ponytail and loose curls are gone and her ears and neck show. Her picture is about 2 levels darker on the body and 3 on the backdrop (112 against the stage's 115), so the builder should key the base's flat backdrop to transparency when it shows it, or a faint rectangle could show behind her. Comparison (original, base, difference, the game's Buzz Cut): `pipeline/compare/buzz_bases.jpg`.

**Hair test results (2026-11-30).** Codex made all 12 (none refused). Checked by eye, and each layer measured against its own dressed picture and laid over the short-hair base (`pipeline/compare/hair_test_jason.jpg`, `hair_test_lucia.jpg`, and head close-ups `hair_test_*_heads.jpg`):
- *The method works.* The dressing step turned every three-quarter picture into a believable front view on the unchanged head, at the right size, with the cut, parting, texture, braids, buns and the leopard headband carried over. Because the hair is drawn on the same figure it is shown on, the hairline meets the forehead and ears with no seam and no shift: 10 of 12 layers line up with their dressed picture at 0 px. Strand ends and flyaways survive the cut-out as soft edges (no stray pieces anywhere).
- *Good (10):* Crew Cut, Long Wavy Ear Tuck, Shaggy Rock Star, Tied Box Braids, Platinum Undercut Mullet (Jason); Long Wavy Side Part, Straight Bob, Voluminous Curls, Goddess Box Braids, Twin Bun & Tied Headband (Lucia). Three of the six hard ones passed outright.
- *Cut-out redrawn (2):* Side Part Curtains (H3) and Pixie Cut (H6). Their dressed pictures are right, but the cut-out drew a different, bigger hairstyle (a sweep over one side; longer spikes): mean difference about 40 levels against the dressed picture, against 6 to 18 for the others. Both cut-outs moved to `_archive/pipeline/hair_redo_2026-11-30/`, dressed pictures kept, so the next hair run redoes only the cut-out. If they redraw again, the cut-out prompt needs a firmer line against restyling.
- *Colour:* Lucia keeps her auburn in all six. Jason's hair comes out medium brown, lighter than his own dark brown, in four of six (the dressed pictures already are), and the Long Wavy Ear Tuck layer picked up lighter streaks; the "Platinum" mullet's picture is barely platinum, and the result is brown. A darker tint in the builder, or a firmer colour line, would fix it.
- *Next:* redo H3 and H6, then a hair slot in the builder (over tops and jackets, under hats, the short-hair figure under it with its backdrop keyed), then queue every style.

**Hair cut-outs redone (2026-11-30).** The redone cut-outs of Side Part Curtains (H3) and Pixie Cut (H6) match their dressed pictures (mean difference 11 and 9 levels, like the other ten); the curtain fringe is a touch shorter than in the dressed picture. All 12 test styles are now good, with the cut-out prompt unchanged. Comparison (dressed, first cut-out, redo): `pipeline/compare/hair_redo.jpg`.

**Hair slot in the builder (2026-11-30, owner: "Hair slot first").** The 12 test styles are wearable on the site.
- *Loading:* `web/js/app.js` also reads `pipeline/hair_jobs.csv` and `assets/hair/catalog.json` (both optional). Hair jobs get the slot `hair`, the browse group Hair (after Shoes) with the kind Hairstyles, the hair picture as their render, no price, and "A hairstyle, not sold in shops" under How to get it.
- *Cards:* `tools/manifest.py` now covers `hair_jobs.csv` too, and a hair card is the character's head and shoulders wearing the style (the short-hair base with the layer over it, backdrop made transparent), since hair on its own reads as a wig. `tools/preview.py` updates the manifest for hair jobs as for clothing.
- *Drawing:* with a hairstyle on, the figure is the short-hair base (`figureSrc` in `core.js`) and the hair layer is drawn over tops, jackets and chains and under masks, earrings, glasses and hats (`DRAW`). Under a cap, hat or beanie the hair layer gets the same cut as the figure's own hair (nothing above the hat or beside its crown down to its band or brim), so long hair hangs below the brim and nothing sticks out above it. The base's flat grey, 3 levels darker than the stage on Lucia's, is cut away where it reaches the canvas edge (`backdropMask` in `cover.js`), so no rectangle shows.
- *Elsewhere:* a hairstyle shows in Wearing and in share links and saved looks, but not in the shopping list, its counts, the outfit total or the saved picture's item count; Surprise me keeps the current hairstyle.
- *Checked* in a headless browser at 3x (covers off and on, `pipeline/compare/hair_builder.jpg`): Shaggy Rock Star with a T-shirt and racer jacket, and with a beanie; Long Wavy Ear Tuck with the jacket; Goddess Box Braids with a tank and cropped denim jacket; Long Wavy Side Part with a cap; Twin Bun & Headband with a tank. Hair falls over the jacket collars naturally, sits under the cap and beanie, and the stage shows no edge around the base. Share link round trip, saved picture (no darker grey from the base) and the shopping list counts checked in the browser pane; no console errors.

**Shoulder cut on sleeveless tops fixed (2026-11-30, owner: "look at Slinger Tank on lucia, shoulder").** With covers on, a block of Lucia's right shoulder and upper arm was missing beside the Slinger Tank (318). Cause: the sleeve rule (under-layers and figure beyond a sleeve's outer edge) counts a garment as sleeved on a side if any part of it reaches past the body's side below the armpits, and the tank's hem flares 11 px past her hip for 3 rows, 246 px below the armpit. Above the armpit the rule then hid everything outside the tank's edge, her shoulder and arm. Now a side counts as sleeved only if the garment reaches past the body's side within 120 px below the armpit; real sleeves do so within 0 to 70 px (short sleeves) or all the way down (long). Every covering mask of the 137 finished tops, layers, jackets and one-pieces was compared before and after: only the tank and the Eris Basketball Jersey (109, the same flaw on her other side) change. Comparison: `pipeline/compare/tank_shoulder.jpg`.

**Hair cards and README screenshots (2026-11-30).** The owner found the hair cards "cut off not nicely": each was a square floating inside the card's margin, cut straight across the shoulders, with the head at a different size on every card. A hair card is now a bust with the same framing for every style of a character (the head the same size, cut across the chest), standing on the card's bottom edge and filling the card (`img.bust` in `app.css`, also in the item details); only hair that rises or spreads beyond the frame makes it bigger. The manifest version now also follows the card picture, so a new card picture is fetched even when the layer is unchanged. The README screenshots (`scripts/screenshots.py`) now show the owner's outfit: Jason in Tied Box Braids, black crew neck T-shirt, black linen chino shorts, gold Cuban chain, browline shades, digital watch and flip flops; Lucia in a Straight Bob, black scoop neck tank and chino shorts, gold chains and bangles, silver hoops, cat eye shades and ankle boots. The item details shot shows the black T-shirt (14 shops). The previous shots are in `_archive/docs/images_2026-11-29/`.

**Layering research (2026-11-30, owner: "stacking tshirts shirts and jackets is not possible, and there are a lot of edge cases here I kind of wish we could handle").** Findings and a proposal in `docs/research/layering.md`. In short: the game layers by toggles on an item (an undershirt under an open shirt or hoodie, a shirt over a T-shirt) and Wear Styles (open or closed, hood, tucked); its 50 listed outfits never stack three upper layers; it greys out socks with flip flops. The builder already stacks a T-shirt, shirt and jacket (`pipeline/compare/stack_check.jpg`) but cannot put two pieces of one group together (a shirt under a sweater, a flannel over a hoodie, a cardigan over a dress). Proposed: split shirts from knits with the order read from whether the shirt is worn open, open pieces over one-pieces, socks off with open footwear. Waiting on the owner.

**Cleaner stacking built (D48, 2026-11-30).** Built while Codex was running round 2, so nothing in `pipeline/` was touched: whether a garment is worn open is read in the browser from its layer (`isOpen` in `cover.js`: see-through down the body's centre line for over 30% of the chest band; cached).
- *Slots* (`scripts/classify_items.py`, `web/slots.json`): button shirts move from the layer slot to a new **shirt** slot (150 for Jason, 60 for Lucia); hoodies, sweatshirts, cardigans and jerseys stay in **layer**. Both still browse under Shirts & hoodies. One-pieces and full outfits take the shirt slot too; flip flops, sandals, slides, thongs and mules take the socks slot (espadrilles do not).
- *Drawing* (`stage.js`): a shirt is drawn under the layer and covered by it (collar and hem show, as under a sweater), or over it and covering it when the shirt is worn open (a flannel over a hoodie). The order is settled once the shirt's layer has loaded; the stage is drawn again if it is open.
- *Dresses* (`app.js`): a one-piece no longer takes off an open shirt or cardigan, and an open one no longer takes off the one-piece; closed ones still do. Saved and shared looks are trusted as they were made. A saved outfit with a shirt in the old slot is moved to the new one.
- *Sleeve trim fixed on the way:* a sweater's sleeve that lies against the body never counted as "carrying on" in the sleeve rule, so slivers of a T-shirt or shirt sleeve showed beside it near the armpit. A sleeve now also carries on where the garment covers most (60%) of the figure's arm in that row. Of 162 finished garments, 42 sleeved ones change (the under-layer and the figure's shoulder strip are now cut above the armpit, as for other sleeves); tanks and crop tops do not. A first try (the garment reaching 20 px past the body's side) cut Jason's arm beside the Muscle Tank and was replaced.
- *Checked:* the rules in the browser (T-shirt, closed shirt and sweater all kept; hoodie and open shirt; dress with an open cardigan and an open linen shirt; a closed hoodie still takes the dress off; flip flops exclude socks, espadrilles do not), and renders: `pipeline/compare/stack_new.jpg` (T-shirt, shirt and sweater; open shirt over a hoodie and over a sweatshirt; dress with cardigan; dress with linen shirt), `sweater_sides_before.jpg`, `sleeve_rule_after.jpg`. No console errors.

**Style tags (D49, 2026-11-30).** The owner's data says which shops sell each item and what kind each shop is: Formal (Nola, Ferruccio Tucci), Sportswear (Eris, Alpha Sports, Endzone), Swimwear (De'Luge), Thrift (five stores), Footwear (four) and a broad "Casual & Street" (155 shops, from fashion brands to gas stations). `scripts/build_shops.py` turns that into style tags on each item in `web/shops.json`:
- *From the shop's kind:* Formal is Smart, Sportswear Sporty, Swimwear Beach, Thrift Vintage.
- *From the shop itself* (one line per shop, inside "Casual & Street" and Footwear): Podium Sports and the gyms Sporty; Flip Flop House, Wonder Whale, the surf shop and every souvenir stand Beach (clothing only: they sell every kind of accessory); Stock 305, Suburban, Urban Legendz and Drip Drops Street; MID, This / That, Slinger and Callus Casual; the gun, hunting and outdoor stores Outdoor. Gas stations, groceries, electronics and golf shops sell merch and sunglasses and give no style.
- *From the item's type:* dress shirts, blazers, tailored, evening and suit trousers, brogues, heels and our Smart & flats kind are Smart; track pants, sports bras, jerseys, leggings and the Eris Elite and Origins lines Sporty; swimwear and flip flops Beach.
- An item sold in four or more styles of shop goes with anything and gets none (mostly sunglasses sold everywhere). An item can have more than one (a plain black crew neck T-shirt is Smart and Casual: Nola and Ferruccio Tucci sell it too).
- Catalogue: Vintage 882, Casual 723, Beach 625, Sporty 598, Street 420, Smart 322, Outdoor 191; 660 with none. Finished layers: Casual 96, Smart 32, Vintage 29, Sporty 27, Beach 17, Street 16, Outdoor 4.
- *Builder:* a Style row in the Filter panel (Any or one style; counts on the Filter badge; Reset clears it). Items without the style are hidden; hairstyles are never hidden by style or price. Surprise me follows it: with Smart, Jason gets outfits like a polo, chinos, the suit jacket and Chelsea boots. Item details list the item's styles. Checked in the browser pane: Smart for Jason shows 19 finished garments (polos, crew neck T-shirts, dress shirts, chinos, pressed and linen trousers, the suit jacket and blazer, loafers, brogues, Chelsea boots, aviators), no sportswear; no console errors.
