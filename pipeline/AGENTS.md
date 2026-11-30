# Clothing layers

Each row in `jobs.csv` is one clothing item. For each job, make two files, then a preview.

Run `.venv/bin/python tools/jobs.py JOB` to see the files for a job.

1. **Dress.** Generate an image. Attach the job's `figure` file and its `item` file, in that order. Use the text of `prompts/1_dress.txt` as the prompt, unchanged. Save the picture as `work/JOB/1_worn.png`.

2. **Cut out.** Generate an image. Attach `work/JOB/1_worn.png` and the job's `figure` file, in that order. Use the text of `prompts/2_cutout.txt` as the prompt, unchanged. Save the picture as `work/JOB/2_cutout.png`. Then save it as a transparent PNG at the job's `layer` path: if the picture came back on a flat colour instead of a transparent background, remove that colour; do nothing else to it.

3. **Preview.** Run `.venv/bin/python tools/preview.py JOB`. It also removes any stray separate piece of the striped underwear from the layer and, for footwear, records a colour factor for the builder.

Notes:
- Use the two prompt files as they are for every job. Do not add a description of the item.
- Make each picture once. Do not redo a step or make extra versions to improve a result, even if it looks wrong: the owner checks the previews and decides what to redo.
- Steps 1 and 2 are both done with the image generation tool. Do not cut the clothing out of `1_worn.png` with code: the image model does the removing, and code is only for turning its flat background colour into transparency. Save pictures at whatever size the tool returns.
- If the image tool will not make a picture after two tries, add the job number and its message to `refused.txt` and move on.
- If the image tool says the usage limit has been reached, stop the run there: do not try the remaining jobs or add them to `refused.txt`.
- Skip jobs that already have a file at their `layer` path.
- Use `.venv/bin/python` for the scripts. Do not change the scripts or install anything.
