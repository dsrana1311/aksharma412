import type { Photo } from './types';

/*
 * ─────────────────────────────────────────────────────────────
 *  PHOTOGRAPHS
 * ─────────────────────────────────────────────────────────────
 *
 *  1. Put the photo in public/images/<folder>/ using the file name below
 *     (or change `file` to match your file name).
 *  2. Write the caption, the alt text and the date.
 *
 *  Until a file exists, the site shows a labelled placeholder with the
 *  exact path it is waiting for. Recommended export: JPEG or WebP,
 *  about 2000 px on the long edge, under ~600 KB each.
 *
 *  Order matters: photos are numbered "Pl. 1, Pl. 2…" in this order,
 *  and the chapter-02 gallery shows its photos in this order.
 *  You can add or remove chapter-02 entries freely.
 */

export const photos: Photo[] = [
  // ── Opening screen ─────────────────────────────────────────
  {
    id: 'opening',
    chapter: 'opening',
    file: 'kerala/opening.jpg',
    alt: 'Aparna standing against a stone wall in a black top, glasses on, smiling at the camera',
    caption: 'Kerala, December 2025',
    date: '', // 'YYYY-MM-DD' adds the orange film-date stamp; '' hides it
    place: 'Kerala',
    aspect: '4/5',
    focus: '50% 30%',
  },

  // ── Chapter 01 · The beginning of something ordinary ──────
  {
    id: 'trip-01',
    chapter: 'chapter-01',
    file: 'kerala/trip-01.jpg',
    alt: 'Aparna lying back on a stone wall in front of a large lichen-covered rock, bag beside her',
    caption: 'On a stone wall, Kerala',
    date: '',
    place: 'Kerala',
    aspect: '4/3',
    focus: '60% 50%',
  },
  {
    id: 'trip-02',
    chapter: 'chapter-01',
    file: 'kerala/trip-02.jpg',
    alt: 'Aparna at a wooden café table in warm light, mid-conversation, looking to one side',
    caption: 'A café, Kerala',
    date: '',
    place: 'Kerala',
    aspect: '4/5',
    focus: '50% 40%',
  },

  // ── Chapter 02 · The photographs found their way (gallery, any number) ──
  {
    id: 'shared-01',
    chapter: 'chapter-02',
    file: 'memories/shared-01.jpg',
    alt: 'The sun setting behind a row of apartment buildings, framed between two trees on a grassy slope',
    caption: 'Sunset between the trees',
    date: '',
    aspect: '4/3',
    focus: '50% 50%',
  },
  {
    id: 'shared-02',
    chapter: 'chapter-02',
    file: 'memories/shared-02.jpg',
    alt: 'A group selfie of seven friends on a beach at sunset, waves and a green cliff behind them',
    caption: 'The beach in Kerala',
    date: '',
    aspect: '4/3',
    focus: '50% 45%',
  },
  {
    id: 'shared-03',
    chapter: 'chapter-02',
    file: 'memories/shared-03.jpg',
    alt: 'Seven friends sitting in a row on a stone ledge beneath a huge lichen-covered rock, Aparna third from the left',
    caption: 'Under the big rock',
    date: '',
    aspect: '4/3',
    focus: '50% 55%',
  },
  {
    id: 'shared-04',
    chapter: 'chapter-02',
    file: 'memories/shared-04.jpg',
    alt: 'Aparna and two friends on the rocks doing the three wise monkeys: one covering his eyes, Aparna covering her ears and smiling, one covering her mouth',
    caption: 'See no evil, hear no evil',
    date: '',
    aspect: '4/3',
    focus: '50% 45%',
  },
  {
    id: 'shared-05',
    chapter: 'chapter-02',
    file: 'memories/shared-05.jpg',
    alt: 'A small wave breaking right at the camera, droplets caught in the air, with the sun setting over the sea behind it',
    caption: 'A wave at sunset',
    date: '',
    aspect: '4/3',
    focus: '50% 50%',
  },
  {
    id: 'shared-06',
    chapter: 'chapter-02',
    file: 'memories/shared-06.jpg',
    alt: 'An old family photograph: a baby in a white dress sits on a marble step while an older man in a white mundu reaches out to steady her, and a young girl and boy stand by the doorway behind them',
    caption: 'An old photograph',
    date: '',
    aspect: '4/3',
    focus: '50% 40%',
  },
  {
    id: 'shared-07',
    chapter: 'chapter-02',
    file: 'memories/shared-07.jpg',
    alt: 'Eight friends standing together in a living room in front of white double doors, smiling at the camera',
    caption: 'All of us, indoors',
    date: '',
    aspect: '4/3',
    focus: '50% 40%',
  },
  {
    id: 'shared-08',
    chapter: 'chapter-02',
    file: 'memories/shared-08.jpg',
    alt: 'Someone with curly hair blown by the wind, seen from behind, sitting on a rock ledge and looking out over the mountains at sunset',
    caption: 'Sunset over the mountains',
    date: '',
    aspect: '3/4',
    focus: '50% 72%',
  },
  // To add more: copy an entry above, give it a new id and file, e.g.
  // { id: 'shared-09', chapter: 'chapter-02', file: 'memories/shared-06.jpg', alt: '…', caption: '…', date: '' },

  // ── Chapter 06 · The closing photograph ─────────────────────
  {
    id: 'closing',
    chapter: 'chapter-06',
    file: 'details/closing.jpg',
    alt: 'A small figure with arms stretched wide at the foot of a giant tree in a misty forest',
    caption: 'Among the giant trees',
    date: '',
    aspect: '3/4',
    focus: '50% 60%',
  },

  // ── Chapter 06 · The horizon: full width, the year-ahead wish written over it ──
  {
    id: 'golden-gate',
    chapter: 'horizon',
    file: 'memories/golden-gate.jpg',
    alt: 'Aparna seen from behind, in a brown jacket with her long dark hair caught by the evening light, looking out at the Golden Gate Bridge at sunset',
    caption: 'Golden Gate, San Francisco',
    date: '',
    place: 'San Francisco',
    aspect: '3/4',
    focus: '32% 45%',
  },
];
