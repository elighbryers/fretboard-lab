// The piano sound (docs/research-piano.md F1), chosen under Keyboard → More or Settings:
// - Salamander Grand (the default): the 30-note MP3 web subset (Alexander Holm, CC BY 3.0, credited
//   under Progress → About), self-hosted in sounds/piano/, played with smplr 1.2.0 (MIT, vendored
//   in js/vendor/). The lesson's range (C3–C6) loads first, the rest in the background.
// - Splendid Grand, Upright piano or Electric piano (FM): public-domain / CC0 sets in sounds/piano/<id>/
//   (js/sound-library.js).
// - Organ (with or without vibrato): a drawbar organ made here, nothing to download.
// - Synth: a short synth piano, which also plays straight away while samples download.
// The service worker keeps the files for offline use.
import { context, output, setVoice } from '../audio.js';
import { wireSound, noteVoice, chosenSound } from '../sound-library.js';
import { midiToFreq } from '../theory.js';

// Samples every minor third from A0 to C8, named as in the source set (Ds = D#, Fs = F#).
const NAMES = ['C', 'Ds', 'Fs', 'A'], PC = { C: 0, Ds: 3, Fs: 6, A: 9 };
export const SAMPLES = [];
for (let o = 0; o <= 7; o++) for (const n of NAMES) { const midi = 12 * (o + 1) + PC[n]; if (midi >= 21) SAMPLES.push({ name: `${n}${o}`, midi }); }
SAMPLES.push({ name: 'C8', midi: 108 });
const BASE = new URL('../../sounds/piano/', import.meta.url).href;
// Each sample covers the notes from one below to one above it (minor thirds apart).
export const regionsFor = list => list.map(s => ({ sample: s.name, keyRange: [s.midi - 1, s.midi + 1], pitch: s.midi }));
export const NEAR = [48, 84];

let near = null, far = null, nearReady = false, farReady = false, loading = null;
export const pianoStatus = { loaded: 0, total: SAMPLES.length, onChange: null };

function preset(list) { return { samples: { baseUrl: BASE, formats: ['mp3'] }, groups: [{ regions: regionsFor(list) }] }; }
export function loadPiano() {
  if (loading) return loading;
  const c = context();
  if (!c) return Promise.resolve(false);
  loading = import('../vendor/smplr-1.2.0.mjs').then(async ({ Sampler }) => {
    const inNear = s => s.midi >= NEAR[0] - 2 && s.midi <= NEAR[1] + 2;
    near = Sampler(c, { preset: preset(SAMPLES.filter(inNear)), destination: output() });
    await near.ready; nearReady = true;
    pianoStatus.loaded = SAMPLES.filter(inNear).length; pianoStatus.onChange?.();
    far = Sampler(c, { preset: preset(SAMPLES.filter(s => !inNear(s))), destination: output() });
    await far.ready; farReady = true;
    pianoStatus.loaded = SAMPLES.length; pianoStatus.onChange?.();
    return true;
  }).catch(e => { console.warn('Piano samples could not load; using the synth piano.', e); return false; });
  return loading;
}

// The instant fallback: a soft two-oscillator tone with a piano-like decay.
function synthPiano(midi, t, volume, out) {
  const c = context(), f = midiToFreq(midi), g = c.createGain(), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = Math.min(6000, f * 6);
  const dur = 1.6 + Math.max(0, (72 - midi) / 30);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32 * volume, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [[1, 'triangle', 1], [2, 'sine', 0.35], [3, 'sine', 0.12]].forEach(([h, type, a]) => {
    const o = c.createOscillator(), og = c.createGain();
    o.type = type; o.frequency.value = f * h; og.gain.value = a;
    o.connect(og).connect(lp); o.start(t); o.stop(t + dur + 0.05);
  });
  lp.connect(g).connect(out);
  return t;
}

/* ---------- organ: drawbars, added up in one periodic wave ----------
   A tonewheel organ's drawbars are sine tones at fixed footages; 8' is the key's own pitch. Each wave
   is built on the 16' (an octave below), so the footages are harmonics 1, 3, 2, 4, 6, 8, 10, 12 and 16.
   Drawbar steps are about 3 dB each (8 = full, 0 = off). Registration 88 8400 000: warm, a little body. */
export const DRAWBARS = [8, 8, 8, 4, 0, 0, 0, 0, 0];
const FOOTAGE_HARMONIC = [1, 3, 2, 4, 6, 8, 10, 12, 16];
export function drawbarAmps(bars = DRAWBARS) {
  const amps = new Array(17).fill(0);
  bars.forEach((n, i) => { if (n > 0) amps[FOOTAGE_HARMONIC[i]] += 10 ** (-(8 - n) * 3 / 20); });
  return amps;
}
let organWave = null;
export const ORGAN_HOLD = 0.9; // a tap or drill note holds this long; the play-along passes each note's length
function organVoice(midi, t, volume, out, dur, vibrato) {
  const c = context(), f = midiToFreq(midi);
  if (!organWave || organWave.context !== c) {
    const amps = drawbarAmps(), imag = Float32Array.from(amps);
    organWave = { context: c, wave: c.createPeriodicWave(new Float32Array(amps.length), imag) };
  }
  const len = Math.min(6, Math.max(0.12, dur ?? ORGAN_HOLD)), end = t + len;
  const o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
  o.setPeriodicWave(organWave.wave);
  o.frequency.value = f / 2;          // the wave's 1st harmonic is the 16'
  lp.type = 'lowpass'; lp.frequency.value = 5200;
  // Organs don't fade while held: a quick rise, flat, a short release.
  const level = 0.2 * Math.min(1.2, volume); // held notes stack: a 4-note chord still stays under full scale
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + 0.008);
  g.gain.setValueAtTime(level, end);
  g.gain.exponentialRampToValueAtTime(0.0001, end + 0.08);
  if (vibrato) {
    // A slow, gentle vibrato (about 6 Hz, ±7 cents) that eases in.
    const lfo = c.createOscillator(), depth = c.createGain();
    lfo.frequency.value = 6.2;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(7, t + 0.25);
    lfo.connect(depth).connect(o.detune);
    lfo.start(t); lfo.stop(end + 0.1);
  }
  o.connect(lp).connect(g).connect(out);
  o.start(t); o.stop(end + 0.1);
  return t;
}

let setVoiceFn = null; // a sample set from sounds/piano/<id>/ once it has loaded
export function pianoVoice(midi, t, volume, out, dur) {
  const id = chosenSound('piano');
  if (id === 'synth') return synthPiano(midi, t, volume, out);
  if (id === 'organ' || id === 'organ-vibrato') return organVoice(midi, t, volume, out, dur, id === 'organ-vibrato');
  if (id !== 'salamander') return setVoiceFn ? setVoiceFn(midi, t, volume, out) : synthPiano(midi, t, volume, out);
  const inNear = midi >= NEAR[0] && midi <= NEAR[1];
  const s = inNear && nearReady ? near : !inNear && farReady ? far : null;
  if (s) { s.start({ note: midi, time: t, velocity: Math.round(40 + 70 * Math.min(1, volume)), duration: 2.5 }); return t; }
  return synthPiano(midi, t, volume, out);
}

export function usePianoSound() {
  setVoice(pianoVoice);
  // Loads after the first tap (the AudioContext needs a gesture); Salamander uses smplr.
  const none = () => {};
  wireSound('piano', { apply: set => { setVoiceFn = set ? noteVoice(set, set.meta.id === 'fm-epiano' ? 0.45 : 0.8) : null; }, special: { salamander: loadPiano, organ: none, 'organ-vibrato': none } });
}
