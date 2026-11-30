# Clothing layers

Each row in `jobs.csv` is one clothing item. For each job, make two files, then a preview.

Before each job, run `.venv/bin/python tools/jobs.py JOB`. It shows the job's files and writes its two prompts, `work/JOB/1_dress.txt` and `work/JOB/2_cutout.txt` (the files in `prompts/` with the job's kind of item filled in).

1. **Dress.** Generate an image. Attach the job's `figure` file and its `item` file, in that order. Use the text of `work/JOB/1_dress.txt` as the prompt, unchanged. Save the picture as `work/JOB/1_worn.png`.

2. **Cut out.** Generate an image. Attach `work/JOB/1_worn.png` and the job's `figure` file, in that order. Use the text of `work/JOB/2_cutout.txt` as the prompt, unchanged. Save the picture as `work/JOB/2_cutout.png`. Then save it as a transparent PNG at the job's `layer` path: if the picture came back on a flat colour instead of a transparent background, remove that colour; do nothing else to it.

3. **Preview.** Run `.venv/bin/python tools/preview.py JOB`. It also removes any stray separate piece of the striped underwear from the layer and, for footwear, records a colour factor for the builder.

Notes:
- Use the job's two prompt files as they are. Do not add a description of the item or edit the prompts yourself.
- Make each picture once. Do not redo a step or make extra versions to improve a result, even if it looks wrong: the owner checks the previews and decides what to redo.
- Steps 1 and 2 are both done with the image generation tool. Do not cut the clothing out of `1_worn.png` with code: the image model does the removing, and code is only for turning its flat background colour into transparency. Save pictures at whatever size the tool returns.
- If the image tool will not make a picture after two tries, add the job number and its message to `refused.txt` and move on.
- If the image tool says the usage limit has been reached, stop the run there: do not try the remaining jobs or add them to `refused.txt`.
- Skip jobs that already have a file at their `layer` path.
- Use `.venv/bin/python` for the scripts. Do not change the scripts or install anything.
- `hair_jobs.csv` holds hairstyle jobs (H1, H2 and so on). Do them only when asked to; they work exactly the same way, with the same three steps and tools. If a hair job's `figure` file does not exist yet, stop and say so.
