// Practice tab: a card per tool (Metronome, Tuner, Timer, Drills, Rhythm, Play-along, Log). Each
// tool lives in js/practice/ and opens at #practice?tool=<id>; a tool with available() can hide itself
// (the tuner on drums).
import metronomeTool from '../practice/metronome.js';
import tunerTool from '../practice/tuner.js';
import timerTool from '../practice/timer.js';
import drillsTool from '../practice/drills.js';
import rhythmTool from '../practice/rhythm.js';
import playalongTool from '../practice/playalong.js';
import logTool from '../practice/log.js';
import { minutesOn, getStreak } from '../storage.js';
import { planLine, wirePlanLine } from '../plan.js';
import { go } from '../router.js';
import { registeredList } from '../registry.js';

// Tool: { id, title, blurb, icon, available?(), mount(el, params) -> cleanup }
const BASE = [metronomeTool, tunerTool, timerTool, drillsTool, rhythmTool, playalongTool, logTool];
// An instrument can replace a tool (bass play-along) or add one; looked up on each visit.
const tools = () => { const extra = registeredList('tools'); return [...BASE.map(t => extra.find(x => x.id === t.id) || t), ...extra.filter(x => !BASE.some(t => t.id === x.id))].filter(t => !t.available || t.available()); };
let el, cleanup = null;

function home() {
  const streak = getStreak();
  el.innerHTML = `
    <p class="today">This week: <b>${streak.weekDays} of 7 days</b> · Today: <b>${minutesOn()} min</b></p>
    ${planLine()}
    <div class="cards">${tools().map(t => `
      <a class="card-link" href="#practice?tool=${t.id}">
        <span class="card-ico" aria-hidden="true">${t.icon}</span>
        <span><b>${t.title}</b><small>${t.blurb}</small></span>
      </a>`).join('')}</div>`;
  wirePlanLine(el, () => go('learn'));
}

export default {
  id: 'practice',
  title: 'Practice',
  icon: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',

  mount(section) { el = section; },

  show(params) {
    cleanup?.();
    cleanup = null;
    const tool = tools().find(t => t.id === params.get('tool'));
    if (!tool) { home(); return; }
    el.innerHTML = `<div class="tool-head"><a class="back" href="#practice">← Practice</a><h2>${tool.title}</h2></div><div class="tool-body"></div>`;
    cleanup = tool.mount(el.querySelector('.tool-body'), params) || null;
  },

  hide() { cleanup?.(); cleanup = null; }
};
