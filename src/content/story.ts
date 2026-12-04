import { site } from './site';
import type { SpectrumPeak } from './types';

/*
 * ─────────────────────────────────────────────────────────────
 *  THE STORY — every chapter's text
 * ─────────────────────────────────────────────────────────────
 *  *word* → italic      ==word== → highlighted
 *  Each string in a `paragraphs` list is one paragraph.
 *  In chapter titles, " / " starts a new line.
 */

/** The contents list, chapter rail and page colour for each part. */
const allSections = [
  { id: 'opening', label: 'Prologue', title: 'How it started', tone: 'paper', nav: true },
  { id: 'chapter-01', label: '01', title: 'Four days in Kerala', tone: 'terracotta', nav: true },
  { id: 'chapter-02', label: '02', title: 'It started with photographs', tone: 'sage', nav: true },
  { id: 'exchange', label: '·', title: 'Sharing more than photographs', tone: 'paper', nav: false },
  { id: 'chapter-03', label: '03', title: 'Conversations beyond the trip', tone: 'plum', nav: true },
  { id: 'chapter-04', label: '04', title: 'Books we have shared', tone: 'paper', nav: true },
  { id: 'chapter-06', label: '05', title: 'More to talk about', tone: 'butter', nav: true },
  { id: 'letter', label: 'Coda', title: 'A birthday note', tone: 'plum', nav: true },
  { id: 'portrait', label: 'P.S.', title: 'Drawn in circles', tone: 'plum', nav: true },
] as const;

export type SectionId = (typeof allSections)[number]['id'];

/** The postscript (the portrait drawn in circles) is listed only when the drawings are on. */
export const sections = allSections.filter((s) => s.id !== 'portrait' || site.drawnInCircles);

export const chapterOne = {
  title: 'Start of Something / *Ordinary*',
  paragraphs: [
    'We were on a four-day trip in Kerala.',
    "We didn't talk much. Every now and then, we'd exchange phones to take photos only.",
    'At the time, it was just a trip.',
  ],
  coda: "It's interesting how a trip can lead to an unexpected friendship.",
  /** Handwritten note beside the prints. '' hides it. */
  annotation: 'four days, one group, a lot of photographs',
  /** The film-strip timeline. `marked` adds the yellow dot. */
  timeline: [
    { label: '30.12.2025', note: 'We meet through mutual friends, on the same trip.', marked: true },
    { label: 'Four days', note: 'A few conversations, and phones exchanged for photographs.' },
    { label: 'Here and there', note: 'Crossing paths during the trip.' },
    { label: 'Afterwards', note: 'We exchanged numbers to share the photographs.' },
    { label: 'Since', note: 'The conversations continued.' },
  ],
};

export const chapterTwo = {
  title: '',
  lead: '',
  paragraphs: [] as string[],
  pull: '',
};

export const chapterThree = {
  title: 'Beyond the / *Surface*',
  lead: 'Conversations moved well beyond the trip and the photographs.',
  /** The cascading lines. */
  cascade: [
    'Why people behave the way they do.',
    'How the world works.',
    'What we believe,',
    'what we question,',
    'why we love,',
    'why relationships can be complicated,',
    'and all the things that make people "interesting".',
  ],
  cascadeNote: '',
  paragraphs: [
    "We've talked about politics, psychology, human behaviour, relationships and plenty of things in between.",
  ],
  closing: 'These are the conversations I enjoy coming back to.',
  spectrum: {
    caption: '',
    xLabel: '',
    yLabel: '',
    peaks: [
      { label: 'Politics', at: 80, height: 0.52 },
      { label: 'Psychology', at: 215, height: 0.78 },
      { label: 'Human behaviour', at: 350, height: 0.66 },
      { label: 'Love and affection', at: 485, height: 0.5 },
      { label: 'Relationships', at: 615, height: 0.6 },
      { label: 'How people think and behave', at: 755, height: 0.86 },
      { label: 'Different ways of looking at the world', at: 905, height: 1 },
    ] satisfies SpectrumPeak[],
  },
};

export const questionRoom = {
  title: 'Questions Worth Thinking About',
  intro:
    "A few questions in the spirit of our conversations. We may not have discussed these, but they're interesting to think about. Pick one.",
};

export const chapterFour = {
  title: 'Books We Have / *Shared*',
  /** Above the shelf. '' entries are skipped. */
  paragraphs: [
    'Each one is wrapped, with a few clues on its tag. Read them and guess the book.',
  ],
  /** Appears below the shelf once every book has been unwrapped. */
  closing: "It's nice to come across something interesting and have someone to share it with.",
  shelf: {
    /** Under the shelf before anything is pointed at (mouse / touch). */
    hintPointer: 'Point at a parcel to read its first clue.',
    hintTouch: 'Tap a parcel to read its clues.',
    /** {opened} and {total} are filled in. */
    progress: '{opened} of {total} unwrapped',
    unwrapAll: 'Unwrap them all',
    rewrap: 'Wrap them up again',
  },
  /** The card that opens when a parcel is picked up. */
  stage: {
    question: 'Which book is this?',
    more: 'Another clue',
    unwrap: 'Unwrap it',
    aside: 'Know it already? Unwrap it and see.',
    cluesWere: 'The clues',
    nextWrapped: 'Next parcel',
    done: 'Back to the shelf',
  },
};

export const savedSection = {
  title: 'Things I Kept',
  intro: 'A small collection of things from our conversations that I wanted to save.',
  more: 'More to come',
};

export const chapterSix = {
  title: "To All the Things / We *Haven't Talked* / About Yet",
  paragraphs: [
    "It all started with a trip. I didn't expect that it will lead to so many conversations.",
    "I'm glad we got to know each other beyond those four days.",
    'I hope the year ahead brings you new experiences, interesting discoveries, good people and plenty of reasons to be happy.',
    'And I hope we keep finding things to share and talk about.',
  ],
  birthday: 'Happy Birthday!',
  toast: "Here's to another year of good conversations and more interesting stuff.",
};

export const letterSection = {
  label: 'A letter',
  envelopeTo: 'For',
  openLabel: 'Open the letter',
  foldLabel: 'Fold it back into the envelope',
};

export const toBeContinued = {
  title: 'To be *continued…*',
  caption: 'For the next photograph, video, book or idea worth sharing.',
};

/**
 * The postscript after the letter: a portrait drawn as one continuous line by turning
 * circles (the drawing data is made by scripts/fourier from a photograph).
 */
export const portraitSection = {
  label: 'Postscript',
  title: 'Drawn in / *Circles*',
  paragraphs: [
    'Any closed line, however intricate, can be drawn by circles turning on circles, each at its own steady speed. The large ones set the outline; the small ones fill in the detail.',
    "It's a spectrum taken apart, in a way: every circle is a single frequency, and the drawing is what they add up to.",
    'So, one more perspective: a photograph of you, redrawn as a single line.',
  ],
  /** {circles} is replaced with the number of circles in the drawing. */
  caption: 'One continuous line, traced by {circles} turning circles.',
  /** {name} is replaced with the recipient's name from site.ts. */
  figureLabel: 'A line portrait of {name}, smiling, in round glasses, with long wavy hair and her hands on her hips, drawn as one continuous line.',
  pause: 'Pause',
  resume: 'Resume',
  replay: 'Draw it again',
  skip: 'Show the finished drawing',
};
