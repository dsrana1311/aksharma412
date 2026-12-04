# A Collection of Perspectives

A single-page birthday site. It is built with React, Vite and TypeScript and uses plain CSS. It has no backend and no tracking. A quiet music loop plays in the background once the visitor first taps or clicks. The build is a folder of static files that GitHub Pages can host.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173 — live reload while you edit
```

To check the production build before you deploy:

```bash
npm run build      # type-checks, then writes dist/
npm run preview    # serves dist/ at http://localhost:4173
```

## What to edit

All text lives in `src/content/`. You don't need to touch any component.

| File | What it holds |
| --- | --- |
| `site.ts` | The title, her name, **your name (`sender`, still "Your name")**, the meeting date, the letter date, the key line about exchanging numbers, and `drawnInCircles`: the switch for the circle drawings, off for now (see `scripts/fourier/README.md`) |
| `story.ts` | The copy for every chapter, the section names used in the menu, the timeline frames, the spectrum figure's peaks and the margin note in Chapter 05 |
| `letter.md` | The final letter. Blank lines separate paragraphs. The first paragraph is the heading. |
| `questions.ts` | The seven questions and the note that opens for each one |
| `collection.ts` | Chapter 04's books: title, author, cover, wrapping colour and the clues for each one (see "The wrapped books" below) |
| `saved.ts` | "Things I haven't told you I saved" |
| `photos.ts` | Every photograph: its file, caption, alt text, date and the chapter it belongs to |

Inline formatting works in most strings:

- `*word*` sets the word in italics.
- `==word==` gives it a butter-yellow highlight.
- In titles, ` / ` forces a line break.

Every entry in square brackets, such as `[A photograph you shared]` or `[Book title]`, is a placeholder. Replace each one with the real thing, or delete the entry. Nothing on the site is invented. It shows a placeholder until you supply the real item.

## Photographs

Put image files in `public/images/`:

```
public/images/
  kerala/      opening.jpg       opening screen   (seated on the rock ledge)
               trip-01.jpg       Chapter 01       (on the stone wall)
               trip-02.jpg       Chapter 01       (the café)
  memories/    shared-01.jpg … shared-08.jpg   Chapter 02 pile
               golden-gate.jpg   Chapter 06       (the horizon)
  details/     closing.jpg       Chapter 06       (the giant trees)
  portraits/   (empty, free to use)
```

Each photo also has a `@900` copy, such as `opening@900.jpg`, and the large Chapter 02 photos also have a `@1200` copy. The browser loads the smallest copy that is still sharp on that screen. All copies were saved without metadata (no location data and no camera information).

The Chapter 02 pile downloads only the top four prints. Each of the others loads as it moves up the pile, so adding photos to it doesn't slow the first load.

- **Using the expected names.** Drop a file in with the name `photos.ts` expects and it appears. Until then the site shows a labelled placeholder with the exact path it is waiting for. A missing photo never produces a broken image or a 404.
- **Using your own names.** Change `file` in `photos.ts` to match.
- **More gallery photos.** Copy a `chapter-02` entry in `photos.ts` and give it a new `id`. You can have as many as you like, in any order.
- **Caption, date and alt text.** Edit `caption`, `date` (`YYYY-MM-DD`, which drives the orange date stamp; `''` hides it) and `alt` (a plain description for screen readers).
- **Framing.**
  - `aspect` sets the frame shape, for example `'4/5'`, `'3/2'` or `'1/1'`.
  - `focus` sets the crop point, for example `'50% 30%'` to keep a face in frame.
- **Size.** Export JPEG or WebP at about 1800 px on the long edge and under ~500 KB each. A smaller copy is optional: save `name@900.jpg` (900 px on the long edge) next to `name.jpg` and phones will use it automatically.

Photos in the Chapter 04 cabinet and the "saved" ledger are set in `collection.ts` and `saved.ts` with an `image` path, which can point to a photo, a video thumbnail, a screenshot or a book cover. They use the same folders. Each item can also take a `link`, which opens in a new tab.

## The wrapped books (Chapter 04)

The books start out wrapped. Each one sits on the shelf in paper of its `color`, printed with the two-circle mark, tied with string and a numbered tag. Pointing at a parcel shows its first clue under the shelf. Tapping it opens a card that asks "Which book is this?":

- **Clues** come one at a time, hardest first (a book's first line, then a hint, then what the cover looks like). The label of each hidden clue is visible, so the reader knows what's coming. Edit them in `clues` in `collection.ts`; any number works, including none.
- **Unwrap it** (or a tap on the parcel) pulls the bow, drops the tag, slides the string off and swings the paper open to show the real cover, then the title, author, an optional `note`, and all the clues. **Next parcel** goes straight to the next wrapped one.
- The shelf fills with covers as books are opened. Coloured dots count them. Once every book is open, the closing line in `story.ts` (`chapterFour.closing`) appears under the shelf.
- **Unwrap them all** opens every parcel left to right; when all are open, **Wrap them up again** reverses it.
- Which books are open is remembered per device (local storage only). Opening them while you preview doesn't change what anyone else sees. Press **Wrap them up again** to see them wrapped yourself.
- All the wording (the intro, the hints, the button labels) is in `chapterFour` in `story.ts`.

## Music

The loop is `public/audio/bgm.mp3` (64 s, 128 kbps, about 1 MB). It was prepared from your file:

- The last 4 seconds are crossfaded into the first 4, so the repeat point is inaudible.
- It is softened slightly (high frequencies above 11 kHz rolled off) and levelled to about -20 LUFS. On the page it plays at 32 % on top of that.
- Metadata is stripped. The original carried an editing-software export history, including a local file path.

How it behaves:

- Browsers don't allow sound before the visitor interacts with the page. The music therefore starts on the first tap, click or key press, with a 3-second fade-in.
- It fades out and pauses when the tab is in the background, and resumes when the visitor comes back.
- The **Music** button in the header turns it off or on. Each device remembers the choice.
- On iPhone it plays even when the silent switch is on (Safari 16.4+), like a media player.

To use a different track, replace `public/audio/bgm.mp3` with a file of the same name. To change the level, edit `VOLUME` in `src/lib/music.ts`.

## Deploy to GitHub Pages

The repository includes `.github/workflows/deploy.yml`. It builds and publishes the site on every push to `main`.

1. Create a repository on GitHub. A **private** repository is fine on paid plans. On a free account, Pages needs a public repository.
2. Push this folder:
   ```bash
   git init && git add . && git commit -m "A collection of perspectives"
   git branch -M main
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. Wait for the "Deploy to GitHub Pages" run in the **Actions** tab. The site will be at `https://<you>.github.io/<repo>/`.

