// Drum notation from a groove, as ABC for abcjs (docs/research-drums.md D1): kick in the bottom
// space, snare on the third space, toms around it, cymbals with x noteheads above, hi-hat foot
// below the staff. One chord per step, so step k of the grid is note k of the staff (the playhead
// moves through both together). Pure: tested in tests/drums.test.mjs.
import { KIT, piece, stepsOf } from './kit.js';

// Note lengths (L:1/16): a 16th-grid step is 1, so a beat is 4; on an 8th-triplet grid each step is 2/3.
const len = (steps, sub) => (sub === 3 ? '2/3' : sub === 2 ? String(steps * 2) : steps === 1 ? '' : String(steps));
// grooveAbcMap(g) -> { abc, index: step -> the note's number inside its bar (or -1 for a held/rest step) }.
// Select it with .abcjs-mm{bar}.abcjs-n{index} (abcjs counts notes per measure).
// Inside each beat, a hit lasts until the next hit (16th grids), so a rock beat reads as eighth notes.
// stems: 'up' (the default, "modern": everything stems up, one voice) or 'split' ("traditional": hands and
// cymbals stems up, kick and hi-hat foot stems down, as two voices on one staff). Both voices break each
// beat at the same steps, so a step has the same note number in either voice and the playhead lights both.
export const FEET = ['kick', 'phat'];
export function grooveAbcMap(g, { title = '', perLine = 2, stems = 'up' } = {}) {
  const n = stepsOf(g), barSteps = g.beats * g.sub, index = new Array(n).fill(-1);
  const at = Array.from({ length: n }, () => []);
  Object.entries(g.hits).forEach(([p, steps]) => steps.forEach(s => { if (s < n) at[s].push(p); }));
  const split = stems === 'split';
  // Each voice: which pieces it writes and its rest (the feet voice's rests are invisible: x).
  const voices = split ? [{ has: p => !FEET.includes(p), rest: 'z' }, { has: p => FEET.includes(p), rest: 'x' }] : [{ has: () => true, rest: 'z' }];
  const noteOf = (all, s, v) => {
    const ps = all.filter(v.has);
    if (!ps.length) return v.rest;
    const notes = ps.map(p => { const st = piece(p).staff; return (st.x ? '!style=x!' : '') + st.pitch; });
    return (ps.some(p => g.accents?.[p]?.includes(s)) ? '!>!' : '') + (notes.length > 1 ? `[${notes.join('')}]` : notes[0]);
  };
  const bodies = voices.map(() => ''); let el = 0;
  const put = (s, steps, prefix = '') => { voices.forEach((v, i) => { bodies[i] += prefix + (at[s].length ? noteOf(at[s], s, v) : v.rest) + steps; }); };
  const rest = (s, steps) => { voices.forEach((v, i) => { bodies[i] += v.rest + steps; }); };
  for (let b = 0; b < n / g.sub; b++) {
    const s0 = b * g.sub;
    if (g.meter === '6/8') {
      for (let s = s0; s < s0 + 3; s++) { put(s, '2'); index[s] = el++; }
    } else if (g.sub === 3) {
      for (let s = s0; s < s0 + 3; s++) { put(s, len(1, 3), s === s0 ? '(3' : ''); index[s] = el++; }
    } else {
      const on = []; for (let s = s0; s < s0 + g.sub; s++) if (at[s].length) on.push(s);
      if (!on.length) { rest(s0, len(g.sub, g.sub)); index[s0] = el++; }
      else {
        if (on[0] > s0) { rest(s0, len(on[0] - s0, g.sub)); index[s0] = el++; }
        on.forEach((s, k) => { const d = (on[k + 1] ?? s0 + g.sub) - s; put(s, len(d, g.sub)); index[s] = el++; });
      }
    }
    const end = ((b + 1) * g.sub) % barSteps === 0, line = end && ((b + 1) * g.sub / barSteps) % perLine === 0;
    bodies.forEach((_, i) => { bodies[i] += ' ' + (end ? '| ' : '') + (line ? '\n' : ''); });
    if (end) el = 0; // abcjs numbers notes per measure (abcjs-mm{bar} abcjs-n{k})
  }
  const close = body => body.trim().replace(/\|$/, '|]').replace(/\| ?\n?$/, '|]');
  const meter = g.meter || `${g.beats}/4`;
  const head = `X:1\n${title ? `T:${title}\n` : ''}M:${meter}\nL:1/16\n`;
  if (!split) return { abc: `${head}K:C clef=perc stafflines=5\n${close(bodies[0])}\n`, index };
  // Two voices on one staff, written line by line so their bars stay together.
  const [up, down] = bodies.map(b => close(b).split('\n'));
  const lines = up.map((l, i) => `[V:1] ${l.trim()}\n[V:2] ${(down[i] || '').trim()}`).join('\n');
  return { abc: `${head}%%score (1 2)\nK:C clef=perc stafflines=5\nV:1 clef=perc stem=up\nV:2 clef=perc stem=down\n${lines}\n`, index };
}
export const grooveAbc = (g, opts) => grooveAbcMap(g, opts).abc;
// The legend under the staff.
export const LEGEND = KIT.filter(p => !['ohat', 'rim'].includes(p.id)).map(p => ({ id: p.id, name: p.name, where: { F: 'bottom space', A: 'second space', c: 'third space', d: 'fourth line', e: 'fourth space', f: 'top line', g: 'space above, x', a: 'ledger line above, x', D: 'below the staff, x' }[p.staff.pitch] || '' }));
