"use client";

/**
 * UI sound engine (v2). Every sound is synthesized procedurally with the Web Audio API:
 * zero audio files, zero base64 blobs, zero network fetches, zero third-party dependencies.
 *
 * - Off by default. Preferences are saved in localStorage and shared by every component on the page.
 * - Nothing touches Web Audio until sound is enabled and the visitor has interacted with the page.
 * - Safe to import on the server (SSR): every runtime call is a no-op there.
 * - Respects `prefers-reduced-motion` and `[data-motion="reduced"]` by default, with an explicit override.
 *
 * Architecture:
 * - Four sonic profiles (`SoundProfile`):
 *   - `tactile` (default): refined D-major pentatonic wood/marimba plucks + crisp filtered micro-transients.
 *   - `mechanical`: filtered noise bursts, resonant switch clicks, damped body knocks and rotary detents.
 *   - `glass`: crystalline FM harmonic chimes tuned in D-major pentatonic to pair with Frosted surfaces.
 *   - `studio`: sub-50 ms precision hardware ticks and ultra-clean confirmations.
 * - 46 semantic cues (superset of the 16 original names) grouped across 6 interaction families and 3 loudness kinds.
 * - Loudness: every cue is trimmed to its LUFS target (`micro` < `control` < `notice`, and `success` < `warn` < `error`).
 * - Playback: subtle pitch humanization (±2–4%) and ±1 dB variation, repeat thinning and softening, a 6-voice cap,
 *   a 4x-oversampled soft limiter beneath −1 dBFS, idle hardware suspend, and full node disconnection on end.
 */

import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

export type Layer = {
  kind: "tone" | "noise";
  /** Tone pitch, or noise filter frequency, in Hz. */
  freq: number;
  /** Start at this frequency and glide to `freq` over `ms`. */
  from?: number;
  ms?: number;
  /** Tone oscillator waveform. Defaults to `"sine"`. */
  waveform?: OscillatorType;
  /** Optional FM modulator ratio relative to carrier frequency (e.g. 2 or 3 for crystalline chimes). */
  fmRatio?: number;
  /** Optional FM modulation index (peak frequency deviation = freq * fmIndex), decaying into a pure tail. */
  fmIndex?: number;
  /** Optional FM index decay time constant in ms. Defaults to ~45% of `tau`. */
  fmTau?: number;
  /** Optional biquad filter applied to a tone layer to warm or focus harmonics. */
  toneFilter?: "bp" | "lp" | "hp";
  /** Cutoff or center frequency for `toneFilter`, in Hz. Defaults to `freq * 2`. */
  toneFilterFreq?: number;
  /** Noise only: band-pass (click or air), low-pass (thud), or high-pass (crisp transient). */
  filter?: "bp" | "lp" | "hp";
  q?: number;
  /** Start offset in ms. */
  at?: number;
  /** Attack time in ms. */
  attack: number;
  /** Decay time constant in ms. The layer is silent after about seven of these. */
  tau: number;
  /** Peak linear gain. */
  peak: number;
};

const tone = (freq: number, attack: number, tau: number, peak: number, extra: Partial<Layer> = {}): Layer => ({
  kind: "tone",
  freq,
  attack,
  tau,
  peak,
  ...extra,
});

const noise = (freq: number, q: number, attack: number, tau: number, peak: number, extra: Partial<Layer> = {}): Layer => ({
  kind: "noise",
  filter: "bp",
  freq,
  q,
  attack,
  tau,
  peak,
  ...extra,
});

/** Pitched wood/marimba timbre: a sine fundamental and a soft octave harmonic, struck in 2 ms and left to ring down. */
const pluck = (freq: number, tau: number, peak: number, extra: Partial<Layer> = {}): Layer[] => [
  tone(freq, 2, tau, peak, extra),
  tone(freq * 2, 2, tau / 2, peak * 0.2, { ...extra, from: extra.from && extra.from * 2 }),
];

/** A crisp moment: a short burst of band-passed noise around 1.2 to 2.6 kHz, below piercing shrillness. */
const click = (freq: number, peak: number, extra: Partial<Layer> = {}): Layer => noise(freq, 1.5, 1, 2.5, peak, extra);

/** Movement: band-passed noise sweeping smoothly from one frequency to another. */
const air = (from: number, to: number, attack: number, tau: number, peak: number, extra: Partial<Layer> = {}): Layer =>
  noise(to, 1.2, attack, tau, peak, { from, ms: attack + tau, ...extra });

/** Scale a sound by `db` decibels. This loudness trim brings each cue onto its LUFS target. */
const trim = (db: number, layers: Layer[]): Layer[] => layers.map((l) => ({ ...l, peak: l.peak * 10 ** (db / 20) }));

// D major pentatonic notes (D E F# A B) from B4 (493.88 Hz) upward, so every fundamental plays cleanly on laptop speakers.
const B4 = 493.88;
const D5 = 587.33;
const E5 = 659.26;
const Fs5 = 739.99;
const A5 = 880.0;
const B5 = 987.77;
const D6 = 1174.66;
const E6 = 1318.51;

/**
 * Default (`tactile`) palette: all 46 semantic interface cues in D major pentatonic.
 * The 16 original cue names keep their exact tonal grammar and loudness targets.
 */
