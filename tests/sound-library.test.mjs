import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis.window || {};
const L = await import('../js/sound-library.js');
const { SOUND_SETS } = await import('../js/sound-sets.js');
import { readFileSync, existsSync } from 'node:fs';

test('onset skips the silence an MP3 decoder may add', () => {
  const sr = 1000, x = new Float32Array(500);
  for (let i = 40; i < 500; i++) x[i] = Math.sin(i) * 0.8;
  assert.ok(Math.abs(L.onset(x, sr) - 0.039) < 0.002);
  assert.equal(L.onset(new Float32Array(100), sr), 0);
});

test('sound choices: synth first, every listed set exists with a licence', () => {
  assert.equal(L.chosenSound('guitar'), 'synth'); // guitar keeps the synth until another sound is picked
  for (const inst of ['guitar', 'bass', 'piano', 'drums']) {
    assert.ok(L.hasSoundChoice(inst), `${inst} has a Sound picker`);
    const opts = L.soundOptions(inst);
    assert.equal(opts[0].id, 'synth');
    assert.ok(opts.some(o => o.id === L.chosenSound(inst)), `${inst} default is an option`);
  }
  for (const [inst, list] of Object.entries(SOUND_SETS)) for (const s of list) {
    const dir = new URL(`../sounds/${inst}/${s.id}/`, import.meta.url);
    const meta = JSON.parse(readFileSync(new URL('set.json', dir)));
    assert.match(s.licence, /CC0|Public domain/, `${s.id} licence`);
    assert.ok(existsSync(new URL('LICENSE.txt', dir)), `${s.id} LICENSE.txt`);
    assert.ok(meta.files.length >= 8, `${s.id} files`);
    for (const f of meta.files) assert.ok(existsSync(new URL(f.file, dir)), `${s.id}/${f.file}`);
  }
});

test('piano: electric piano set and the two organs are choices; organs only on piano', () => {
  const ids = L.soundOptions('piano').map(o => o.id);
  for (const id of ['fm-epiano', 'organ', 'organ-vibrato']) assert.ok(ids.includes(id), id);
  for (const inst of ['guitar', 'bass', 'drums']) assert.ok(!L.soundOptions(inst).some(o => o.id.startsWith('organ')), inst);
  assert.deepEqual(L.soundOptions('guitar').map(o => o.id), ['synth', 'acoustic-archtop', 'clean-electric', 'nylon']);
});

test('organ drawbars: 8 = full, each step about 3 dB, footages on the right harmonics', async () => {
  const { drawbarAmps } = await import('../js/piano/sound.js');
  const a = drawbarAmps([8, 8, 8, 4, 0, 0, 0, 0, 0]);
  assert.equal(a[1], 1); assert.equal(a[2], 1); assert.equal(a[3], 1);   // 16', 8' (the key's pitch), 5 1/3'
  assert.ok(Math.abs(a[4] - 10 ** (-12 / 20)) < 1e-9);                     // 4' at drawbar 4
  assert.equal(a[6] + a[8] + a[10] + a[12] + a[16], 0);
  assert.equal(drawbarAmps([0, 0, 0, 0, 0, 0, 0, 0, 8])[16], 1);          // 1' = harmonic 16
});
