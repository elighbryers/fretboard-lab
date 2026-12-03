// Tuner: the note you play, a needle for flat/sharp in cents, green within ±5 cents.
// Guitar and bass get presets (tap a string to hear it); piano is note + cents only;
// drums don't show it (js/tabs/practice.js asks available()). The microphone is asked for
// only after "Start tuner" is tapped here, and the sound never leaves the device (js/mic.js).
import { pluck } from '../audio.js';
import { listenNotes, micSupported } from '../mic.js';
import { noteOf, centsOff, foldOctave, nearestString, median, inTune } from '../pitch.js';
import { TUNER_PRESETS } from '../instruments.js';
import { getInstrument, getSettings, setSetting, getTuningId } from '../storage.js';
import { preferredName } from '../theory.js';
import { esc } from '../ui.js';

const CHROMATIC = 'chromatic';
const SPAN = 50;        // the needle's full swing, in cents each way
const QUIET = 0.004;    // below this level (rms) nothing is being played
// The bass neck's tuning picks the matching preset the first time.
const FROM_NECK = { five: 'five', dropD: 'dropD' };

function savedPreset(inst) {
  const list = TUNER_PRESETS[inst];
  if (!list) return CHROMATIC;
  const id = (getSettings().tuner || {})[inst] ?? FROM_NECK[getTuningId()] ?? 'standard';
  return id === CHROMATIC || list[id] ? id : 'standard';
}

