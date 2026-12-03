// Tuner maths (js/pitch.js) and presets (js/instruments.js): cents, nearest string, and that
// YIN reads a slightly detuned string accurately enough for the ±5-cent "in tune" mark.
import test from 'node:test';
import assert from 'node:assert/strict';
import { yin, centsOff, foldOctave, nearestString, median, inTune, IN_TUNE_CENTS } from '../js/pitch.js';
import { TUNER_PRESETS } from '../js/instruments.js';

const SR = 44100, N = 8192;
const midiFreq = m => 440 * 2 ** ((m - 69) / 12);
const detuned = (midi, cents) => midiFreq(midi) * 2 ** (cents / 1200);
function tone(freq) {
  const x = new Float32Array(N);
  for (let i = 0; i < N; i++) [1, 0.6, 0.4, 0.25].forEach((a, h) => { x[i] += 0.3 * a * Math.sin(2 * Math.PI * freq * (h + 1) * i / SR + h); });
  return x;
}

test('cents: sharp is positive, flat negative, an octave is 1200', () => {
  assert.ok(Math.abs(centsOff(440, 69)) < 1e-9);
  assert.ok(Math.abs(centsOff(detuned(40, 7), 40) - 7) < 1e-6);
  assert.ok(Math.abs(centsOff(detuned(40, -12), 40) + 12) < 1e-6);
  assert.ok(Math.abs(centsOff(880, 69) - 1200) < 1e-6);
});

test('in tune means within ±5 cents', () => {
  assert.equal(IN_TUNE_CENTS, 5);
  assert.ok(inTune(4.9) && inTune(-5) && !inTune(5.1) && !inTune(-8));
});

test('nearest string picks the closest target, even when far off', () => {
  const std = TUNER_PRESETS.guitar.standard.strings.map(s => s.midi);
  assert.equal(nearestString(detuned(45, 30), std).index, 1);      // A string, 30 cents sharp
  assert.equal(nearestString(detuned(40, -40), std).index, 0);     // low E, flat
  const hit = nearestString(midiFreq(64), std);                    // high e, not the low E two octaves down
  assert.equal(hit.index, 5); assert.ok(Math.abs(hit.cents) < 1e-6);
  const five = TUNER_PRESETS.bass.five.strings.map(s => s.midi);
  assert.equal(nearestString(detuned(23, 10), five).index, 0);     // low B on a 5-string
});

test('a string heard an octave off still reads as that string', () => {
  assert.ok(Math.abs(foldOctave(1203) - 3) < 1e-9 && Math.abs(foldOctave(-1195) - 5) < 1e-9);
  const bass = TUNER_PRESETS.bass.standard.strings.map(s => s.midi);
  const hit = nearestString(detuned(33 + 12, 4), bass);            // A string's 2nd harmonic
  assert.equal(hit.index, 1); assert.ok(Math.abs(hit.cents - 4) < 1e-6);
});

test('median ignores one wild reading', () => {
  assert.equal(median([1, 2, 300, 3, 2]), 2);
  assert.equal(median([1, 3]), 2);
});

test('presets: every tuning asked for, low to high, with the right notes', () => {
  assert.deepEqual(Object.keys(TUNER_PRESETS.guitar), ['standard', 'dropD', 'halfDown', 'openG', 'dadgad']);
  assert.deepEqual(Object.keys(TUNER_PRESETS.bass), ['standard', 'five', 'dropD']);
  const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const SHARP = { 'C#': 'Db', 'D#': 'Eb', 'F#': 'Gb', 'G#': 'Ab', 'A#': 'Bb' };
  for (const [inst, list] of Object.entries(TUNER_PRESETS)) for (const [id, p] of Object.entries(list)) {
    const m = p.strings.map(s => s.midi);
    assert.deepEqual(m, m.slice().sort((a, b) => a - b), `${inst} ${id} runs low to high`);
    p.strings.forEach(s => assert.equal(SHARP[s.note] || s.note, NAMES[s.midi % 12], `${inst} ${id}: ${s.note} = midi ${s.midi}`));
  }
  assert.deepEqual(TUNER_PRESETS.guitar.dadgad.strings.map(s => s.note).join(''), 'DADGAD');
  assert.deepEqual(TUNER_PRESETS.guitar.halfDown.strings.map(s => s.midi), [39, 44, 49, 54, 58, 63]);
});

test('YIN reads a detuned string to within 2 cents, low B to high e', () => {
  for (const midi of [23, 28, 38, 40, 45, 55, 64]) for (const c of [-20, -4, 0, 3, 15]) {
    const r = yin(tone(detuned(midi, c)), SR);
    const got = centsOff(r.freq, midi);
    assert.ok(Math.abs(got - c) < 2, `midi ${midi} at ${c} cents read as ${got.toFixed(2)}`);
  }
});
