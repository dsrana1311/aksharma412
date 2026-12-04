/*
 * Background music: one seamless loop, played quietly through Web Audio.
 *
 * Browsers block sound until the visitor interacts, so the loop starts on the
 * first tap, click or key press and fades in. It fades out and pauses while
 * the tab is hidden, and the header toggle turns it off (remembered per device).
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
const FADE_IN = 3;
const FADE_OUT = 0.6;

type State = { enabled: boolean; playing: boolean };

let state: State = { enabled: readPref(), playing: false };
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;
let bytes: Promise<ArrayBuffer> | null = null;
let buffer: Promise<AudioBuffer> | null = null;
let suspendTimer = 0;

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

/** Download early (no AudioContext yet, so no autoplay warning); decode on first gesture. */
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

function ramp(to: number, seconds: number) {
  if (!ctx || !gain) return;
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  // Exponential approach (~98 % after `seconds`): gentler than a linear ramp at low levels.
  gain.gain.setTargetAtTime(to, now, seconds / 4);
}

function play() {
  clearTimeout(suspendTimer);
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    // iOS: play through the silent switch like a media player, not like a ringtone.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    ctx = new AC();
    gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
  }
  // resume() must be called inside the gesture handler on Safari.
  void ctx.resume();

  if (!source) {
    const audio = ctx;
    buffer ??= prefetch().then((b) => audio.decodeAudioData(b));
    buffer
      .then((buf) => {
        if (source || !gain || !state.enabled) return;
        const { start, end } = loopBounds(buf);
        source = audio.createBufferSource();
        source.buffer = buf;
        source.loop = true;
        source.loopStart = start;
        source.loopEnd = end;
        source.connect(gain);
        source.start(0, start);
        ramp(VOLUME, FADE_IN);
        set({ playing: true });
      })
      .catch(() => {
        buffer = null;
        bytes = null;
      });
    return;
  }
  ramp(VOLUME, FADE_IN / 2);
  set({ playing: true });
}

function pause() {
  if (!ctx) return;
  ramp(0, FADE_OUT);
  set({ playing: false });
  clearTimeout(suspendTimer);
  const audio = ctx;
  // Suspend after the fade so the device's audio hardware can sleep.
  suspendTimer = window.setTimeout(() => void audio.suspend(), FADE_OUT * 1000 + 200);
}

let armed = false;

/** Call once at startup: prefetch the track and start it on the first interaction. */
export function initMusic() {
  if (armed || typeof window === 'undefined') return;
  armed = true;

  const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1500));
  idle(() => void prefetch().catch(() => {}));

  const gestures = ['pointerdown', 'keydown', 'touchend'] as const;
  const first = (e: Event) => {
    // The toggle handles its own click; don't start the loop just before it turns it off.
    if ((e.target as Element | null)?.closest?.('[data-sound-toggle]')) return;
    gestures.forEach((g) => removeEventListener(g, first, true));
    if (state.enabled && !document.hidden) play();
  };
  gestures.forEach((g) => addEventListener(g, first, { capture: true, passive: true }));

  document.addEventListener('visibilitychange', () => {
    if (!state.enabled || !source) return;
    if (document.hidden) pause();
    else play();
  });
}

export function toggleMusic() {
  const enabled = !state.enabled;
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    /* private mode: preference lasts for this visit only */
  }
  set({ enabled });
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