export const SOUNDS = {
  /** A detent: the chart cursor lands on a new point, a slider or stepper crosses a step. */
  tick: trim(6.4, [click(2000, 0.1), tone(D6, 1, 3, 0.04)]),
  /** Barely there. No component plays it by default. */
  hover: trim(14.8, [click(1200, 0.05, { attack: 4, tau: 4, q: 3 })]),
  /** A crisp tactile tap on a button or interactive pad. */
  tap: trim(8.1, [click(1850, 0.085, { q: 1.8 }), tone(A5, 1, 3.2, 0.038)]),
  /** Key or button press down impulse. */
  press: trim(7.3, [click(1450, 0.095, { q: 2.0 }), tone(D5, 1, 3.6, 0.04)]),
  /** Lighter spring-back release transient following a press. */
  release: trim(9.5, [click(2250, 0.075, { q: 2.2, tau: 2.2 }), tone(B5, 1, 2.5, 0.028)]),
  /** Notched rotary or scrubber detent snap. */
  detent: trim(7.4, [click(2150, 0.095, { q: 2.8, tau: 2.4 }), tone(D6, 1, 3.2, 0.042)]),
  /** Delicate continuous tick while sliding along a track or range. */
  slideTick: trim(11.5, [click(2350, 0.07, { q: 2.6, attack: 1.5, tau: 2.2 }), tone(E6, 1, 2.4, 0.022)]),
  /** Subtle focus ring movement during intentional keyboard exploration. */
  focusTick: trim(11.0, [click(1550, 0.048, { q: 2.2, attack: 2, tau: 2.8 }), tone(B5, 1.5, 2.6, 0.02)]),
  /** Ultra-quiet opt-in pointer hover bead. */
  hoverTick: trim(11.4, [click(1350, 0.028, { q: 1.8, attack: 3.5, tau: 3.4 }), tone(D6, 3.5, 3.2, 0.013)]),
  /** A choice: a tab, option, row or series is picked. */
  select: trim(4.5, [click(2000, 0.05), ...pluck(A5, 16, 0.12)]),
  /** A switch, checkbox or toggle turns on. */
  toggleOn: trim(1.6, [click(1800, 0.04), ...pluck(D5, 14, 0.12), ...pluck(A5, 18, 0.12, { at: 40 })]),
  /** A switch, checkbox or toggle turns off. */
  toggleOff: trim(1.7, [click(1800, 0.04), ...pluck(A5, 14, 0.12), ...pluck(D5, 18, 0.12, { at: 40 })]),
  /** An element snaps cleanly to a grid, guide or magnetic anchor. */
  snap: trim(5.2, [click(2100, 0.06, { q: 2.0 }), ...pluck(A5, 14, 0.12, { from: Fs5, ms: 16 })]),
  /** A numeric stepper or counter increments upward. */
  stepUp: trim(5.6, [click(1950, 0.05), ...pluck(B5, 15, 0.11, { from: Fs5, ms: 18 })]),
  /** A numeric stepper or counter decrements downward. */
  stepDown: trim(5.5, [click(1650, 0.05), ...pluck(Fs5, 15, 0.11, { from: B5, ms: 18 })]),
  /** Switching between tabs, segments or workspace views. */
  tabSwitch: trim(4.5, [air(1100, 1750, 8, 10, 0.045), ...pluck(Fs5, 16, 0.11, { at: 8 })]),
  /** A panel, menu or popover opens. */
  open: trim(7.1, [air(700, 1800, 25, 18, 0.06), ...pluck(A5, 18, 0.08, { at: 25 })]),
  /** A panel, menu or popover closes. */
  close: trim(7.9, [air(1800, 700, 4, 16, 0.06), ...pluck(D5, 18, 0.08)]),
  /** A side drawer or sheet glides open. */
  drawerOpen: trim(5.4, [air(650, 1650, 26, 20, 0.065), ...pluck(A5, 20, 0.095, { from: E5, ms: 26, at: 22 })]),
  /** A side drawer or sheet glides shut. */
  drawerClose: trim(6.2, [air(1650, 650, 6, 18, 0.065), ...pluck(D5, 18, 0.095, { from: A5, ms: 24 })]),
  /** A modal dialog opens and claims focus. */
  dialogOpen: trim(2.6, [noise(900, 1.0, 2, 8, 0.045, { filter: "lp" }), ...pluck(D5, 15, 0.095), ...pluck(A5, 20, 0.11, { at: 32 })]),
  /** A modal dialog dismisses cleanly. */
  dialogClose: trim(3.5, [...pluck(A5, 14, 0.095), ...pluck(D5, 18, 0.1, { at: 28 }), air(1400, 650, 4, 14, 0.04, { at: 20 })]),
  /** A lightweight popover or floating menu opens. */
  popoverOpen: trim(5.6, [air(900, 1950, 14, 12, 0.05), ...pluck(B5, 15, 0.095, { at: 14 })]),
  /** A lightweight popover or floating menu closes. */
  popoverClose: trim(6.0, [air(1850, 850, 4, 12, 0.05), ...pluck(E5, 15, 0.095)]),
  /** An item joins a list. */
  add: trim(3.4, [click(2000, 0.05), ...pluck(B5, 22, 0.12, { from: E5, ms: 25 })]),
  /** An item leaves a list. */
  remove: trim(3.7, [click(1400, 0.05), ...pluck(E5, 20, 0.12, { from: B5, ms: 25 })]),
  /** A value or snippet is copied to the clipboard. */
  copy: trim(2.9, [click(2150, 0.05), ...pluck(Fs5, 13, 0.1), ...pluck(B5, 16, 0.11, { at: 32 })]),
  /** Content is pasted into an editor or field. */
  paste: trim(3.1, [click(1450, 0.06), ...pluck(D5, 14, 0.11), ...pluck(Fs5, 17, 0.1, { at: 26 })]),
  /** An item or record is deleted. */
  delete: trim(4.3, [noise(1050, 1.4, 2, 12, 0.055, { filter: "lp" }), ...pluck(B4, 18, 0.12, { from: Fs5, ms: 28 })]),
  /** The previous edit is reversed (undo). */
  undo: trim(5.4, [...pluck(E5, 16, 0.11, { from: A5, ms: 26 }), click(1750, 0.045, { at: 38 })]),
  /** An item is picked up to be dragged. */
  lift: trim(7.4, [air(900, 1600, 6, 10, 0.05), ...pluck(D6, 12, 0.08)]),
  /** A dragged item is set down, moved or not. */
  drop: trim(6, [click(1200, 0.08, { tau: 3 }), ...pluck(D5, 12, 0.12)]),
  /** Drag interaction begins on a card, row or handle. */
  dragStart: trim(5.6, [air(950, 1750, 8, 11, 0.05), ...pluck(D6, 14, 0.095, { from: Fs5, ms: 18 })]),
  /** Dragged item settles into its drop target. */
  dragDrop: trim(4.8, [click(1150, 0.085, { tau: 3.2 }), ...pluck(D5, 15, 0.12, { from: E5, ms: 16 })]),
  /** An animated number lands on its value. */
  countDone: trim(1.6, [click(2000, 0.04), ...pluck(D6, 30, 0.13)]),
  /** An informational toast arrives quietly. */
  toastInfo: trim(2.0, [...pluck(Fs5, 22, 0.11), ...pluck(A5, 26, 0.11, { at: 52 })]),
  /** An action finished. A rising fourth that resolves on D. */
  success: trim(-0.5, [...pluck(A5, 30, 0.12), ...pluck(D6, 40, 0.13, { at: 70 })]),
  /** A positive completion toast arrives. */
  toastSuccess: trim(1.2, [...pluck(A5, 22, 0.12), ...pluck(D6, 28, 0.13, { at: 52 })]),
  /** A value crosses a marked limit. Ends on an open fifth, so it asks for attention. */
  threshold: trim(1.5, [...pluck(A5, 24, 0.11), ...pluck(E6, 36, 0.12, { at: 60 })]),
  /** Finished, but needs a look. The same note twice: it asks, it does not resolve. */
  warn: trim(1, [...pluck(B5, 30, 0.12), ...pluck(B5, 40, 0.12, { at: 110 })]),
  /** A cautionary toast arrives and asks for review. */
  toastWarn: trim(2.2, [...pluck(B5, 22, 0.12), ...pluck(B5, 28, 0.12, { at: 72 })]),
  /** A recoverable failure. A falling fourth, low. Calm, not a buzzer. */
  error: trim(1.6, [...pluck(E5, 30, 0.13), ...pluck(B4, 40, 0.14, { at: 110 })]),
  /** An error toast signals a recoverable issue. */
  toastError: trim(3.0, [...pluck(E5, 22, 0.13), ...pluck(B4, 28, 0.14, { at: 68 })]),
  /** A milestone is reached or a workflow finishes with a warm rising arpeggio. */
  celebrate: trim(0.4, [...pluck(D5, 20, 0.1), ...pluck(A5, 22, 0.11, { at: 44 }), ...pluck(D6, 30, 0.12, { at: 88 })]),
  /** Input validation rejection or locked action: muted double-knock, calm and non-punishing. */
  errorShake: trim(3.8, [
    noise(850, 1.2, 1.5, 8, 0.075, { filter: "lp" }),
    ...pluck(D5, 16, 0.13),
    noise(780, 1.2, 1.5, 8, 0.08, { filter: "lp", at: 62 }),
    ...pluck(B4, 22, 0.14, { at: 62 }),
  ]),
  /** Access granted, lock released or licence activated: crisp latch click into a bright fifth. */
  unlock: trim(1.4, [click(2200, 0.055), ...pluck(A5, 20, 0.11, { at: 16 }), ...pluck(E6, 28, 0.12, { at: 58 })]),
} satisfies Record<string, Layer[]>;

