# How it works

Fit for Two shows any item from Jason's and Lucia's wardrobe on the characters themselves. The catalogue has 4,215 items, each with one product picture on a plain background. The goal was a polished outfit builder where clothes look worn rather than pasted on, built without game files and on a budget of about £40 for the whole clothing set.

This page covers the method that stuck, the builder that displays it, and the problems solved along the way. The full record, including every rejected approach and the reasons, is the decision log in [spec.md](spec.md).

## 1. Finding a method

Four routes were tried before the current one:

| Approach | Result |
| --- | --- |
| Product pictures on a mannequin silhouette, no AI | Worked mechanically, but looked flat. Rejected as not polished enough. |
| Hosted open-weights image model (FLUX.2 klein on Cloudflare Workers AI) | Free tier, but it did not hold the figure or the item's colours and prints. Failed on quality. |
| ChatGPT dressing a neutral mannequin per character, with the clothes cut out by local code | The fit was good, but the code cut-out was not clean enough, and dressing the real figures looked better still. |
| ChatGPT dressing the **real character figures**, and also doing the cut-out | Kept. The best fit and fidelity, and it runs in bulk under a ChatGPT Plus subscription. |

The deciding constraint was cost: per-image API pricing put the full catalogue at $100-400, while a subscription driven by ChatGPT Codex brings it within budget.

## 2. The layer pipeline

Each item becomes one transparent 1024 × 1536 PNG that lines up exactly with the character's display figure. `pipeline/` is the folder opened in ChatGPT Codex; [AGENTS.md](../pipeline/AGENTS.md) is the whole instruction set it follows for every row of `jobs.csv`.

**Everything is fixed except the item picture.** One dressing figure per character, the two prompt files used word for word, no item names or descriptions and no inputs chosen per item. The one exception is a line naming the kind of item from its catalogue type and category ("Bracelets (Accessories)"), filled in by `tools/jobs.py`, so the model knows where the item is worn and what to keep in the cut-out. That rule keeps the bulk run predictable: a prompt change is tested on a varied set of items, including ones that failed before, never tuned for a single item.

1. **Dress.** The image model gets the character figure and the item picture and generates the figure again wearing the item ([prompts/1_dress.txt](../pipeline/prompts/1_dress.txt)). Most of the prompt is about what must *not* change: canvas, framing, pose, body outline, the asymmetry between left and right, lighting. Without that, the model slims bodies, straightens feet and re-lights the picture, and the layer no longer fits the display figure.
2. **Cut out.** The model gets the dressed picture and the bare figure and removes everything that isn't the item: backdrop, skin, face, hair and underwear ([prompts/2_cutout.txt](../pipeline/prompts/2_cutout.txt)). Codex only turns the flat background colour into transparency.
3. **Finish.** [tools/preview.py](../pipeline/tools/preview.py) cleans up, measures and writes a preview for review by eye.

### The striped underwear

The dressing figures wear **magenta and lime striped underwear**, a pattern no real garment has. It does two jobs:

- The cut-out prompt can name it plainly as something to remove, which is far more reliable than describing skin-tone underwear.
- If a piece survives the cut-out, it is easy to find with code: the finishing step labels the layer's connected pieces (`scipy.ndimage.label`) and drops any piece that is mostly magenta and lime in roughly equal parts. Nothing else in the layer is touched.

The builder never shows these figures. It uses separate display figures without the stripes, lined up with the striped copies to within a few pixels.

### Prompt lessons

A few rules came from failures in batch runs, each fixed in the shared prompt rather than per item:

- **Headwear** sat on top of the hair like a lid. The dressing prompt now says a hat is worn on the head itself, its band about a finger's width above the eyebrows, at true size.
- **Hoods and collars** were drawn all the way round, including the part the neck hides. The cut-out prompt now says whatever the body hides stays hidden, and the neck stands in front of the back of a hood or collar.
- **Footwear** keeps the feet inside it (otherwise the shoe floats), and the finishing step records a colour factor so the builder can match those feet to the figure's skin tone.
- **Plain wording.** Codex refused jobs when the prompt said where the items come from, so prompts describe a person and a clothing item only. Wording about skin or less fabric also tripped safety filters, so it is avoided.

### Review, not retry

Codex makes each picture once and never redoes a step on its own. Quality is judged by a person looking at previews and a contact sheet ([tools/sheet.py](../pipeline/tools/sheet.py)); failures go back into the job list deliberately. This keeps image allowance spending predictable and stops the model from "fixing" results in ways that break alignment.

At the end of each job, [tools/manifest.py](../pipeline/tools/manifest.py) records the layer's version, bounding box and a 256 px card thumbnail in `out/manifest.json`.

## 3. The builder

`web/` is a static page: plain HTML, one stylesheet and nine classic scripts sharing one scope. No framework, no bundler, no build step.

### Loading

