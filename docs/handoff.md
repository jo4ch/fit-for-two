# Handoff: where the project stands

Rewritten 2026-11-29 after the project was cleaned up around the method we are keeping. Read this first, then `CLAUDE.md`. `docs/spec.md` is the full history: §33-§34 describe the current method and builder; earlier sections are research and rejected approaches (their file paths now live under `_archive/`, see below).

## What this is

A free fan web app for building outfits for Jason and Lucia, shown on the characters. Each clothing item becomes one transparent 1024×1536 PNG layer that sits exactly on the character; the builder stacks layers. Clothing and accessories, with hairstyles being tested (D47); no makeup or tattoos.

## The method (the "figure route")

ChatGPT's image model, driven by ChatGPT Codex, from the folder `pipeline/` (opened in Codex on its own; it reads `AGENTS.md`). Per item, two image generations and a finishing script:

1. **Dress**: attach `figures/<who>.png` (the character with **magenta-and-lime striped underwear**, a dressing-only copy) and the item picture `items/…png`, prompt `prompts/1_dress.txt` with the item's kind filled in (`work/JOB/1_dress.txt`, written by `tools/jobs.py JOB`, D46). Output `work/JOB/1_worn.png`.
2. **Cut out**: attach `1_worn.png` and the same striped figure, prompt `prompts/2_cutout.txt`: take away backdrop, skin, face, hair and the striped underwear; keep everything worn, things on the face or hair, and the feet inside footwear; openings stay empty (no ghost-mannequin insides). Output the layer `out/<who>/<item id>.png` (Codex only turns a flat background colour into transparency).
3. **Finish**: `tools/preview.py JOB` removes any separate leftover piece of the striped underwear (D24), records a feet colour factor for footwear in `out/tone.json` (D25), and writes the preview `previews/…jpg` (dressed | layer on the display figure | layer on a checkerboard).

`display/<who>.png` are the normal figures the builder and previews show (`display/<who>_face.png`: the owner's ChatGPT face masks, face painted flat green, read by the builder only, D43); `figures/<who>.png` are the striped copies (lined up with the display figures to within 2-4 px; Jason's remade with half the brightening, spec §34). Framing: the figures are the owner's originals (`assets/figures/full-size/`) scaled to 0.92 and placed at x=41, y=123 on 1024×1536, leaving room above the head.

Owner's paste: start a **new** Codex chat for each run (an old chat keeps old instructions), then the line in `START_HERE.txt`, normally `Do the rest of the jobs, then run .venv/bin/python tools/sheet.py. If a job already has work/JOB/1_worn.png, keep it and do steps 2 and 3 only.`

## The owner's rules: do not break these

- **Everything fixed except the item picture and its kind**: one striped dressing figure per character, the two prompt files word for word except one line naming the item's catalogue type and category ("Bracelets (Accessories)"), which `tools/jobs.py` fills in (D46); no item name, colour or other item-specific wording, no inputs chosen per item. Bulk job for ~4,700 layers.
- **No wording that says the items come from a video game** (Codex refused). The prompt only says brands and logos are fictional.
- **The image model does the dressing and the removing.** Code may only turn a flat background colour into transparency and drop stray striped pieces. **Claude does not make or edit images**; figure or backdrop changes are made by the owner in ChatGPT.
- **No automated quality checks** (D20): the owner judges previews by eye. Codex makes each picture once and never redoes a step.
- **Keep Codex's instructions short and plain.**
- **ChatGPT's safety filter is strict about Lucia**: keeping cleavage skin in cut-outs and smaller underwear on her figure were both blocked (D30-D31). Avoid wording about skin, chest or less fabric.
- **Budget £40 total**, £20 spent (ChatGPT Plus, 2026-11-28).
- Do not crawl or bulk-download from item sites, do not work around bot protection, do not use extracted or leaked game files. Source files come from the owner (`assets/source/`).