export type SoundName = keyof typeof SOUNDS;
export type SoundKind = "micro" | "control" | "notice";
export type SoundFamily = "micro" | "controls" | "overlays" | "editing" | "drag" | "notifications";
export type SoundProfile = "tactile" | "mechanical" | "glass" | "studio";

export const SOUND_PROFILES: readonly SoundProfile[] = ["tactile", "mechanical", "glass", "studio"];
export const DEFAULT_SOUND_PROFILE: SoundProfile = "tactile";
export const SOUND_FAMILIES: readonly SoundFamily[] = ["micro", "controls", "overlays", "editing", "drag", "notifications"];

/** What each sound is, which interaction family it belongs to, and its K-weighted loudness target in LUFS. */
export const SPEC: Record<SoundName, { kind: SoundKind; lufs: number; family: SoundFamily }> = {
  tick: { kind: "micro", lufs: -46, family: "micro" },
  hover: { kind: "micro", lufs: -52, family: "micro" },
  tap: { kind: "micro", lufs: -46, family: "micro" },
  press: { kind: "micro", lufs: -46, family: "micro" },
  release: { kind: "micro", lufs: -47, family: "micro" },
  detent: { kind: "micro", lufs: -45, family: "micro" },
  slideTick: { kind: "micro", lufs: -47, family: "micro" },
  focusTick: { kind: "micro", lufs: -49, family: "micro" },
  hoverTick: { kind: "micro", lufs: -51, family: "micro" },

  select: { kind: "control", lufs: -34, family: "controls" },
  toggleOn: { kind: "control", lufs: -34, family: "controls" },
  toggleOff: { kind: "control", lufs: -34, family: "controls" },
  snap: { kind: "control", lufs: -34, family: "controls" },
  stepUp: { kind: "control", lufs: -34, family: "controls" },
  stepDown: { kind: "control", lufs: -34, family: "controls" },
  tabSwitch: { kind: "control", lufs: -35, family: "controls" },

  open: { kind: "control", lufs: -34, family: "overlays" },
  close: { kind: "control", lufs: -34, family: "overlays" },
  drawerOpen: { kind: "control", lufs: -34, family: "overlays" },
  drawerClose: { kind: "control", lufs: -34, family: "overlays" },
  dialogOpen: { kind: "control", lufs: -34, family: "overlays" },
  dialogClose: { kind: "control", lufs: -34, family: "overlays" },
  popoverOpen: { kind: "control", lufs: -35, family: "overlays" },
  popoverClose: { kind: "control", lufs: -35, family: "overlays" },

  add: { kind: "control", lufs: -34, family: "editing" },
  remove: { kind: "control", lufs: -34, family: "editing" },
  copy: { kind: "control", lufs: -34, family: "editing" },
  paste: { kind: "control", lufs: -34, family: "editing" },
  delete: { kind: "control", lufs: -34, family: "editing" },
  undo: { kind: "control", lufs: -34, family: "editing" },

  lift: { kind: "control", lufs: -35, family: "drag" },
  drop: { kind: "control", lufs: -34, family: "drag" },
  dragStart: { kind: "control", lufs: -35, family: "drag" },
  dragDrop: { kind: "control", lufs: -34, family: "drag" },

  countDone: { kind: "notice", lufs: -33, family: "notifications" },
  toastInfo: { kind: "notice", lufs: -33, family: "notifications" },
  success: { kind: "notice", lufs: -32, family: "notifications" },
  toastSuccess: { kind: "notice", lufs: -32, family: "notifications" },
  unlock: { kind: "notice", lufs: -32, family: "notifications" },
  celebrate: { kind: "notice", lufs: -32, family: "notifications" },
  threshold: { kind: "notice", lufs: -31, family: "notifications" },
  warn: { kind: "notice", lufs: -31, family: "notifications" },
  toastWarn: { kind: "notice", lufs: -31, family: "notifications" },
  error: { kind: "notice", lufs: -30, family: "notifications" },
  toastError: { kind: "notice", lufs: -30, family: "notifications" },
  errorShake: { kind: "notice", lufs: -30, family: "notifications" },
};

