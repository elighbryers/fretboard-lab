// Drums: loaded only when Drums is the instrument (js/app.js). Registers the Kit tab, drum
// lessons, drills, play-alongs, review and progress with the shared screens (js/registry.js).
import { register } from '../registry.js';
import drumTab from './tab.js';

register('instrumentTab', drumTab);
register('noNeck', true);
const foot = document.querySelector('footer');
if (foot) foot.textContent = 'Drums';
const sub = document.querySelector('header .title p');
if (sub) sub.textContent = 'See grooves on the grid and the staff. Tap any drum to hear it.';
import './drills.js';
import './routines.js';
// The kit's sound: the synth, or a recorded CC0 kit chosen under Kit or Settings (js/sound-library.js).
import { useSamples } from '../drumkit.js';
import { wireSound, kitVoice } from '../sound-library.js';
wireSound('drums', { apply: set => useSamples(set ? kitVoice(set) : null) });
// Progress → Settings: the drum staff's stem style and the e-kit map.
import { stemsHTML, wireStems } from './prefs.js';
import { midiSupported } from '../midi.js';
register('settings', [{
  html: () => `<fieldset class="drum-settings"><legend>Drums</legend>${stemsHTML('set-stems')}
    <p class="muted small">"All stems up" is the modern way and the default; "Hands up, feet down" points the kick and hi-hat foot stems down, the traditional way.</p>
    ${midiSupported() ? '<p class="small"><a href="#fretboard?map=1">Map my e-drum kit</a>: teach the app which MIDI note each pad sends.</p>' : ''}</fieldset>`,
  wire: root => wireStems(root, 'set-stems')
}]);
import drumPlayalong from './playalong.js';
register('tools', [drumPlayalong]);
import { PadBoard, padIndex } from './board.js';
import { KIT } from './kit.js';
import { scoredRun } from './player.js';
// Lesson positions on drums are pads: { string: 0, fret: index in KIT }.
register('lessonAdapter', {
  toSF: p => ({ s: 0, f: p.fret }),
  board: (host, view, opts = {}) => new PadBoard(host, { ...opts }),
  describe: (s, f) => `the ${KIT[f].name.toLowerCase()}`,
  noteItem: ({ f }) => `pad:${KIT[f].id}`,
  nameAt: (s, f) => KIT[f].name,
  midiOf: () => 0,
  tuning: null
});
// A drum Play step: play the groove with the click, scored with the calibrated windows. Next is
// always available: timing is shown, never required.
register('steps', {
  drumplay(body, d, last, api) {
    body.innerHTML = `<p>${d.text}</p><div class="dp-run"></div>`;
    api.setReady(true);
    return scoredRun(body.querySelector('.dp-run'), { groove: d.groove, bpm: d.bpm || 70, bars: d.bars || 2, samePiece: d.samePiece !== false, only: d.only || null, drill: 'lesson' });
  }
});
import { registerPath } from '../lessons/index.js';
import { DRUM_LEVELS } from './lessons/index.js';
registerPath('drums', DRUM_LEVELS);
import './review.js';
import drumEar from './ear.js';
register('earTab', drumEar);