The build uses relative paths (`base: './'`), so it works under any repository name with no configuration.

The page carries `noindex`, so search engines won't list it. Anyone who has the link can still open it.

**Without Actions.** Run `npm run build` and upload the contents of `dist/` to any static host, such as Netlify Drop or Cloudflare Pages.

## Accessibility and motion

- **Keyboard.** Everything works from the keyboard:
  - The first Tab press reaches a "Skip to the story" link.
  - Dialogs trap focus, close on Esc and return focus to where you were.
  - The lightbox takes ← / →.
- **Reduced motion.** With reduced motion switched on at the system level:
  - Nothing slides, zooms or loops, and there is no confetti.
  - Dialogs, the letter and the chapter colours still change with a short crossfade.
  - The scroll-linked figures show their final state.
- **Mobile.** The layout is mobile-first and tested on an emulated iPhone 13 (touch input, 4× CPU slowdown) and at 390, 768 and 1440 px wide.
  - Hover effects apply only on devices that can hover, so nothing sticks after a tap.
  - Content stays clear of the notch.
  - Scroll effects don't jump when the address bar slides in or out.

### Motion system

The motion follows the `web-motion` skill. A copy of it is in `.claude/skills/web-motion/` and loads when Claude Code opens this project.

- **Tokens.** Every duration and easing comes from the token sheet in `src/styles/tokens.css`:
  - `--dur-micro`, `--dur-ui` and `--dur-large` cover presses, toggles and dialogs.
  - `--dur-reveal` and `--dur-story` cover one-time narrative reveals only.
  - Exits are about 70 % of their enters.
- **Reduced motion.** The same tokens collapse to 0 travel and short fades under the system setting.
- **Scroll effects.**
  - The scroll-linked figures share one requestAnimationFrame loop. Each frame does all its layout reads before any style write.
  - The progress bar uses a CSS scroll timeline where the browser supports it.
  - Only `transform` and `opacity` change per frame.
- **Loops.** Every loop stops on its own within 5 seconds.
- **Smooth scrolling.** On computers with a mouse or trackpad, wheel scrolling glides ([Lenis](https://github.com/darkroomengineering/lenis), set up in `src/lib/smooth.ts`). Phones and tablets keep their own native momentum scrolling. It is switched off under reduced motion and inside dialogs. Menu links and the letter's "close" glide to their section with a long, soft landing.
- **Scroll-linked effects:**
  - The key line ("Of all the things we exchanged…") and Chapter 01's opening sentence light up word by word as they scroll up the screen, and dim again if you scroll back (`ScrubText`). The yellow highlights sweep in once the last word is lit.
  - Photographs start slightly zoomed inside their frame and settle as they scroll in.
  - The opening title and photo recede as you scroll past them.
  - The photo and opening effects use CSS scroll timelines and cost no script per frame. Browsers without scroll timelines show them static.
- **Retiming.** To change the pace of the whole site, edit the token values. JavaScript timings (dialogs, lightbox, envelope) read the same tokens.

## Structure

```
src/
  content/      ← everything you edit
  sections/     one component per chapter
  components/   Print, Lightbox, Modal, figures (Spectrum, Moire, QuestionFigures)
  lib/          hooks, photo lookup, inline formatting, confetti
  styles/       tokens (palette, type scale), base, components, story-1/2/3
docs/DESIGN.md  concept, wireframe and design notes
```
