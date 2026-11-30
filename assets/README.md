# assets/

Not included in the repository. These files are third-party images and data used locally to run the builder and the layer pipeline; they belong to their respective owners and are not redistributed here.

Expected layout:

```
assets/
  items/
    catalog.json            # one entry per item: id, name, item, colourway, characters, category, type, file
    catalog.csv             # the same, as CSV
    <jason|lucia|shared>/<category>/<type>/<item-slug>.webp   # 512x512 transparent renders
  hair/
    catalog.json            # one entry per hair picture: id, name, characters, category, type, file
    <jason|lucia|shared>/<type>/<name-slug>.webp             # 256 px: hairstyles on a display head, colour swatches
  map/leonida-v1/
    info.json               # tile size and the coordinate square (CRS.Simple, 0..256)
    <z>/<x>/<y>.jpg         # 256 px tiles, zoom 0-7
  shop-icons/
    icons.json
    clothing/  services/    # one map pin per shop type
  figures/full-size/        # base figures the pipeline figures are framed from
  source/
    gtafits-clothing-data.json   # prices and stores, read by scripts/build_shops.py
    gtafits-hairstyles.zip       # hair pictures and manifest.csv, unpacked by scripts/organise_hair.py
```

With these in place, `scripts/organise_items.py`, `scripts/classify_items.py` and `scripts/build_shops.py` produce `assets/items/`, `web/slots.json` and `web/shops.json`.
