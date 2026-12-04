/*
 * Shapes of the editable content. You normally never need to touch this file.
 *
 * Inline formatting available in most text fields:
 *   *word*     → italic
 *   ==word==   → highlighted (butter-yellow marker)
 */

/** 'horizon' is the full-width photograph in Chapter 05, just before "Happy Birthday!". */
export type PhotoChapter = 'opening' | 'chapter-01' | 'chapter-02' | 'chapter-06' | 'horizon';

export interface Photo {
  /** Unique id, used internally. */
  id: string;
  /** Which part of the story shows this photograph. */
  chapter: PhotoChapter;
  /** File inside public/images, e.g. "kerala/opening.jpg". If it doesn't exist yet, a labelled placeholder is shown. */
  file: string;
  /** Describe what is in the photo, for screen readers. */
  alt: string;
  /** Caption shown under the print and in the full-screen view. */
  caption: string;
  /** "YYYY-MM-DD" — shown as an orange film date stamp. Leave "" to hide the stamp. */
  date: string;
  /** Optional place shown in the full-screen view. */
  place?: string;
  /** Crop used on the page: "4/5", "3/2", "1/1", "2/3", "16/9"… The full-screen view always shows the whole photo. */
  aspect?: string;
  /** Which part of the photo to keep when cropping (CSS object-position), e.g. "50% 30%". */
  focus?: string;
}

export type CollectionKind = 'photograph' | 'video' | 'book' | 'discovery';
export type SharedBy = 'you' | 'me' | 'both' | '';

export interface CollectionItem {
  id: string;
  kind: CollectionKind;
  /** Book title, video title, what the discovery was… */
  title: string;
  /** Author, channel, source or place. */
  subtitle?: string;
  /** Who sent it. "you" means her, "me" means you. */
  sharedBy?: SharedBy;
  /** Free text, e.g. "March 2026". */
  date?: string;
  /** A sentence or two about it. */
  note?: string;
  /** Optional external link (opens in a new tab). */
  link?: string;
  /** Optional image inside public/images (photo, video thumbnail, screenshot, cover). */
  image?: string;
  /** Videos only: running time, e.g. "12:48". */
  duration?: string;
  /** Books only: the colour of the paper it is wrapped in (and of its spine if there is no cover). */
  color?: 'plum' | 'terracotta' | 'lavender' | 'sage' | 'butter' | 'sand';
  /** Books only: the clues on the wrapped parcel, revealed one at a time, hardest first. */
  clues?: BookClue[];
}

export interface BookClue {
  /** What kind of clue it is, shown even before the clue is revealed, e.g. "First line". */
  label: string;
  /** The clue itself. */
  text: string;
}

export type SavedKind = 'photograph' | 'video' | 'book' | 'screenshot' | 'discovery' | 'other';

export interface SavedThing {
  id: string;
  /** Short label for the ledger row. */
  what: string;
  kind: SavedKind;
  /** When it was saved — free text, e.g. "February 2026". */
  saved: string;
  /** Why you kept it. */
  note: string;
  /** Optional image inside public/images. */
  image?: string;
  /** Optional external link. */
  link?: string;
}

export interface Question {
  question: string;
  /** Short reflective note shown when the plate is opened. */
  note: string;
}

export interface SpectrumPeak {
  label: string;
  /** Position along the figure, 0–1000. */
  at: number;
  /** Relative height, 0–1. */
  height: number;
}
