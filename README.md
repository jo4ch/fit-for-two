# Fit for Two

An outfit builder for Jason and Lucia, the two leads of GTA VI. Pick items from their real wardrobe, see the outfit worn on the characters at true scale, and get a shopping list with the shortest route between the shops that sell it.

![Jason and Lucia dressed in the builder](docs/images/hero.webp)

## Features

<img src="docs/images/phone.webp" alt="Phone layout" width="240" align="right">

- **Outfits on the figures.** Every item is a fitted, transparent layer drawn for each character's body, stacked in wearing order: socks, shoes, bottoms, tops, jackets, hair, accessories.
- **Hairstyles.** Hairstyles from the game, made the same way on a short-haired copy of each character, so the hairline meets the face exactly. Long hair falls over a jacket collar and goes up inside a hat.
- **Clothes that cover properly.** On screen, a jacket hides the T-shirt sleeves under it, long sleeves and trousers hide the arms and legs, a watch goes under a long sleeve, a cap hides the hair it presses down and a hood stays behind the jaw. All of it is computed in the browser from the layers themselves.
- **Both or one.** Jason and Lucia side by side at their real heights, or one at a time, with an animated switch. Outfit changes crossfade only once every layer is ready, so half-built frames never show.
- **Browse and filter.** Search, category and sub-category pills, sort, price, shop and style filters, and a "Surprise me" that dresses a character from what's available. Styles (Smart, Casual, Street, Sporty, Beach, Vintage, Outdoor) come from the kinds of shop that sell each item in the game.
- **Where to buy it.** Each item has a "Sold at" map with the real shop pins, animated zoom and pan, and branch names.
- **Shopping list.** For Jason, Lucia or both: the fewest shops that sell everything, visited in the shortest order on a numbered route, with ticks for items already bought and a copy-as-text option.
- **Share and save.** A link that rebuilds both outfits, a picture of the stage with prices, and named saved looks kept in the browser.
- **Works on a phone**, with the figures kept on screen while you browse.

<br clear="right">

| Item details | Shopping list |
| --- | --- |
| ![Item details with the Sold at map](docs/images/detail.webp) | ![Shopping list with the route map](docs/images/shopping-list.webp) |

## How it works

There are two halves: a pipeline that turns each item's catalogue picture into a layer fitted to the character, and a static web page that stacks those layers.

```mermaid
flowchart LR
    A[Item picture] --> D
    B[Character in striped<br/>underwear] --> D
    D[1. Dress<br/>image model] --> E[Character wearing<br/>the item]
    E --> C[2. Cut out<br/>image model]
    B --> C
    C --> F[Transparent layer]
    F --> P[Finish script<br/>stray pieces, preview,<br/>manifest]
    P --> W[Builder]
```

- **Layers.** For each item an image model, run in bulk by ChatGPT Codex, dresses a fixed figure of the character, then cuts away everything that isn't clothing. Both prompts are identical for every item; only the item picture changes. The figure wears **magenta and lime striped underwear**, a colour no garment has, so the cut-out step can tell clothing from body reliably and any leftover piece can be removed with code.
- **Builder.** Plain HTML, CSS and JavaScript with no framework and no build step. It loads a small manifest at start-up and fetches a layer only when it's worn. Covering is done per pixel on canvases: masks built from each garment's shape and the figure's measured arm, leg and hip spans.
- **Map and route.** A tile map written from scratch (no map library), with smooth zoom-and-pan flights. The shopping trip is an exact smallest set cover over the shops, then the shortest open path through them (Held-Karp).

The longer version, with the problems hit along the way, is in [docs/how-it-works.md](docs/how-it-works.md).

## Running it locally

The item renders, figures, map tiles and shop data are third-party files and are **not included** in this repository (see [assets/README.md](assets/README.md) for the layout the code expects). With them in place:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python scripts/classify_items.py    # writes web/slots.json
.venv/bin/python scripts/build_shops.py       # writes web/shops.json
python3 -m http.server 5178
```

Then open http://localhost:5178/web/.

## Project structure

```
web/                 the outfit builder (static page)
  index.html
  css/app.css
  js/                core, stage, cover, map, shopping-list, share, looks, filters, app
pipeline/            the layer factory, opened in ChatGPT Codex
  AGENTS.md          the instructions Codex follows for every item
  prompts/           the two fixed prompts (dress, cut out)
  tools/             job lookup, finishing step and previews, contact sheet, manifest
scripts/             data preparation (slots, shop data, batch planning) and README screenshots
docs/
  how-it-works.md    technical write-up
  spec.md            requirements and decision log, including the approaches that were rejected
  handoff.md         current state and next steps
assets/              local only: item renders, figures, map tiles, shop icons
```

## Status

A working prototype. The builder lists 402 clothing items so far, 187 of them with finished layers, plus 12 hairstyles in a first test; the data scripts already cover the full catalogue of 4,215 items, and layers are generated in batches.

Development was driven by a written spec and decision log ([docs/spec.md](docs/spec.md)): each approach tried (mannequin renders, a hosted open-weights model, local cut-out code) is recorded with why it was kept or dropped. The app and tooling were built with Claude Code; the layer generation runs in ChatGPT Codex.

## Disclaimer

An unofficial, non-commercial fan project, not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Grand Theft Auto, GTA VI and its characters are their trademarks. No game files were extracted or used. Item names, renders, prices and map data belong to their respective owners and are not redistributed here.

## License

The code in this repository is released under the [MIT License](LICENSE).
