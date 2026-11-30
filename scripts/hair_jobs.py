"""Queue hairstyle jobs for the Codex layer factory: writes pipeline/hair_jobs.csv (same columns as jobs.csv, job
numbers H1, H2 ...) and the hair pictures, on white at 512 px, in pipeline/items/.

Hair is made on a short-hair base: each character's display figure with the hair clipped to a buzz cut
(pipeline/display/<who>_buzz.png, made by the owner in ChatGPT from for_chatgpt/PROMPT_buzz_base.txt). The hairstyle
is dressed onto that figure and cut out, and the builder shows the layer over the same figure, so no old hair shows
under a shorter style. Prompts: pipeline/prompts/hair_1_dress.txt and hair_2_cutout.txt (tools/jobs.py picks them).

    .venv/bin/python scripts/hair_jobs.py --dry      list what would be queued
    .venv/bin/python scripts/hair_jobs.py            write it (replaces hair_jobs.csv; finished layers are kept)
"""
import csv, json, os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAC = f'{ROOT}/pipeline'
FIELDS = ['job', 'character', 'category', 'type', 'name', 'item_id', 'figure', 'item', 'worn', 'layer', 'preview']

PICKS = [   # first test (2026-11-30): three everyday styles and three hard ones per character
    ('jason', 'Crew Cut'), ('lucia', 'Long Wavy Side Part'),
    ('jason', 'Side Part Curtains'), ('lucia', 'Straight Bob'),
    ('jason', 'Long Wavy Ear Tuck'), ('lucia', 'Pixie Cut'),
    ('jason', 'Shaggy Rock Star'), ('lucia', 'Voluminous Curls'),                          # hard: volume, flyaways
    ('jason', 'Tied Box Braids'), ('lucia', 'Goddess Box Braids'),                         # hard: many thin braids, gaps
    ('jason', 'Platinum Undercut Mullet'), ('lucia', 'Twin Bun & Tied Headband (Leopard Print)'),   # hard: dyed and shaved; buns and a headband
]

slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', 'and')).strip('-')


def main(dry):
    cat = json.load(open(f'{ROOT}/assets/hair/catalog.json'))
    rows = []
    for k, (who, name) in enumerate(PICKS, 1):
        m = [r for r in cat if who in r['characters'] and r['name'] == name and r['type'] == 'Hairstyle']
        if len(m) != 1: sys.exit(f'not exactly one hairstyle: {who} {name}')
        r, job, s = m[0], f'H{k}', slug(name)
        rows.append((r, {'job': job, 'character': who, 'category': 'Hair', 'type': r['type'], 'name': name, 'item_id': r['id'],
                         'figure': f'display/{who}_buzz.png', 'item': f'items/{job}_{who}_hair_{s}.png', 'worn': f'work/{job}/1_worn.png',
                         'layer': f"out/hair/{who}/{r['id']}.png", 'preview': f'previews/{job}_{who}_{s}.jpg'}))
        print(f'{job:<4} {who:<5} {name}')
    if dry: return
    for r, n in rows:
        im = Image.open(f"{ROOT}/assets/hair/{r['file']}").convert('RGBA')
        bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
        bg.convert('RGB').resize((512, 512), Image.LANCZOS).save(f"{FAC}/{n['item']}")
    with open(f'{FAC}/hair_jobs.csv', 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator='\r\n'); w.writeheader(); w.writerows(n for _, n in rows)
    print('written', len(rows))


if __name__ == '__main__':
    main('--dry' in sys.argv)