/** The longest each kind may last, from start to silence, in ms. */
export const MAX_MS: Record<SoundKind, number> = { micro: 40, control: 200, notice: 400 };

/** How long a sound lasts from start to silence, in ms. */
export function soundDuration(layers: readonly Layer[]): number {
  return Math.max(0, ...layers.map((l) => (l.at ?? 0) + l.attack + 7 * l.tau));
}

// ---------------------------------------------------------------------------------------------
// Sonic profiles: procedural transformations that give each profile its own acoustic physics
// while preserving musical consonance, loudness hierarchy, and strict duration ceilings.

function clampDuration(layers: Layer[], maxMs: number): Layer[] {
  const current = soundDuration(layers);
  if (current <= maxMs || current <= 0) return layers;
  const ratio = (maxMs * 0.96) / current;
  return layers.map((layer) => ({
    ...layer,
    at: layer.at !== undefined ? Number((layer.at * ratio).toFixed(2)) : undefined,
    attack: Math.max(0.5, Number((layer.attack * Math.min(1, ratio)).toFixed(2))),
    tau: Math.max(1.2, Number((layer.tau * ratio).toFixed(2))),
    ms: layer.ms !== undefined ? Math.max(4, Number((layer.ms * ratio).toFixed(2))) : undefined,
    fmTau: layer.fmTau !== undefined ? Math.max(1.5, Number((layer.fmTau * ratio).toFixed(2))) : undefined,
  }));
}

function buildMechanical(name: SoundName, base: readonly Layer[]): Layer[] {
  const kind = SPEC[name].kind;
  const out: Layer[] = [];
  const sawToneAt = new Set<number>();

  for (const layer of base) {
    if (layer.kind === "noise") {
      const isSweep = layer.from !== undefined && layer.ms !== undefined;
      if (isSweep) {
        // Mechanical slide rail: tighter bandpass air with crisp latch start.
        out.push({
          ...layer,
          filter: "bp",
          from: Math.min(3400, (layer.from ?? layer.freq) * 1.15),
          freq: Math.min(3400, layer.freq * 1.15),
          q: Math.min(4.2, (layer.q ?? 1.2) * 1.9),
          attack: Math.max(1, layer.attack * 0.55),
          tau: Math.max(2.5, layer.tau * 0.65),
          peak: layer.peak * 0.92,
        });
      } else {
        // Crisp switch actuator burst (bandpass 2.2–3.4 kHz, Q 2.8–4.0).
        const center = Math.min(3400, Math.max(1700, layer.freq * 1.25));
        out.push({
          ...layer,
          filter: "bp",
          freq: center,
          q: Math.min(4.5, Math.max(2.6, (layer.q ?? 1.5) * 1.65)),
          attack: Math.max(0.6, layer.attack * 0.65),
          tau: Math.max(1.8, layer.tau * 0.85),
          peak: layer.peak * 1.05,
        });
      }
      continue;
    }

    // Tone layers become damped physical enclosure knocks & switch-leaf resonances.
    const slot = Math.round(layer.at ?? 0);
    const isHarmonic = sawToneAt.has(slot);
    sawToneAt.add(slot);

    if (isHarmonic) {
      // Replace the soft octave overtone with a crisp switch-leaf transient burst on the same beat.
      out.push({
        kind: "noise",
        filter: "bp",
        freq: Math.min(3300, Math.max(1900, layer.freq * 1.2)),
        q: kind === "micro" ? 3.4 : 3.0,
        at: layer.at,
        attack: 0.7,
        tau: kind === "micro" ? 1.8 : 2.6,
        peak: Math.min(0.18, layer.peak * 1.35),
      });
    } else {
      // Damped low-pass triangle body resonance keeps pitch identity while sounding mechanical and dry.
      const tauScale = kind === "micro" ? 0.75 : kind === "control" ? 0.58 : 0.65;
      out.push({
        ...layer,
        waveform: "triangle",
        toneFilter: "lp",
        toneFilterFreq: Math.min(2600, layer.freq * 1.45),
        q: 1.2,
        attack: Math.max(0.8, layer.attack * 0.65),
        tau: Math.max(2.2, layer.tau * tauScale),
        peak: layer.peak * (kind === "micro" ? 1.05 : 1.08),
      });
    }
  }

  return clampDuration(out, MAX_MS[kind]);
}

