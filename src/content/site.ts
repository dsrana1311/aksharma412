/*
 * ─────────────────────────────────────────────────────────────
 *  NAMES, DATES AND THE FEW LINES THAT FRAME THE WHOLE PIECE
 * ─────────────────────────────────────────────────────────────
 */

export const site = {
  title: 'A Collection of Perspectives',
  subtitle: "A collection of photographs, conversations and things we've shared since Kerala.",

  /** Her name, as written on the envelope and in the footer. */
  recipient: 'Aparna',
  /** Your name — signs the letter and the footer. Leave '' to hide the signature. */
  sender: 'Deepak',

  /** Shown on the opening screen. */
  metDate: '30 December 2025',
  place: 'Kerala',

  /** Year shown in the footer. */
  year: '2026',

  /** Optional date line at the top of the letter, e.g. '14 December 2026'. Leave '' to hide. */
  letterDate: '',

  /**
   * Drawings made by turning circles (Fourier epicycles): "Happy Birthday!" written by
   * circles in Chapter 06, and a line portrait as a postscript after the letter.
   * Switched off for now; set to true to bring both back. See scripts/fourier/README.md.
   */
  drawnInCircles: false,

  /**
   * The line the whole piece is built around. It sits between the photographs (02)
   * and the conversations (03). ==word== is highlighted.
   */
  takeaway: [
    "I'm glad that led to all the conversations that followed.",
  ],
};
