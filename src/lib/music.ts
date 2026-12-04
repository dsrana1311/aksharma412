/*
 * Background music: one seamless loop, played quietly through Web Audio.
 *
 * It starts as soon as the page loads, with a slow fade-in. Most browsers block
 * sound until the visitor interacts; then the header's music button invites one
 * tap, and the first tap, click or key press anywhere starts it. It fades out and
 * pauses while the tab is hidden, and the header toggle turns it off (remembered
 * per device).
 *
 * The track in public/audio/bgm.mp3 has its end crossfaded into its start, so
 * the loop point is inaudible. AudioBufferSourceNode.loop is sample-accurate;
 * an <audio loop> element leaves a short gap on most browsers.
 */
import { useSyncExternalStore } from 'react';

const SRC = `${import.meta.env.BASE_URL}audio/bgm.mp3`;
const STORAGE_KEY = 'acp-sound';
/** Playback level. The file is normalised to about -20 LUFS; this sits well under speech. */
const VOLUME = 0.32;
/** Seconds for the very first fade-in: slow, so the music blooms rather than switches on. */
const FADE_IN = 5;
/** Seconds to fade back in after the toggle or after returning to the tab. */
const FADE_BACK = 2.5;
const FADE_OUT = 0.6;
/** How long to wait for the browser to allow sound before asking for a tap. */
const AUTOPLAY_GRACE = 700;

/**
 * enabled: the visitor wants music (the header toggle; remembered per device).
 * playing: sound is actually coming out.
 * needsTap: the browser blocked autoplay, so the header asks for one tap.
 */
type State = { enabled: boolean; playing: boolean; needsTap: boolean };

let state: State = { enabled: readPref(), playing: false, needsTap: false };
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;
let bytes: Promise<ArrayBuffer> | null = null;
let buffer: Promise<AudioBuffer> | null = null;
let suspendTimer = 0;
let startedOnce = false;

function readPref() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function prefetch() {
  bytes ??= fetch(SRC).then((r) => {
    if (!r.ok) throw new Error(`bgm: ${r.status}`);
    return r.arrayBuffer();
  });
  return bytes;
}

/** Skip encoder padding at either end so the loop has no silent gap. */
function loopBounds(buf: AudioBuffer) {
  const n = buf.length;
  let first = n;
  let last = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    let i = 0;
    while (i < n && Math.abs(d[i]) < 1e-4) i++;
    let j = n - 1;
    while (j > i && Math.abs(d[j]) < 1e-4) j--;
    first = Math.min(first, i);
    last = Math.max(last, j);
  }
  if (last <= first) return { start: 0, end: buf.duration };
  return { start: first / buf.sampleRate, end: (last + 1) / buf.sampleRate };
}

/**
 * Glide the volume to `to` along an S-curve: it starts almost imperceptibly, swells
 * through the middle and settles softly. Built from short linear segments, which every
 * browser can cancel cleanly if the visitor toggles mid-fade.
 */
function ramp(to: number, seconds: number) {
  if (!ctx || !gain) return;
  const g = gain.gain;
  const now = ctx.currentTime;
  const from = g.value;
  g.cancelScheduledValues(now);
  g.setValueAtTime(from, now);
  const steps = Math.max(8, Math.round(seconds * 12));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    // Rising: ease-in-out shaped by a power so the first second is a whisper.
    // Falling: plain ease-in-out.
    const e = (1 - Math.cos(Math.PI * t)) / 2;
    const k = to > from ? Math.pow(e, 1.6) : e;
    g.linearRampToValueAtTime(from + (to - from) * k, now + t * seconds);
  }
}

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  // iOS: play through the silent switch like a media player, not like a ringtone.
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  ctx = new AC();
  gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  ctx.addEventListener('statechange', sync);
  return ctx;
}

/** Fade in once both the context is running and the track is decoded and started. */
function sync() {
  if (!ctx || !source) return;
  if (ctx.state === 'running' && state.enabled && !document.hidden) {
    if (!state.playing) {
      ramp(VOLUME, startedOnce ? FADE_BACK : FADE_IN);
      startedOnce = true;
      set({ playing: true, needsTap: false });
    }
  }
}

function play() {
  clearTimeout(suspendTimer);
  const audio = ensureContext();
  if (!audio) return;
  // resume() must be called inside the gesture handler on Safari. Outside a gesture
  // it simply stays pending until the browser allows sound.
  void audio.resume().then(sync, () => {});

  if (!source) {
    buffer ??= prefetch().then((b) => audio.decodeAudioData(b));
    buffer
      .then((buf) => {
        if (source || !gain) return;
        const { start, end } = loopBounds(buf);
        source = audio.createBufferSource();
        source.buffer = buf;
        source.loop = true;
        source.loopStart = start;
        source.loopEnd = end;
        source.connect(gain);
        source.start(0, start);
        sync();
      })
      .catch(() => {
        buffer = null;
        bytes = null;
      });
    return;
  }
  sync();
}

function pause() {
  if (!ctx) return;
  ramp(0, FADE_OUT);
  set({ playing: false });
  clearTimeout(suspendTimer);
  const audio = ctx;
  // Suspend after the fade so the device's audio hardware can sleep.
  suspendTimer = window.setTimeout(() => {
    if (!state.playing) void audio.suspend();
  }, FADE_OUT * 1000 + 200);
}

let armed = false;

/**
 * Call once at startup. Tries to play straight away (with a slow fade-in); where the
 * browser blocks sound until the visitor interacts, the header asks for a tap, and the
 * first tap, click or key press anywhere starts it.
 */
export function initMusic() {
  if (armed || typeof window === 'undefined') return;
  armed = true;

  if (state.enabled) {
    play();
    window.setTimeout(() => {
      // Blocked (not merely still loading the track): ask for a tap.
      if (state.enabled && !state.playing && ctx?.state !== 'running') set({ needsTap: true });
    }, AUTOPLAY_GRACE);
  } else {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500));
    idle(() => void prefetch().catch(() => {}));
  }

  const gestures = ['pointerdown', 'keydown', 'touchend', 'click'] as const;
  const first = (e: Event) => {
    // The toggle handles its own click.
    if ((e.target as Element | null)?.closest?.('[data-sound-toggle]')) return;
    if (state.playing || !state.enabled) {
      if (state.playing) gestures.forEach((g) => removeEventListener(g, first, true));
      return;
    }
    if (!document.hidden) play();
  };
  gestures.forEach((g) => addEventListener(g, first, { capture: true, passive: true }));

  document.addEventListener('visibilitychange', () => {
    if (!state.enabled || !source || !ctx) return;
    if (document.hidden) {
      if (state.playing) pause();
    } else if (ctx.state !== 'closed') {
      play();
    }
  });
}

/** Start the music from a tap on the header's invitation. */
export function startMusic() {
  if (!state.enabled) {
    toggleMusic();
    return;
  }
  play();
}

export function toggleMusic() {
  // Wanted but blocked by the browser: this tap is the permission, so start it.
  if (state.enabled && !state.playing) {
    play();
    return;
  }
  const enabled = !state.enabled;
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    /* private mode: preference lasts for this visit only */
  }
  set({ enabled, needsTap: false });
  if (enabled) play();
  else pause();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => state;

export function useMusic() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
