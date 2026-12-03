// Drum preferences kept in settings: the drum staff's stem style and the player's own e-kit map.
//   stemStyle(): 'up' (default: every stem up) | 'split' (hands and cymbals up, kick and hi-hat foot down)
//   kitMap(): { [midiNote]: pieceId } from "Map my kit" (#fretboard?map=1), or null for General MIDI
import { getSettings, setSetting } from '../storage.js';
import { fromNote } from './kit.js';
import { esc } from '../ui.js';

export const stemStyle = () => (getSettings().drumStems === 'split' ? 'split' : 'up');
export function setStemStyle(s) {
  setSetting('drumStems', s === 'split' ? 'split' : 'up');
  changed.forEach(fn => fn());
}
const changed = new Set();
// Redraw a staff when the style changes anywhere (Kit tab, Settings). Returns unsubscribe.
export const onStemsChange = fn => { changed.add(fn); return () => changed.delete(fn); };

export const kitMap = () => getSettings().kitMap || null;
export const setKitMap = map => setSetting('kitMap', map && Object.keys(map).length ? map : null);
export const pieceOfNote = note => fromNote(note, kitMap());

const STYLES = [['up', 'All stems up'], ['split', 'Hands up, feet down']];
// The two-button switch, used next to the staff and in Settings.
export const stemsHTML = (id = 'stems') => `<div class="field"><span class="lbl">Drum notation stems</span>
  <div class="seg" id="${id}" role="group" aria-label="Drum notation stems">${STYLES.map(([v, name]) => `<button data-stems="${v}" aria-pressed="${stemStyle() === v}">${esc(name)}</button>`).join('')}</div></div>`;
export function wireStems(root, id = 'stems') {
  const box = root.querySelector('#' + id);
  if (!box) return () => {};
  const paint = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.stems === stemStyle()));
  box.onclick = e => { const b = e.target.closest('[data-stems]'); if (b) setStemStyle(b.dataset.stems); };
  return onStemsChange(paint);
}
