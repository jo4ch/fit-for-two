"""Show the jobs and where each one stands, or the exact files for one job.
usage: .venv/bin/python tools/jobs.py          table of every job
       .venv/bin/python tools/jobs.py JOB      the files to use for that job"""
import csv, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = list(csv.DictReader(open(f'{ROOT}/jobs.csv'))); has = lambda p: os.path.exists(f'{ROOT}/{p}')
if len(sys.argv) > 1:
    j = next((j for j in J if j['job'] == sys.argv[1].zfill(2)), None)
    if not j: sys.exit(f'no job {sys.argv[1]}')
    print(f"job {j['job']}  ({j['character']}, {j['category']})")
    print(f"step 1  reference image 1: {j['figure']}\n        reference image 2: {j['item']}\n        prompt: prompts/1_dress.txt (word for word)\n        save as: {j['worn']}")
    print(f"step 2  reference image 1: {j['worn']}\n        reference image 2: {j['figure']}\n        prompt: prompts/2_cutout.txt (word for word)\n        save as: work/{j['job']}/2_cutout.png, then as a transparent PNG at {j['layer']}")
    print(f"step 3  .venv/bin/python tools/preview.py {j['job']}")
else:
    for j in J:
        st = 'done' if has(j['layer']) else 'cut-out missing' if has(j['worn']) else 'to do'
        print(f"{j['job']}  {j['character']:<6} {j['category']:<12} {j['name'][:46]:<46} {st}")