function buildGlass(name: SoundName, base: readonly Layer[]): Layer[] {
  const kind = SPEC[name].kind;
  const out: Layer[] = [];
  const seenAt = new Set<number>();

  for (const layer of base) {
    if (layer.kind === "noise") {
      // Frosted breath & delicate crystal clinks: narrower Q, airy shimmer.
      const isSweep = layer.from !== undefined && layer.ms !== undefined;
      out.push({
        ...layer,
        filter: "bp",
        freq: Math.min(3200, layer.freq * 1.22),
        from: layer.from !== undefined ? Math.min(3200, layer.from * 1.22) : undefined,
        q: isSweep ? 2.0 : Math.min(4.2, (layer.q ?? 1.5) * 1.85),
        attack: Math.max(1.2, layer.attack * 1.05),
        tau: Math.max(2.2, layer.tau * (isSweep ? 0.95 : 0.9)),
        peak: layer.peak * (isSweep ? 0.8 : 0.78),
      });
      continue;
    }

    const slot = Math.round(layer.at ?? 0);
    const isHarmonic = seenAt.has(slot);
    seenAt.add(slot);

    if (isHarmonic) {
      // Shimmering crystalline upper harmonic with gentle decay.
      out.push({
        ...layer,
        waveform: "sine",
        attack: Math.max(1.2, layer.attack * 0.9),
        tau: Math.max(3, layer.tau * 1.15),
        peak: layer.peak * 0.85,
      });
    } else {
      // Crystalline FM carrier on the exact D-major pentatonic pitch.
      const fmRatio = kind === "notice" ? 3 : 2;
      const fmIndex = kind === "micro" ? 0.35 : kind === "control" ? 0.48 : 0.55;
      const tauScale = kind === "micro" ? 1.05 : kind === "control" ? 1.08 : 1.0;
      out.push({
        ...layer,
        waveform: "sine",
        fmRatio,
        fmIndex,
        fmTau: Math.max(3, layer.tau * 0.38),
        attack: Math.max(1.2, layer.attack * 0.9),
        tau: Math.max(2.5, layer.tau * tauScale),
        peak: layer.peak * 0.92,
      });
    }
  }

  return clampDuration(out, MAX_MS[kind]);
}

function buildStudio(name: SoundName, base: readonly Layer[]): Layer[] {
  const kind = SPEC[name].kind;
  // Precision mastering-console timing: micro <= 24 ms, control strictly sub-50 ms (<= 48 ms), notices crisp <= 175 ms.
  const targetCap = kind === "micro" ? 24 : kind === "control" ? 48 : 175;
  const tauScale = kind === "micro" ? 0.62 : kind === "control" ? 0.34 : 0.45;
  const atScale = kind === "control" ? 0.45 : 0.6;

  const out: Layer[] = base.map((layer) => {
    if (layer.kind === "noise") {
      return {
        ...layer,
        filter: "bp",
        freq: Math.min(2800, Math.max(1500, layer.freq * 1.08)),
        from: layer.from !== undefined ? Math.min(2800, Math.max(1100, layer.from * 1.08)) : undefined,
        q: Math.min(3.6, Math.max(2.0, (layer.q ?? 1.5) * 1.45)),
        at: layer.at !== undefined ? Number((layer.at * atScale).toFixed(2)) : undefined,
        attack: Math.max(0.6, Math.min(1.8, layer.attack * 0.5)),
        tau: Math.max(1.6, layer.tau * tauScale),
        ms: layer.ms !== undefined ? Math.max(4, layer.ms * 0.45) : undefined,
        peak: layer.peak * 0.92,
      };
    }
    return {
      ...layer,
      waveform: "sine",
      at: layer.at !== undefined ? Number((layer.at * atScale).toFixed(2)) : undefined,
      attack: Math.max(1.0, Math.min(1.8, layer.attack * 0.65)),
      tau: Math.max(2.6, layer.tau * tauScale),
      ms: layer.ms !== undefined ? Math.max(5, layer.ms * 0.45) : undefined,
      peak: layer.peak * (kind === "control" ? 1.06 : 1.04),
    };
  });

  return clampDuration(out, targetCap);
}

function buildProfileBank(profile: SoundProfile): Record<SoundName, Layer[]> {
  if (profile === "tactile") return SOUNDS;
  const entries = (Object.keys(SOUNDS) as SoundName[]).map((name) => {
    const base = SOUNDS[name];
    const layers =
      profile === "mechanical"
        ? buildMechanical(name, base)
        : profile === "glass"
          ? buildGlass(name, base)
          : buildStudio(name, base);
    return [name, layers] as const;
  });
  return Object.fromEntries(entries) as Record<SoundName, Layer[]>;
}

/** All 4 sonic profile banks, each covering every cue in `SOUNDS`. */
export const PROFILES: Record<SoundProfile, Record<SoundName, Layer[]>> = {
  tactile: SOUNDS,
  mechanical: buildProfileBank("mechanical"),
  glass: buildProfileBank("glass"),
  studio: buildProfileBank("studio"),
};

/** Resolve the synthesis layers for a cue under a given profile (defaults to `tactile`). */
export function getSoundLayers(name: SoundName, profile: SoundProfile = DEFAULT_SOUND_PROFILE): readonly Layer[] {
  const bank = PROFILES[profile] ?? SOUNDS;
  return bank[name] ?? SOUNDS[name];
}

// ---------------------------------------------------------------------------------------------
// Playback rules. Pure, so they can be tested without audio.

/** At most this many sounds ring at once. Micro sounds give way earlier, at half. */
export const MAX_VOICES = 6;
/** A sound asked for again sooner than this after itself is dropped, in ms. */
export const MIN_GAP: Record<SoundKind, number> = { micro: 60, control: 80, notice: 80 };
/** A sound repeated within this many ms plays softer, down to half its level, so a fast run never hammers. */
export const SOFTEN_MS = 200;

/** Whether a sound may start, and at what level: 0 drops it, 1 is full. */
export function admit(name: SoundName, sinceLast: number, sounding: number): number {
  const kind = SPEC[name].kind;
  if (sinceLast < MIN_GAP[kind] || sounding >= (kind === "micro" ? MAX_VOICES / 2 : MAX_VOICES)) return 0;
  return Math.min(1, Math.max(0.5, sinceLast / SOFTEN_MS));
}

