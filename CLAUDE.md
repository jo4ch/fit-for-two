# Fit for Two

Web app for designing outfits for Jason and Lucia (GTA VI) with the outfit shown on the characters.

**Read `docs/handoff.md` first.** It says where the project stands, what works, what is untested and what to do next. `docs/spec.md` is the living requirements and decision log: §33-§34 describe the current method (ChatGPT Codex dresses the real figures and cuts each clothing layer out in two image generations, from `pipeline/`) and the builder; earlier sections are research and rejected approaches. `docs/how-it-works.md` is the short technical overview. Keep them current: record every owner decision in spec §10 and its newest section, and update the handoff when the state changes.

## Layout

- `web/`: the outfit builder, a static page with no build step. `index.html`, `css/app.css`, `js/` (classic scripts sharing one scope, loaded in order: `core`, `map`, `shopping-list`, `share`, `looks`, `filters`, `cover`, `stage`, `app`), `slots.json` and `shops.json` (generated, git-ignored). It reads `../pipeline/` and `../assets/`, so the server serves the repo root.
- `pipeline/`: the layer factory the owner opens in ChatGPT Codex: `AGENTS.md`, `START_HERE.txt`, `jobs.csv`, `prompts/` (the two fixed prompts), `figures/` (striped dressing copies), `display/` (normal figures, their face masks and short-hair bases), `items/`, `tools/` (`jobs.py`, `preview.py`, `sheet.py`, `manifest.py`), `work/`, `out/` (layers and `manifest.json`), `previews/`, own `.venv`.
- `scripts/`: `classify_items.py` writes `web/slots.json`; `build_shops.py` writes `web/shops.json` from `assets/source/gtafits-clothing-data.json`, with style tags read from the shops that sell each item (run after `classify_items.py`); `add_jobs.py` adds a varied batch of jobs and item pictures to `pipeline/`; `curated_jobs.py` queues the curated wardrobe (D45) in priority order; `organise_hair.py` built `assets/hair/` (one-off); `hair_jobs.py` queues hairstyle jobs (D47) in `pipeline/hair_jobs.csv`; `organise_items.py` built `assets/items/` (one-off); `screenshots.py` retakes the README screenshots in `docs/images/` with a headless Chromium browser (server running). Run with `.venv/bin/python`.
- `assets/` (local only, git-ignored, see `assets/README.md`): `items/` (4,215 clothing renders, 512×512 transparent WebP, with `catalog.json` / `catalog.csv`), `hair/` (348 hair pictures, 256 px, with `catalog.json`), `map/leonida-v1/` (tiles z0-7), `figures/` (full-size base figures), `shop-icons/`, `source/` (the owner's original files).
- `docs/`: `handoff.md`, `spec.md`, `how-it-works.md`, `images/` (README screenshots), `research/`.
- `_archive/` (local only): superseded material at its old relative paths. Do not build on it.
- `.env`: keys; never commit or print it.

Old names used in `docs/spec.md` and `_archive/`: `codex_figure_test/` is now `pipeline/`, `prototype/poc/` is now `web/`, `tools/` at the root is now `scripts/`.

## Standing constraints

- Do not crawl or bulk-download from item sites that block automated access, and do not work around bot protection. Source files come from the owner.
- Do not use extracted or leaked game files.
- Priority is the quality of the on-figure display.
- Layer generation is a bulk job for ChatGPT Codex, so every test must use exactly the bulk inputs: one dressing figure per character (`pipeline/figures/<who>.png`), the two prompt files used word for word, and the item picture as the only thing that changes, apart from one line naming the item's catalogue type and category that `tools/jobs.py` fills in (D46). Never put the item's name, colour or any other item-specific wording in a prompt, and never pick inputs per item. No wording that says the items come from a video game.
- Claude does not make or edit images. Figure or backdrop changes are made by the owner in ChatGPT; code only measures, composes previews, turns a flat background colour into transparency and removes stray striped pieces.
- Do not touch `pipeline/` working files (`jobs.csv`, prompts, `figures/`, `work/`, `out/`) while the owner has Codex running there.
- No em dashes anywhere (UI text, code, docs).

## Running the builder

Start the `web` server from `.claude/launch.json` (static, port 5178, serves the repo root) and open `/web/`.
