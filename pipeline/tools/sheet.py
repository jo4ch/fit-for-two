"""One picture of every finished layer on its character, to judge the whole test at a glance.
usage: .venv/bin/python tools/sheet.py     -> previews/_all.jpg"""
import csv, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
done = [j for j in csv.DictReader(open(f'{ROOT}/jobs.csv')) if os.path.exists(f"{ROOT}/{j['layer']}")]
if not done: raise SystemExit('no finished layers yet')
cols = min(5, len(done)); rows = -(-len(done) // cols); sheet = Image.new('RGB', (cols * 512, rows * 768), (40, 40, 40))
for i, j in enumerate(done):
    f = Image.open(f"{ROOT}/display/{j['character']}.png").convert('RGBA').resize((1024, 1536)); f.alpha_composite(Image.open(f"{ROOT}/{j['layer']}").convert('RGBA'))
    sheet.paste(f.convert('RGB').resize((512, 768), Image.LANCZOS), ((i % cols) * 512, (i // cols) * 768))
os.makedirs(f'{ROOT}/previews', exist_ok=True); sheet.save(f'{ROOT}/previews/_all.jpg', quality=90); print(f'previews/_all.jpg  ({len(done)} layers)')