/** The master limiter's transfer curve: straight up to -8 dBFS, then bending smoothly toward a -1 dBFS ceiling. */
export function softLimit(x: number): number {
  const knee = 0.4;
  const room = 0.89 - knee;
  const a = Math.abs(x);
  return a <= knee ? x : Math.sign(x) * (knee + room * Math.tanh((a - knee) / room));
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/**
 * Schedule a sound's layers on `ctx`, starting at `t0` seconds. Returns the number of layers started.
 * Works on a live context and on an OfflineAudioContext, so tests and waveform previews render the real thing.
 * `onEnd` runs once, when the last layer has finished and every node has been disconnected.
 */
export function renderLayers(
  ctx: BaseAudioContext,
  out: AudioNode,
  layers: readonly Layer[],
  t0: number,
  opts: { pitch?: number; level?: number; onEnd?: () => void } = {},
): number {
  if (layers.length === 0) {
    opts.onEnd?.();
    return 0;
  }
  const pitch = Math.min(2, Math.max(0.5, opts.pitch ?? 1));
  const level = Math.max(0, opts.level ?? 1);
  let left = layers.length;

  for (const layer of layers) {
    const start = t0 + (layer.at ?? 0) / 1000;
    const attack = Math.max(0.0004, layer.attack / 1000);
    const tau = Math.max(0.001, layer.tau / 1000);
    const glideEnd = start + (layer.ms ?? 0) / 1000;
    const stopAt = start + attack + 7 * tau;

    // Linear attack from zero, then an exponential approach to zero. This shape cannot click or DC-pop.
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(layer.peak * level, start + attack);
    gain.gain.setTargetAtTime(0, start + attack, tau);
    gain.connect(out);

    const safeFreq = (hz: number) => Math.max(20, Math.min(20000, hz * pitch));
    const glide = (param: AudioParam) => {
      param.setValueAtTime(safeFreq(layer.from ?? layer.freq), start);
      if (layer.from !== undefined && layer.ms) param.exponentialRampToValueAtTime(safeFreq(layer.freq), glideEnd);
    };

    let source: AudioScheduledSourceNode;
    let filter: BiquadFilterNode | undefined;
    let modOsc: OscillatorNode | undefined;
    let modGain: GainNode | undefined;

    if (layer.kind === "tone") {
      const osc = ctx.createOscillator();
      osc.type = layer.waveform ?? "sine";
      glide(osc.frequency);

      if (layer.fmRatio && layer.fmIndex) {
        modOsc = ctx.createOscillator();
        modGain = ctx.createGain();
        const startCarrier = safeFreq(layer.from ?? layer.freq);
        const endCarrier = safeFreq(layer.freq);
        modOsc.frequency.setValueAtTime(Math.min(20000, startCarrier * layer.fmRatio), start);
        if (layer.from !== undefined && layer.ms) {
          modOsc.frequency.exponentialRampToValueAtTime(Math.min(20000, endCarrier * layer.fmRatio), glideEnd);
        }
        const fmTau = Math.max(0.002, (layer.fmTau ?? Math.max(3, layer.tau * 0.45)) / 1000);
        modGain.gain.setValueAtTime(startCarrier * layer.fmIndex, start);
        modGain.gain.setTargetAtTime(0, start + attack, fmTau);
        modOsc.connect(modGain).connect(osc.frequency);
        modOsc.start(start);
        modOsc.stop(stopAt);
      }

      if (layer.toneFilter) {
        filter = ctx.createBiquadFilter();
        filter.type = layer.toneFilter === "lp" ? "lowpass" : layer.toneFilter === "hp" ? "highpass" : "bandpass";
        filter.frequency.setValueAtTime(safeFreq(layer.toneFilterFreq ?? layer.freq * 2), start);
        filter.Q.value = layer.toneFilter === "bp" ? (layer.q ?? 2) : (layer.q ?? 0.707);
        osc.connect(filter).connect(gain);
      } else {
        osc.connect(gain);
      }

      osc.start(start);
      source = osc;
    } else {
      const buffer = ctx.createBufferSource();
      buffer.buffer = noiseBuffer(ctx);
      buffer.loop = true;
      filter = ctx.createBiquadFilter();
      filter.type = layer.filter === "lp" ? "lowpass" : layer.filter === "hp" ? "highpass" : "bandpass";
      // A low-pass/high-pass Q is in decibels: -3 is flat. A band-pass Q is the resonance ratio.
      filter.Q.value = layer.filter === "lp" || layer.filter === "hp" ? -3 : (layer.q ?? 1);
      glide(filter.frequency);
      buffer.connect(filter).connect(gain);
      buffer.start(start, Math.random());
      source = buffer;
    }

    source.stop(stopAt);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      filter?.disconnect();
      modOsc?.disconnect();
      modGain?.disconnect();
      if (--left === 0) opts.onEnd?.();
    };
  }

  return layers.length;
}

/** The gain for a volume from 0 to 1. Squared, because loudness is not heard in a straight line. */
export const masterGain = (volume: number) => 1.5 * volume * volume;

/** The master chain on `ctx`: volume, then the soft limiter, then the speakers. Sounds connect to `input`. */
export function createOutput(ctx: BaseAudioContext, volume: number): { input: GainNode } {
  const input = ctx.createGain();
  input.gain.value = masterGain(volume);
  // A wave shaper reads its curve over -1 to 1, so the signal goes in at a quarter and the curve covers four times that.
  const pad = ctx.createGain();
  pad.gain.value = 0.25;
  const limiter = ctx.createWaveShaper();
  limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => softLimit(((i - 1024) / 1024) * 4));
  limiter.oversample = "4x";
  input.connect(pad).connect(limiter).connect(ctx.destination);
  return { input };
}

// ---------------------------------------------------------------------------------------------
// Live engine: one shared context, created only when sound is on and the page has been used.

const STORE_ENABLED = "thrum:sound";
const STORE_VOLUME = "thrum:sound-volume";
const STORE_PROFILE = "thrum:sound-profile";
const STORE_REDUCED_MOTION = "thrum:sound-reduced-motion";

/** A sound requested while audio was still waking up is dropped if it is older than this. */
const STALE_MS = 300;
/** Release the audio device after this many silent milliseconds so the hardware sleeps between interactions. */
export const IDLE_SUSPEND_MS = 1000;

/**
 * Detects a frozen hardware audio clock (common on iOS Safari after screen lock/unlock, where `state` reports
 * `"running"` while `currentTime` stops advancing).
 */
export function isClockStalled(elapsedWallMs: number, deltaAudioSec: number): boolean {
  return elapsedWallMs > 250 && deltaAudioSec <= 0;
}