// The needle: an arc from -50 to +50 cents with a green band for ±5.
const arcPoint = (cents, r) => {
  const a = (cents / SPAN) * 60 * Math.PI / 180;
  return [100 + r * Math.sin(a), 110 - r * Math.cos(a)];
};
const ticks = () => [-50, -25, -10, 0, 10, 25, 50].map(c => {
  const [x1, y1] = arcPoint(c, 88), [x2, y2] = arcPoint(c, c % 25 ? 80 : 74), [tx, ty] = arcPoint(c, 64);
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>` +
    (c % 25 ? '' : `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}">${c > 0 ? '+' + c : c}</text>`);
}).join('');
const band = () => {
  const [x1, y1] = arcPoint(-5, 92), [x2, y2] = arcPoint(5, 92);
  return `<path class="tn-band" d="M${x1.toFixed(1)} ${y1.toFixed(1)} A92 92 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
};

export default {
  id: 'tuner',
  title: 'Tuner',
  blurb: 'Tune by ear or with the microphone',
  icon: '<svg viewBox="0 0 24 24"><path d="M4 16a8 8 0 0 1 16 0M12 16l4-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16" r="1.6" fill="currentColor"/></svg>',
  available: () => getInstrument() !== 'drums',

  mount(el) {
    const inst = getInstrument(), presets = TUNER_PRESETS[inst];
    let presetId = savedPreset(inst), locked = null, stop = null, recent = [], quietFrames = 0;
    const strings = () => (presetId === CHROMATIC || !presets ? [] : presets[presetId].strings);

    el.innerHTML = `
      <div class="tuner">
        ${presets ? `<label class="tn-preset">Tuning <select id="tn-preset">
          ${Object.entries(presets).map(([id, p]) => `<option value="${id}">${esc(p.name)}</option>`).join('')}
          <option value="${CHROMATIC}">Chromatic (any note)</option></select></label>` : ''}
        <div class="tn-strings seg strings" id="tn-strings" role="group" aria-label="Strings: tap to hear the note"></div>
        <p class="muted small tn-tip" id="tn-tip"></p>
        <div class="tn-meter" id="tn-meter">
          <svg viewBox="0 0 200 120" aria-hidden="true">
            ${band()}<g class="tn-ticks">${ticks()}</g>
            <line class="tn-needle" id="tn-needle" x1="100" y1="110" x2="100" y2="24"/>
            <circle class="tn-hub" cx="100" cy="110" r="5"/>
          </svg>
          <div class="tn-read" aria-live="polite">
            <b id="tn-note">–</b>
            <span id="tn-cents"></span>
          </div>
          <p class="tn-say" id="tn-say"></p>
        </div>
        <div class="tn-mic" id="tn-mic">
          <p class="small">The tuner listens through your <b>microphone</b>. When you tap Start, your browser asks for
            permission. The sound is analysed on this device and is never recorded or sent anywhere. It stops
            listening when you leave this screen.</p>
          ${micSupported() ? '<button class="primary big" id="tn-go">🎤 Start tuner</button>' : '<p class="msg bad">This browser has no microphone access, so only the reference notes work here.</p>'}
          <p class="muted small" id="tn-msg" aria-live="polite"></p>
        </div>
      </div>`;
    const $ = s => el.querySelector(s);

    function paintStrings() {
      const list = strings();
      $('#tn-strings').hidden = !list.length;
      $('#tn-strings').innerHTML = list.map((s, i) =>
        `<button data-i="${i}" aria-pressed="${locked === i}" aria-label="${esc(s.note)} string: play its note">${esc(s.note)}</button>`).join('');
      $('#tn-tip').textContent = list.length
        ? 'Tap a string to hear its note and tune to that string only; tap it again to go back to automatic.'
        : inst === 'piano' ? 'Play one note at a time: the tuner shows the nearest note and how far off it is.'
          : 'Shows the nearest note to whatever you play.';
    }
    if (presets) {
      $('#tn-preset').value = presetId;
      $('#tn-preset').onchange = e => {
        presetId = e.target.value; locked = null; recent = [];
        setSetting('tuner', { ...(getSettings().tuner || {}), [inst]: presetId });
        paintStrings();
      };
    }
    $('#tn-strings').onclick = e => {
      const b = e.target.closest('button[data-i]');
      if (!b) return;
      const i = +b.dataset.i;
      pluck(strings()[i].midi);
      locked = locked === i ? null : i;
      recent = [];
      paintStrings();
    };
    paintStrings();

    function show(freq) {
      const list = strings();
      let name, cents, target = null;
      if (list.length) {
        const hit = locked != null ? { index: locked, midi: list[locked].midi, cents: foldOctave(centsOff(freq, list[locked].midi)) } : nearestString(freq, list.map(s => s.midi));
        target = hit.index; cents = hit.cents;
        name = list[hit.index].note + (Math.floor(hit.midi / 12) - 1);
      } else {
        const n = noteOf(freq);
        cents = centsOff(freq, n.midi);
        name = preferredName(n.pc) + (Math.floor(n.midi / 12) - 1);
      }
      recent.push(cents);
      if (recent.length > 5) recent.shift();
      const c = median(recent), shown = Math.max(-SPAN, Math.min(SPAN, c)), ok = inTune(c);
      $('#tn-needle').style.transform = `rotate(${(shown / SPAN) * 60}deg)`;
      $('#tn-note').textContent = name;
      $('#tn-cents').textContent = `${c > 0 ? '+' : c < 0 ? '−' : ''}${Math.abs(Math.round(c))} cents`;
      $('#tn-say').textContent = ok ? 'In tune' : c < 0 ? (c < -SPAN ? 'Far too low: tune up' : 'Flat: tune up') : (c > SPAN ? 'Far too high: tune down' : 'Sharp: tune down');
      $('#tn-meter').classList.toggle('in-tune', ok);
      $('#tn-meter').classList.remove('idle');
      el.querySelectorAll('#tn-strings button').forEach((b, i) => b.classList.toggle('heard', i === target));
    }
    function idle() {
      $('#tn-meter').classList.add('idle');
      $('#tn-meter').classList.remove('in-tune');
      $('#tn-say').textContent = 'Play a single string and let it ring.';
      recent = [];
    }
    idle();
    $('#tn-say').textContent = '';

    $('#tn-go')?.addEventListener('click', () => {
      if (stop) { stop(); stop = null; $('#tn-go').textContent = '🎤 Start tuner'; $('#tn-msg').textContent = ''; idle(); return; }
      $('#tn-msg').textContent = 'Waiting for the microphone…';
      $('#tn-go').textContent = '■ Stop tuner';
      let heardAny = false;
      stop = listenNotes(() => {}, {
        onLevel: (rms, freq, clarity) => {
          if (!heardAny) { heardAny = true; $('#tn-msg').textContent = 'Listening. Nothing is recorded.'; }
          if (rms > QUIET && freq && clarity > 0.75) { quietFrames = 0; show(freq); }
          else if (++quietFrames === 12) idle(); // about 0.7 s of quiet: let go of the last note
        },
        onError: msg => {
          stop = null;
          $('#tn-go').textContent = '🎤 Start tuner';
          $('#tn-msg').textContent = msg.replace(', or just tap "I played it"', '').replace(' Tap "I played it" instead.', '') +
            (presets ? ' You can still tap a string to tune by ear.' : '');
        }
      });
    });

    // Don't keep the microphone open in a background tab.
    const onHide = () => { if (document.hidden && stop) $('#tn-go').click(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { stop?.(); stop = null; document.removeEventListener('visibilitychange', onHide); };
  }
};
