import { Fragment, type CSSProperties, type ReactNode } from 'react';

/*
 * Tiny inline formatter for content strings:
 *   *italic*   → <em>
 *   ==mark==   → <mark> (butter highlighter)
 */

export interface Segment {
  text: string;
  em?: boolean;
  mark?: boolean;
}

export function parseRich(text: string): Segment[] {
  const out: Segment[] = [];
  const re = /(\*[^*]+\*|==[^=]+==)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i) });
    const tok = m[0];
    if (tok.startsWith('==')) out.push({ text: tok.slice(2, -2), mark: true });
    else out.push({ text: tok.slice(1, -1), em: true });
    last = i + tok.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

export const plain = (text: string) => text.replace(/\*|==/g, '');

/** Render a content string with its inline formatting. */
export function rich(text: string): ReactNode {
  return parseRich(text).map((s, i) =>
    s.em ? <em key={i}>{s.text}</em> : s.mark ? <mark key={i}>{s.text}</mark> : <Fragment key={i}>{s.text}</Fragment>,
  );
}

/** Join class names, skipping falsy values. */
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');

/** Style object with CSS custom properties. */
export const vars = (v: Record<string, string | number | undefined>) => v as CSSProperties;

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const roman = (n: number) => ROMAN[n - 1] ?? String(n);