How the owner likes to work: short, direct answers; show pictures; measure before claiming; say plainly what is untested; do not over-engineer. Record every decision in `docs/spec.md` (§10 table and the newest section).

## State right now (2026-11-30)

- **Jobs:** 402 in `pipeline/jobs.csv`; 187 layers done. The first curated round (D45) finished overnight on 2026-11-30 without reaching the image limit (103 layers in 85 minutes; 4 empty cut-outs and a bracelet worn as a headband were set aside, 2 cut-outs refused). **Queued: the 6 cut-outs (231, 259, 263, 269, 273, 302), the bracelet (328), then the second curated round of 204 picks (329-532 and 4 parked jobs)**, all with the new item kind line in the prompts (D46); the redos come first and are its test. 109 random batch 3 jobs wait in `pipeline/jobs_later.csv`.
- **Hair test (D47):** 12 hairstyles queued in `pipeline/hair_jobs.csv` (H1-H12, half of them hard). The short-hair bases `display/<who>_buzz.png` line up (Lucia's backdrop is 3 levels darker: key it in the builder). The test ran: all 12 good after one cut-out redo (H3, H6), hairlines seamless. Jason's hair comes out lighter than his own. The builder has a hair slot (Hair group; hair over clothes, under hats, on the short-hair base). Next: queue every style (with a firmer colour line for Jason first). No hair slot in the builder yet. Next run: the normal paste in `START_HERE.txt`, in a NEW Codex chat; Codex stops at the image limit.
- **Works:** tops, layers, jackets, dresses, bottoms, hats, sunglasses, chains; footwear keeps its feet and the builder hides the figure's feet under it; heels work.
- **Known and accepted:** Lucia's bandeau shows in very deep necklines (halterneck, scoop neck), except the 08 dress whose layer hides it; Jason's left shoulder shows a thin strip beside some tops in the previews (the builder cuts it, checked 2026-11-30); a sliver of backdrop between the Camnut hoodie's hood lining and Jason's neck; Lucia's white Scoop Neck Tank (241) shows her nipples through the fabric; kept foot skin is lighter than the figure (matched on screen by `tone.json`); grey items on the grey backdrop are untested at scale; clear materials (acrylic) unsolved.

## The builder (`web/`)

Static page, no build step: `index.html`, `css/app.css` and nine classic scripts in `js/`. `web` server in `.claude/launch.json` (port 5178, serves the repo root, bound to 127.0.0.1 so only this Mac can reach it; the Claude app stops it when it tidies up a session), open `/web/`. It reads `../pipeline/` (layers, display figures, jobs, tone, manifest) and `../assets/` (item renders and catalogue, map tiles, shop icons). Data files: `slots.json` (`scripts/classify_items.py`: 15 slots incl. separate shirt and hoodie/knit slots over tops, what each item takes over, 11 browse groups with kinds, for all 4,215 items) and `shops.json` (`scripts/build_shops.py`: price, shops and style tags from the owner's gtafits data; run it after `classify_items.py`).

Features: Jason and Lucia side by side at real heights (6'1", 5'3") or one at a time, animated switch; Jason/Lucia tabs; Wearing row with the outfit total (opens the shopping list) and Clear all with Undo; search, category pills and kind sub-filters, Filter panel (sort, style, price, shop; D49) and Surprise me; uniform cards with each finished item's own cut-out, finished items first, Coming soon after a divider; item details as a fixed panel view with a "Sold at" map (real shop icons, zoom and pan animated, branches told apart) or how to get it; a shopping list for Jason, Lucia or both (fewest shops in the shortest order on a numbered route, ticks for items already got, copy as text); Share (link that rebuilds both outfits, saved picture of the stage with totals); saved looks; outfits, ticks and looks saved in the browser; under-layers, arms, legs, hips and hair under a hat cut on screen where clothes cover them, and hoods and collars kept behind the jaw and chin (D36-D41, D43, `?cover=0` to compare); hairstyles (Hair group, D47): drawn over clothes and under hats on the short-hair base, not in the shopping list; stacking (D48): a shirt under a hoodie or sweater, or over it when worn open, open pieces over dresses, no socks with open footwear; outfit changes crossfade only when every layer is ready; undo when items come off on their own; first-visit hint; About with a fan-project disclaimer; phone layout with the stage kept on screen. Start-up reads `out/manifest.json` (finished layers and card thumbnails, written by Codex's finishing step) and loads layers only when worn.

## Next

1. Run the queue (normal paste in `START_HERE.txt`). Check the 7 redos first: they show whether the kind line (D46) helps; then the round 2 previews. Later, add `jobs_later.csv` back (check its types first: some are shop labels). Hair: check the bases line up with the display figures, run the hair test, judge it; if it holds, add a hair slot to the builder. Open: an approach for Lucia's open blazers and swimwear.
2. Bulk run: a script that builds `jobs.csv` and `items/` for the whole catalogue from `assets/items/catalog.json`, in batches, with a refused list and resuming.
3. Builder: loading placeholders and paging for the full catalogue once thousands of layers exist.
4. Open questions: how much of the Plus/Codex allowance a batch uses (ask the owner); one generation instead of two (D16) to halve cost.

## File map

- `pipeline/`: the layer factory (Codex folder): `AGENTS.md`, `START_HERE.txt`, `jobs.csv`, `prompts/`, `figures/` (striped), `display/` (normal), `items/`, `tools/` (`jobs.py` also writes each job's prompts to `work/JOB/`, `preview.py`, `sheet.py`, `manifest.py`), `work/`, `out/`, `previews/`, `compare/` (comparison pictures referenced in the spec), `for_chatgpt/` (figures and prompts the owner uses in ChatGPT), own `.venv`.
- `web/`: the builder (`index.html`, `css/app.css`, `js/*.js`, generated `slots.json` and `shops.json`).
- `docs/`: this file, `spec.md`, `how-it-works.md`, `images/` (README screenshots), `research/`.
- `assets/items/`: 4,215 item renders (512 px WebP) and `catalog.json`/`.csv`. `assets/hair/`: 348 hair pictures (256 px WebP) and `catalog.json`. `assets/map/leonida-v1/`: map tiles z0-7 (from the owner's zips; `info.json` describes the coordinate square, written for the z0-5 zip). `assets/figures/`: the owner's full-size base figures and the prompt that made them. `assets/shop-icons/`: the owner's shop map pins, one per shop type. `assets/source/`: the owner's original files (`gtafits-clothing-data.json`, the image and tile zips).
- `scripts/`: `classify_items.py`, `build_shops.py`, `add_jobs.py` (picks a varied batch and writes its jobs and item pictures), `curated_jobs.py` (queues the curated wardrobe in priority order), `organise_hair.py` (one-off, built `assets/hair/`), `hair_jobs.py` (queues hairstyle jobs in `pipeline/hair_jobs.csv`), `organise_items.py` (one-off, built `assets/items/`), `screenshots.py` (README screenshots, headless Chromium). Run with `.venv/bin/python`.
- `_archive/`: everything superseded, at the same relative paths it used to have: `_archive/codex_run/` (the mannequin route, spec §28-§32), `_archive/prototype/` (earlier experiments), `_archive/tools/` (earlier scripts), `_archive/root/` (loose early test pictures), and the previous `HANDOFF`/`CLAUDE.md`. A path like `codex_run/_run1/` in the spec is now `_archive/codex_run/_run1/`. Old names: `codex_figure_test/` is now `pipeline/`, `prototype/poc/` is now `web/`, `tools/` at the root is now `scripts/`.
- Git: `assets/`, the pipeline's working folders, generated JSON and `_archive/` stay local (see `.gitignore`); the repo holds code, prompts, docs and screenshots.
- `.env`: keys; never print or commit it.
