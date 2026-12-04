import type { CollectionItem } from './types';

/*
 * ─────────────────────────────────────────────────────────────
 *  CHAPTER 04 — "Things that made us pause, think, read, watch or wonder."
 * ─────────────────────────────────────────────────────────────
 *  Only the books are shown: wrapped parcels on a shelf, each with clues to guess from.
 *  (Photograph, video and discovery entries are kept here but not shown.)
 *  Add, remove or reorder entries freely. Everything in [brackets] is a
 *  placeholder — replace it with the real thing.
 *
 *  sharedBy: 'you' (she sent it) · 'me' (you sent it) · 'both' · '' (hide)
 *  image:    a file inside public/images (photo, video thumbnail, screenshot…)
 *  link:     opens in a new tab, e.g. a YouTube or Goodreads URL
 */

export const collection: CollectionItem[] = [
  // ── Books ──────────────────────────────────────────────────
  //  Each book sits on the shelf wrapped in paper of its `color`, tied with string.
  //  image: cover inside public/images/books. Leave it out to show a plain coloured cover instead.
  //  clues: shown one at a time, hardest first. `label` is visible before its clue is opened,
  //         so it works as a teaser ("First line", "On the cover"…). Any number, or none.
  //  note:  optional, shown once the book is unwrapped, e.g. a line on why it mattered.
  {
    id: 'book-01',
    kind: 'book',
    title: 'White Nights',
    subtitle: 'Fyodor Dostoevsky',
    sharedBy: '',
    image: 'books/white-nights.jpg',
    color: 'plum',
    clues: [
      { label: 'First line', text: '“It was a wonderful night, such a night as is only possible when we are young, dear reader.”' },
      { label: 'Where and when', text: 'Four nights and one morning in St Petersburg.' },
      { label: 'On the cover', text: 'All black, with a thin white band across the middle.' },
    ],
  },
  {
    id: 'book-02',
    kind: 'book',
    title: '1984',
    subtitle: 'George Orwell',
    sharedBy: '',
    image: 'books/1984.jpg',
    color: 'terracotta',
    clues: [
      { label: 'First line', text: '“It was a bright cold day in April, and the clocks were striking thirteen.”' },
      { label: 'The main character', text: 'A man at the Ministry of Truth whose job is rewriting old newspapers.' },
      { label: 'On the cover', text: 'A giant face with a moustache, looming over rows of identical people.' },
    ],
  },
  {
    id: 'book-03',
    kind: 'book',
    title: '101 Essays That Will Change the Way You Think',
    subtitle: 'Brianna Wiest',
    sharedBy: '',
    image: 'books/101-essays.jpg',
    color: 'sand',
    clues: [
      { label: 'What it is', text: 'Not one story but more than a hundred short pieces, and none of them fiction.' },
      { label: 'How to read it', text: 'Open it anywhere. Every piece stands on its own.' },
      { label: 'On the cover', text: 'Plain cream, nothing but type, and the title makes a promise.' },
    ],
  },
  {
    id: 'book-04',
    kind: 'book',
    title: 'The Kite Runner',
    subtitle: 'Khaled Hosseini',
    sharedBy: '',
    image: 'books/kite-runner.jpg',
    color: 'sage',
    clues: [
      { label: 'First line', text: '“I became what I am today at the age of twelve, on a frigid overcast day in the winter of 1975.”' },
      { label: 'Where it begins', text: 'Kabul: two boys and a winter kite-fighting tournament.' },
      { label: 'On the cover', text: 'A boy, seen from behind, holding a spool of string up to a blue sky.' },
    ],
  },
  {
    id: 'book-05',
    kind: 'book',
    title: 'I Fell in Love with Hope',
    subtitle: 'Lancali',
    sharedBy: '',
    image: 'books/i-fell-in-love-with-hope.jpg',
    color: 'lavender',
    clues: [
      { label: 'Where it happens', text: 'A group of young friends, and a hospital they know far too well.' },
      { label: 'The author', text: 'A first novel, by a writer who goes by a single name.' },
      { label: 'On the cover', text: 'Dark navy, yellow wildflowers and two skeletal hands.' },
    ],
  },
  {
    id: 'book-06',
    kind: 'book',
    title: 'The Archer',
    subtitle: 'Paulo Coelho',
    sharedBy: '',
    image: 'books/the-archer.jpg',
    color: 'butter',
    clues: [
      { label: 'What it is about', text: 'A master archer, a curious boy, and the way of the bow.' },
      { label: 'The author', text: 'The same writer as *The Alchemist*.' },
      { label: 'On the cover', text: 'Pale green, with a lone figure drawing a bow.' },
    ],
  },
];
