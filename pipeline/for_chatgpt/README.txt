Make the two dressing copies of the figures in ChatGPT (one chat per figure is fine).

1. Attach jason.png and paste the text of PROMPT_striped_underwear.txt. Save the result as
   pipeline/figures/jason.png (the originals now live in display/)
2. Same with lucia.png -> pipeline/figures/lucia.png

Only the underwear may change. Claude checks that each copy lines up with the original before any job uses it.
The originals in display/ (jason.png, lucia.png) stay as they are: they are what the builder shows. Done 2026-11-29.

2026-11-29: Jason's copy came out 12 levels lighter than the original. Remake only Jason's, from jason.png here, with the updated prompt, and save it over pipeline/figures/jason.png (the old one is in _spare/jason_striped_v1.png). Claude measures it.

2026-11-30, face masks: attach jason.png, paste the text of PROMPT_face_mask.txt, and save the result as
pipeline/display/jason_face.png. Same with lucia.png -> pipeline/display/lucia_face.png (one chat per figure).
The builder never shows these: it only reads where the green is, so a hood or collar never covers the face.
Claude checks that each lines up with the original before the builder uses it.

2026-11-30, short-hair bases for the hair test: attach jason.png and jason_buzz_cut.png (the game's own Buzz Cut), in
that order, paste the text of PROMPT_buzz_base.txt, and save the result as pipeline/display/jason_buzz.png. Same with
lucia.png and lucia_buzz_cut.png -> pipeline/display/lucia_buzz.png (one chat per figure).
Hairstyles are put on these and the builder shows them under a hairstyle, so no old hair shows under a shorter style.
Claude checks that each lines up with the original.
