// "Map my kit" (#fretboard?map=1): e-drum kits don't all send the same MIDI notes (research-drums.md F2:
// "Let users remap, since kits differ"). Each drum lights up in turn; hit it on the kit and the app keeps
// the note it sends. A pad with two zones (head and rim) can be hit on both: every note heard is kept.
// A drum that's skipped keeps its General MIDI notes. Saved under settings.kitMap (js/drums/prefs.js).
import { KIT, LIMBS, assignNote, notesOf } from './kit.js';
import { kitMap, setKitMap } from './prefs.js';
import { hit } from '../drumkit.js';
import { listenMidi, midiSupported } from '../midi.js';
import { getSettings, setSetting } from '../storage.js';
import { esc } from '../ui.js';

const QUIET_MS = 1500; // after a hit, move on once the kit has been quiet this long

export function mountMapKit(el) {
  let draft = { ...(kitMap() || {}) }, at = -1, stop = null, timer = null, heard = [];
  el.innerHTML = `
    <div class="tool-head"><a class="back" href="#fretboard">← Kit</a><h2>Map my kit</h2></div>
    <div class="mapkit">
      <p class="small">E-drum kits don't all send the same notes. Tap <b>Start</b>, then hit each drum on your kit when it's
        highlighted: the app remembers which note it sends. Hit both zones of a pad (head and rim) if you like; every note
        counts. Skip any drum you don't have: it keeps the standard (General MIDI) notes.</p>
      ${midiSupported() ? '' : `<p class="msg bad">This browser can't read MIDI (Safari on Mac and every iPhone browser can't).
        Use Chrome or Edge on a computer, or Chrome on Android, with the kit plugged in by USB.</p>`}
      <div class="km-now" id="km-now" aria-live="polite" hidden></div>
      <div class="row" id="km-steps" hidden>
        <button id="km-back">← Back</button><button class="primary" id="km-next">Skip →</button>
      </div>
      <div class="row" id="km-start-row">
        <button class="primary big" id="km-start"${midiSupported() ? '' : ' disabled'}>Start</button>
      </div>
      <p class="muted small" id="km-devices" aria-live="polite"></p>
      <ol class="km-list" id="km-list"></ol>
      <div class="row">
        <button class="primary" id="km-save">Save my map</button>
        <button id="km-standard">Use the standard map</button>
      </div>
      <p class="muted small" id="km-msg" aria-live="polite"></p>
    </div>`;
  const $ = s => el.querySelector(s);

  function paintList() {
    $('#km-list').innerHTML = KIT.map((p, i) => {
      const mine = notesOf(draft, p.id);
      return `<li class="${i === at ? 'on' : ''}"><b>${esc(p.name)}</b> <span class="limb limb-${p.limb}" title="${esc(LIMBS[p.limb])}">${p.limb}</span>
        <span class="muted small">${mine.length ? `your kit: note ${mine.join(', ')}` : `standard: note ${p.gm.join(', ')}`}</span></li>`;
    }).join('');
  }
  function paintNow() {
    const p = KIT[at];
    $('#km-now').hidden = !p;
    if (!p) return;
    $('#km-now').innerHTML = `<span class="muted small">Drum ${at + 1} of ${KIT.length}</span><b>Hit the ${esc(p.name.toLowerCase())}</b>
      <span>${heard.length ? `Heard note ${heard.join(', ')} ✓` : 'Waiting for a hit…'}</span>`;
    $('#km-next').textContent = heard.length ? 'Next →' : 'Skip →';
  }
  function go(i) {
    clearTimeout(timer);
    at = i; heard = [];
    if (at >= KIT.length) { finish(); return; }
    paintNow(); paintList();
    $('#km-back').disabled = at === 0;
  }
  function finish() {
    stop?.(); stop = null; at = -1;
    $('#km-steps').hidden = true; $('#km-now').hidden = true; $('#km-start-row').hidden = false;
    $('#km-start').textContent = 'Start again';
    $('#km-msg').textContent = 'All drums done. Check the list, then Save my map.';
    paintList();
  }
  function onNote(note) {
    if (at < 0) return;
    const p = KIT[at];
    // This drum's notes are replaced by what's heard now (once per visit), so a wrong first try can be redone.
    if (!heard.length) notesOf(draft, p.id).forEach(n => { delete draft[n]; });
    draft = assignNote(draft, note, p.id);
    if (!heard.includes(note)) heard.push(note);
    hit(p.id);
    paintNow(); paintList();
    clearTimeout(timer);
    timer = setTimeout(() => go(at + 1), QUIET_MS);
  }

  $('#km-start').onclick = () => {
    $('#km-msg').textContent = '';
    $('#km-start-row').hidden = true; $('#km-steps').hidden = false;
    stop?.();
    stop = listenMidi({
      onNote: n => onNote(n),
      onDevices: names => { $('#km-devices').textContent = names.length ? `Connected: ${names.join(', ')}` : 'No MIDI device found yet. Plug your kit in.'; },
      onError: m => { $('#km-devices').textContent = m; finish(); }
    });
    go(0);
  };
  $('#km-next').onclick = () => go(at + 1);
  $('#km-back').onclick = () => go(Math.max(0, at - 1));
  $('#km-save').onclick = () => {
    setKitMap(draft);
    // Mapping a kit means using it: switch on MIDI input if it was off.
    const turnedOn = !getSettings().midi && midiSupported();
    if (turnedOn) setSetting('midi', true);
    $('#km-msg').textContent = Object.keys(draft).length
      ? `Saved. Your kit's notes are used everywhere drums listen for MIDI${turnedOn ? ' (MIDI input is now on)' : ''}.`
      : 'Saved: the standard General MIDI notes are used.';
  };
  $('#km-standard').onclick = () => { draft = {}; setKitMap(null); paintList(); $('#km-msg').textContent = 'Back to the standard General MIDI notes.'; };
  paintList();
  return () => { clearTimeout(timer); stop?.(); };
}