/** True when reduced motion is active via `[data-motion="reduced"]` or OS `prefers-reduced-motion: reduce`. SSR-safe. */
export function isReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (document.documentElement?.dataset?.motion === "reduced") return true;
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
}

function isValidProfile(value: unknown): value is SoundProfile {
  return typeof value === "string" && (SOUND_PROFILES as readonly string[]).includes(value);
}

export type PlayOptions = {
  /** Override the active sonic profile for this call only. */
  profile?: SoundProfile;
  /** Per-call volume multiplier (0 to 1), scaling the current master volume without mutating it. */
  volume?: number;
  /** Per-call pitch multiplier (0.5 to 2), combined with subtle pitch humanization. */
  pitch?: number;
  /** Explicitly bypass reduced-motion suppression (e.g., direct user audition in a playground). */
  ignoreReducedMotion?: boolean;
};

type State = {
  enabled: boolean;
  volume: number;
  profile: SoundProfile;
  respectReducedMotion: boolean;
};

const SERVER_STATE: State = {
  enabled: false,
  volume: 0.8,
  profile: DEFAULT_SOUND_PROFILE,
  respectReducedMotion: true,
};

let state: State = SERVER_STATE;
let loaded = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let sounding = 0;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let lastWallMs = 0;
let lastAudioTime = 0;
let pending: { name: SoundName; at: number; level: number; profile: SoundProfile; pitch: number } | null = null;
const lastPlayed: Partial<Record<SoundName, number>> = {};
const listeners = new Set<() => void>();

function cancelIdle(): void {
  if (idleTimer !== null) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
}

function scheduleIdle(context: AudioContext): void {
  cancelIdle();
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (sounding === 0 && ctx === context && context.state === "running") {
      lastWallMs = 0;
      void context.suspend().catch(() => {});
    }
  }, IDLE_SUSPEND_MS);
}

function resetContext(): void {
  cancelIdle();
  const stale = ctx;
  ctx = null;
  master = null;
  sounding = 0;
  lastWallMs = 0;
  lastAudioTime = 0;
  if (stale) void stale.close().catch(() => {});
}

function load(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const volume = Number(localStorage.getItem(STORE_VOLUME) ?? NaN);
    const savedProfile = localStorage.getItem(STORE_PROFILE);
    const savedReduced = localStorage.getItem(STORE_REDUCED_MOTION);
    state = {
      enabled: localStorage.getItem(STORE_ENABLED) === "1",
      volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : SERVER_STATE.volume,
      profile: isValidProfile(savedProfile) ? savedProfile : SERVER_STATE.profile,
      respectReducedMotion: savedReduced === null ? SERVER_STATE.respectReducedMotion : savedReduced === "1",
    };
  } catch {
    // Storage is blocked (private mode, strict settings). Defaults hold for this visit.
  }
}

function update(next: State): void {
  state = next;
  try {
    localStorage.setItem(STORE_ENABLED, next.enabled ? "1" : "0");
    localStorage.setItem(STORE_VOLUME, String(next.volume));
    localStorage.setItem(STORE_PROFILE, next.profile);
    localStorage.setItem(STORE_REDUCED_MOTION, next.respectReducedMotion ? "1" : "0");
  } catch {
    // Not saved. The choice still holds for this visit.
  }
  for (const listener of listeners) listener();
}

function audio(): AudioContext | null {
  if (ctx) return ctx;
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  const context = new Ctor();
  ctx = context;
  master = createOutput(context, state.volume).input;
  // A hidden page releases the audio device; the next sound wakes it.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && ctx === context) {
      cancelIdle();
      lastWallMs = 0;
      void context.suspend().catch(() => {});
    }
  });
  return context;
}

function start(name: SoundName, level: number, profile: SoundProfile, pitchScale: number): void {
  if (!ctx || !master) return;
  const context = ctx;
  cancelIdle();
  lastWallMs = performance.now();
  lastAudioTime = context.currentTime;
  // Subtle ±2–4% pitch humanization keeps repeated triggers alive rather than robotic.
  const spread = SPEC[name].kind === "micro" || profile === "mechanical" ? 0.036 : 0.02;
  const humanizedPitch = pitchScale * (1 + (Math.random() * 2 - 1) * spread);
  const layers = getSoundLayers(name, profile);
  sounding += 1;
  renderLayers(context, master, layers, context.currentTime, {
    pitch: humanizedPitch,
    level: level * 10 ** ((Math.random() * 2 - 1) / 20),
    onEnd: () => {
      sounding = Math.max(0, sounding - 1);
      if (sounding === 0 && ctx === context) scheduleIdle(context);
    },
  });
}

