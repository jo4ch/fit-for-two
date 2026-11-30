"""Show the jobs and where each one stands, or the exact files for one job.
usage: .venv/bin/python tools/jobs.py          table of every job
       .venv/bin/python tools/jobs.py JOB      the files to use for that job, and write its two prompts:
                                               prompts/*.txt with ITEM_KIND replaced by the job's kind of item
                                               (its catalogue type and category, for example "Bracelets (Accessories)")
Hair jobs (hair_jobs.csv, numbers H1, H2 ...) use prompts/hair_*.txt instead."""
import csv, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = list(csv.DictReader(open(f'{ROOT}/jobs.csv'))); has = lambda p: os.path.exists(f'{ROOT}/{p}')
if os.path.exists(f'{ROOT}/hair_jobs.csv'): J += list(csv.DictReader(open(f'{ROOT}/hair_jobs.csv')))
if len(sys.argv) > 1:
    j = next((j for j in J if j['job'] == sys.argv[1].zfill(2)), None)
    if not j: sys.exit(f'no job {sys.argv[1]}')
    kind, w = f"{j['type']} ({j['category']})", f"work/{j['job']}"
    os.makedirs(f'{ROOT}/{w}', exist_ok=True)
    pre = 'hair_' if j['category'] == 'Hair' else ''
    for n in ('1_dress', '2_cutout'):
        open(f'{ROOT}/{w}/{n}.txt', 'w').write(open(f'{ROOT}/prompts/{pre}{n}.txt').read().replace('ITEM_KIND', kind))
    print(f"job {j['job']}  ({j['character']}, {kind})")
    print(f"step 1  reference image 1: {j['figure']}\n        reference image 2: {j['item']}\n        prompt: {w}/1_dress.txt (word for word)\n        save as: {j['worn']}")
    print(f"step 2  reference image 1: {j['worn']}\n        reference image 2: {j['figure']}\n        prompt: {w}/2_cutout.txt (word for word)\n        save as: {w}/2_cutout.png, then as a transparent PNG at {j['layer']}")
    print(f"step 3  .venv/bin/python tools/preview.py {j['job']}")
else:
    for j in J:
        st = 'done' if has(j['layer']) else 'cut-out missing' if has(j['worn']) else 'to do'
        print(f"{j['job']}  {j['character']:<6} {j['category']:<12} {j['name'][:46]:<46} {st}")