Start-up fetches five small files in parallel: the job list, the catalogue, slot rules, shop data and the layer manifest. Item cards show the manifest's thumbnails, and a full-size layer is downloaded only when an item is worn. The first version probed every layer file on load; moving to the manifest cut start-up transfer from about 67 MB to about 4 MB.

### Stacking and slots

Every item has a slot (socks, feet, bottom, wrist, top, one-piece, outfit, layer, neck, outer, mask, ears, eyes, head), and layers are drawn in that order. Slot rules, generated by [scripts/classify_items.py](../scripts/classify_items.py) from the catalogue, say what each item takes over: a dress removes the top and bottom, a full outfit removes almost everything, a shirt can't go over a dress. When putting something on removes other items, an undo toast offers them back.

Both characters are drawn at their real heights (6'1" and 5'3") side by side, or one at a time.

### Covering what clothes hide

Each layer is generated on the bare figure, independently of every other item. Stacked together, a T-shirt sleeve can be a little wider than the jacket sleeve over it, and a bare arm can peek out beside a long sleeve. The builder fixes this on screen, per pixel, without changing any image:

- **Under-layers.** A garment with sleeves hides what is under it beyond the outer edge of its sleeve and in the gap between sleeve and body, but only while the sleeve continues further down that side, so arms coming out of a short sleeve are left alone. A front opening at the body's centre line is never covered.
- **Arms, legs and hips.** The display figure is measured once (backdrop keyed out, row by row): where the arms separate from the body, the arm, leg and torso spans, and the crotch line. Where a garment covers most of an arm or leg in a row and still does a little lower, the part of that limb outside the garment is hidden. Bottoms and one-pieces do the same for the hips.
- **Watches** go under long sleeves; **hair** above and beside a cap's crown is hidden so the cap sits down on the head.
- **Shirts and knits.** A shirt sits under a hoodie or sweater, or over it when the shirt is worn open, read from its layer (a see-through strip down the middle). Open shirts and cardigans can also go over a dress.
- **Hair.** A hairstyle is made on a short-hair copy of the figure (the game's Buzz Cut) and shown over that same copy, so no old hair shows under a shorter style and the hairline meets the face exactly. It is drawn over clothes and under hats, with the hair-under-hat cut.
- **Faces.** The dressing step can draw the head a few pixels lower than the display figure, so a hood that sat under the jaw lands on the chin. The figure's outline can't help here (from the front the jaw sits in front of the neck), so each display figure has a face mask, made once in ChatGPT with the face painted flat green. Tops, jackets and chains are never drawn over its lower half.

Each rule builds a mask on a canvas, and the covered layer is drawn through it. `?cover=0` turns the whole system off for comparison.

### Changing outfits without flicker

Masks depend on the layers being decoded, so a naive redraw shows the uncovered state for a frame. Each outfit change builds a complete new frame off screen, waits until every layer in it is ready, then crossfades from the old frame. Frames are opaque, so nothing shows through mid-fade. Switching between both characters and one morphs each figure from its old box to its new one.

## 4. The map

The "Sold at" panel and the shopping list use a small tile map written from scratch (`web/js/map.js`), no map library:

- A 256 px tile pyramid, zoom levels 0 to 7, drawn as SVG images. The level that suits the current scale loads tile by tile as the view moves, while coarser levels stay underneath, so there are no blank gaps. Zoom stops at one pixel of the finest tiles per screen pixel.
- Moves between shops are smooth zoom-and-pan flights, following van Wijk and Nuij's optimal path, which zooms out on long hops and glides on short ones.
- Wheel zoom needs Ctrl or ⌘, so the map never captures normal page scrolling.
- Pins use each shop type's icon; branches that share a name are told apart by compass direction or number.

## 5. Planning the shopping trip

The shopping list answers: which shops sell everything in these outfits, and in what order to visit them?

1. **Fewest shops.** A greedy cover gives an upper bound. An exact search then finds every smallest set of shops that covers all items, branching on the item sold in the fewest shops first, capped in size and node count.
2. **Shortest route.** Candidate covers are shortlisted by a quick nearest-neighbour route length, and the best eight are solved exactly as an open path with Held-Karp dynamic programming (up to 12 stops, nearest neighbour beyond).
3. Items bought by both characters merge into one line with a quantity, and items already ticked as bought drop out of the plan.

## 6. Sharing

A share link stores both outfits as stable item ids in the URL hash (`#look=j:id.id~l:id.id`), so it keeps working as the catalogue grows. "Save image" renders the current stage to a canvas with the outfit totals underneath. Outfits, ticks and saved looks persist in `localStorage`.

## 7. What's next

- Run the remaining catalogue through the pipeline in batches, with a refused list and resume support.
- An approach for open blazers and swimwear on Lucia, where the current prompts run into safety filters.
- Paging and placeholders in the builder once thousands of layers exist.
- A test of local image models as an alternative to the subscription.
