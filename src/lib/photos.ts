import manifest from 'virtual:photo-manifest';
import { photos } from '../content/photos';
import type { Photo, PhotoChapter } from '../content/types';

const available = new Set(manifest);

const normalise = (file: string) => file.trim().replace(/^\/+/, '').replace(/^public\//, '').replace(/^images\//, '');

/** URL of an image inside public/images, or null if the file isn't there yet. */
export function imageUrl(file?: string): string | null {
  if (!file) return null;
  const clean = normalise(file);
  return available.has(clean) ? `${import.meta.env.BASE_URL}images/${clean}` : null;
}

/**
 * Optional smaller copies: "kerala/opening.jpg" can sit next to "kerala/opening@900.jpg"
 * (900 px on the long edge) and "kerala/opening@1200.jpg" (1200 px). The browser picks
 * the smallest one that is sharp enough for the screen; copies that don't exist are skipped.
 */
export function imageSrcSet(file?: string): string | undefined {
  const full = imageUrl(file);
  if (!full || !file) return undefined;
  const sized = (w: number) => imageUrl(normalise(file).replace(/(\.[a-z0-9]+)$/i, `@${w}$1`));
  const candidates = [900, 1200].flatMap((w) => {
    const url = sized(w);
    return url ? [`${url} ${w}w`] : [];
  });
  return candidates.length ? [...candidates, `${full} 1800w`].join(', ') : undefined;
}

export const photosFor = (chapter: PhotoChapter) => photos.filter((p) => p.chapter === chapter);

export const photoById = (id: string) => photos.find((p) => p.id === id);

/** Art-book plate number: position in the photos list. */
export const plateOf = (photo: Photo) => photos.indexOf(photo) + 1;

/** "2025-12-30" → "'25 12 30", like a film camera's date imprint. */
export function stampOf(date: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  if (!m) return '';
  return `’${m[1].slice(2)} ${m[2]} ${m[3]}`;
}

export function longDate(date: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  if (!m) return date;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