/** Play a sound, if the visitor has sound on. Safe to call anywhere, any number of times. */
export function play(name: SoundName, options?: PlayOptions): void {
  load();
  if (!state.enabled) return;
  if (typeof document === "undefined" || document.hidden) return;
  if (state.respectReducedMotion && !options?.ignoreReducedMotion && isReducedMotion()) return;
  // Browsers block audio until the page has been clicked or typed in. Do not even create a context before that.
  if (typeof navigator !== "undefined" && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;

  const callVolume = options?.volume !== undefined && Number.isFinite(options.volume) ? Math.min(1, Math.max(0, options.volume)) : 1;
  if (callVolume <= 0) return;

  const now = performance.now();
  const admitted = admit(name, now - (lastPlayed[name] ?? -Infinity), sounding);
  if (!admitted) return;

  const profile = options?.profile && isValidProfile(options.profile) ? options.profile : state.profile;
  const pitch = options?.pitch !== undefined && Number.isFinite(options.pitch) ? Math.min(2, Math.max(0.5, options.pitch)) : 1;
  const level = admitted * callVolume;

  cancelIdle();
  let context = audio();
  if (!context) return;

  // Recover from a closed or stopped-clock AudioContext (iOS Safari after device lock/backgrounding).
  if (
    context.state === "closed" ||
    (context.state === "running" && lastWallMs > 0 && isClockStalled(now - lastWallMs, context.currentTime - lastAudioTime))
  ) {
    resetContext();
    context = audio();
    if (!context) return;
  }

  lastPlayed[name] = now;

  if (context.state !== "running") {
    lastWallMs = 0;
    // Keep only the latest request, and drop it if waking the audio device takes too long.
    pending = { name, at: now, level, profile, pitch };
    const waking = context;
    waking
      .resume()
      .then(() => {
        const cue = pending;
        pending = null;
        if (cue && state.enabled && ctx === waking && performance.now() - cue.at < STALE_MS) {
          start(cue.name, cue.level, cue.profile, cue.pitch);
        }
      })
      .catch(() => {
        if (ctx === waking) resetContext();
      });
    return;
  }
  start(name, level, profile, pitch);
}

export function isSoundEnabled(): boolean {
  load();
  return state.enabled;
}

/** Turn sound on or off. Call it from a click or key handler: turning it on is what unlocks audio. */
export function setSoundEnabled(on: boolean): void {
  load();
  if (on === state.enabled) return;
  update({ ...state, enabled: on });
  if (on) {
    if (master && ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(masterGain(state.volume), ctx.currentTime);
    }
    play("toggleOn", { ignoreReducedMotion: true });
  } else if (ctx && master) {
    // Fade out whatever is ringing, then release the audio device.
    cancelIdle();
    lastWallMs = 0;
    const context = ctx;
    master.gain.setTargetAtTime(0, context.currentTime, 0.005);
    setTimeout(() => {
      if (!state.enabled && ctx === context) void context.suspend().catch(() => {});
    }, 60);
  }
}

/** Read the current volume (0 to 1). */
export function getVolume(): number {
  load();
  return state.volume;
}

/** Set the volume from 0 to 1. Anything else is ignored. */
export function setVolume(volume: number): void {
  load();
  if (!Number.isFinite(volume)) return;
  const next = Math.min(1, Math.max(0, volume));
  update({ ...state, volume: next });
  if (ctx && master && state.enabled) master.gain.setTargetAtTime(masterGain(next), ctx.currentTime, 0.015);
}

/** Read the active sonic profile. */
export function getSoundProfile(): SoundProfile {
  load();
  return state.profile;
}

/** Switch the active sonic profile (`tactile`, `mechanical`, `glass`, or `studio`). Invalid values are ignored. */
export function setSoundProfile(profile: SoundProfile): void {
  load();
  if (!isValidProfile(profile) || profile === state.profile) return;
  update({ ...state, profile });
}

/** Whether ambient component sounds defer to reduced-motion settings. */
export function getRespectReducedMotion(): boolean {
  load();
  return state.respectReducedMotion;
}

/** Configure whether component sounds suppress automatically when reduced motion is active. */
export function setRespectReducedMotion(respect: boolean): void {
  load();
  if (respect === state.respectReducedMotion) return;
  update({ ...state, respectReducedMotion: respect });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot(): State {
  load();
  return state;
}

// ---------------------------------------------------------------------------------------------
// React provider & hook.

type SoundContextValue = {
  profile?: SoundProfile;
  volume?: number;
  respectReducedMotion?: boolean;
};

const SoundContext = createContext<SoundContextValue | null>(null);

export type SoundProviderProps = {
  /** Scoped sonic profile for descendants inside this provider. */
  profile?: SoundProfile;
  /** Optional subtree volume multiplier (0 to 1). */
  volume?: number;
  /** Override reduced-motion suppression for descendants. */
  respectReducedMotion?: boolean;
  /** Optional initial profile applied to the shared store if no profile has been saved yet. */
  defaultProfile?: SoundProfile;
  /** Optional initial volume (0 to 1) applied to the shared store if no volume has been saved yet. */
  defaultVolume?: number;
  children?: ReactNode;
};

/**
 * Optional provider to scope a sonic profile, volume multiplier, or reduced-motion policy to a React subtree.
 * Components outside a provider read and write the shared global sound store directly.
 */
export function SoundProvider({
  profile,
  volume,
  respectReducedMotion,
  defaultProfile,
  defaultVolume,
  children,
}: SoundProviderProps) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (defaultProfile && isValidProfile(defaultProfile) && !localStorage.getItem(STORE_PROFILE)) {
        setSoundProfile(defaultProfile);
      }
      if (defaultVolume !== undefined && Number.isFinite(defaultVolume) && !localStorage.getItem(STORE_VOLUME)) {
        setVolume(defaultVolume);
      }
    } catch {
      // Storage blocked; keep in-memory defaults.
    }
  }, [defaultProfile, defaultVolume]);

  const value = useMemo<SoundContextValue>(
    () => ({ profile, volume, respectReducedMotion }),
    [profile, volume, respectReducedMotion],
  );

  return createElement(SoundContext.Provider, { value }, children);
}

/** React hook for sound controls, profile selection, reduced-motion override, and playback. */
export function useSound() {
  const current = useSyncExternalStore(subscribe, snapshot, () => SERVER_STATE);
  const scoped = useContext(SoundContext);
  const scopedProfile = scoped?.profile;
  const scopedVolume = scoped?.volume;
  const scopedRespect = scoped?.respectReducedMotion;

  const playScoped = useCallback(
    (name: SoundName, options?: PlayOptions) => {
      if (!scoped && !options) {
        play(name);
        return;
      }
      const nextVolume =
        options?.volume !== undefined && scopedVolume !== undefined
          ? options.volume * scopedVolume
          : (options?.volume ?? scopedVolume);
      const ignoreReducedMotion =
        options?.ignoreReducedMotion ?? (scopedRespect === false ? true : undefined);
      play(name, {
        profile: options?.profile ?? scopedProfile,
        volume: nextVolume,
        pitch: options?.pitch,
        ignoreReducedMotion,
      });
    },
    [scoped, scopedProfile, scopedVolume, scopedRespect],
  );

  return {
    ...current,
    profile: scopedProfile ?? current.profile,
    respectReducedMotion: scopedRespect ?? current.respectReducedMotion,
    play: playScoped,
    setEnabled: setSoundEnabled,
    setVolume,
    setProfile: setSoundProfile,
    setRespectReducedMotion,
  };
}
