# Drawn in circles (switched off)

Two drawings made by circles turning on circles (Fourier epicycles):

- **Chapter 06.** The circles write the outline of "Happy Birthday!" in the title's own typeface. Then the letters fill with ink and the confetti flies.
- **Postscript.** After the letter, a photograph of her is redrawn as one continuous line by 3,000 circles. It has Pause, Show the finished drawing and Draw it again.

Both are **off**. With the switch off, the site behaves exactly as before: the typeset "Happy Birthday!" and no postscript. All the code and data are still in place.

## Turn them on

In `src/content/site.ts`, set:

```ts
drawnInCircles: true,
```

That brings back both drawings and adds "P.S. — Drawn in circles" to the contents.

## Where everything is

| Path | What it is |
| --- | --- |
| `src/content/fourier/*.json` | The drawings as Fourier terms (portrait, and "Happy Birthday!" one-line and stacked for phones). Each loads only when used. |
| `src/lib/fourier.ts` | Turns the terms into the line (one inverse FFT) and draws the circles on canvas. |
| `src/components/Epicycles.tsx` | The React component and the data loader. |
| `src/sections/Portrait.tsx` | The postscript section. |
| `src/sections/ChapterSix.tsx` | The birthday title (uses the drawing when the switch is on). |
| `src/content/story.ts` → `portraitSection` | The postscript's text. |
| `.epicycles`, `.ch06__art…`, `.portrait…` in `src/styles/` | Styles. |

## Making the drawings again

You only need this to change a drawing. The JSON files above are already made.

The scripts need Python 3.11+ and these packages:

```bash
pip install -r scripts/fourier/requirements.txt
cd scripts/fourier
python portrait.py <path/to/photo.jpg> ../../src/content/fourier/portrait.json --preview <some/folder>
python lettering.py ../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-full-italic.woff2 ../../src/content/fourier
```

- **The photograph is not part of the project.** The script reads it from wherever you keep it and writes only the line's coefficients. Keep it out of the repository.
- **The portrait settings are tuned to that one photo.** This covers the crop, the segmentation seeds, and the positions of the lenses, eyes, brows and smile, all in `portrait.py`. A different photo needs those adjusted. `--preview` writes images to check each step.
- **`lettering.py` matches the title's styling.** It uses the same Fraunces settings as the title's CSS (italic, weight 300, SOFT 100, WONK 1, −0.045 em tracking).
