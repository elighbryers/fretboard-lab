# Session report: tuner, guitar sounds, electric piano and organ, drum extras, privacy

Started 2026-12-03. Worked through the six parts in order without stopping to ask. Every part ends with the
lesson validator, the unit tests and the smoke test (every tab on all four instruments, phone upright and sideways,
no console errors) and a local commit. Nothing has been pushed.

How the checks were run: Playwright isn't a project dependency, so I installed `playwright@1.49.1` (it matches the
Chromium already in `~/Library/Caches/ms-playwright`) in this session's scratch folder and ran
`NODE_PATH=<that>/node_modules sh tools/test-all.sh`. Before any change: 16,190 validator checks, 36 unit tests,
152 smoke screens, all passing.

---

## Part 1: Tuner (Practice tab) — done

**What it does**
- New Practice card **Tuner** (`#practice?tool=tuner`, `js/practice/tuner.js`). It shows the note name with its
  octave, a needle from −50 to +50 cents, the cents as a number, and "Flat: tune up" / "Sharp: tune down" /
  "In tune". The panel, needle and note turn green within ±5 cents.
- **Presets.** Guitar: Standard, Drop D, Half-step down, Open G, DADGAD. Bass: 4-string, 5-string, Drop D.
  Each also has "Chromatic (any note)". Tapping a string plays its reference note with the instrument's current
  sound and tunes to that string only; tapping it again goes back to automatic.
- **Follows the instrument switcher.** Guitar and bass show their own presets; piano shows note + cents only;
  on drums the card is hidden (and `#practice?tool=tuner` falls back to the Practice home).
- **Microphone.** Nothing is asked when the screen opens. It explains that the tuner uses the microphone, that the
  sound is analysed on the device and never recorded or sent, and that it stops when you leave. The browser's
  permission prompt only appears after tapping **Start tuner**. It stops when you leave the screen or switch to
  another app/tab. If the mic is blocked or missing it says so, and the strings still play reference notes.

**Choices I made**
- Uses the existing mic module (`listenNotes` in `js/mic.js`, YIN pitch detection). I only added the detection's
  clarity to its per-frame callback. Opening the tuner doesn't need or change the "Use microphone" setting:
  tapping Start is the consent.
- The needle uses the middle of the last five readings (one every 60 ms) so it doesn't jitter.
- **Octave errors.** Bass strings often get heard an octave up (a strong 2nd harmonic). When a pitch is more than a
  semitone from every string, the tuner folds octaves away and shows the right string. A string tuned further
  off than a semitone may then show as a different string: tapping that string locks onto it.
- The bass preset starts at the neck's tuning (a 5-string bass opens on the 5-string preset). The chosen preset
  is remembered per instrument in settings (`settings.tuner`), which old saved data simply doesn't have yet:
  no migration, nothing existing changes.
- Pitch detection tops out around 1,500 Hz, so piano notes above about F#6 don't register.

**Tests added:** `tests/tuner.test.mjs` (cents, ±5-cent rule, nearest string, octave folding, every preset's notes,
and YIN reading detuned strings from low B to high e to within 2 cents). Checked in headless Chrome with a fake
microphone playing generated tones: A2 +3 cents showed "A2 +3 cents, In tune" in green; G3 −20 cents showed "Flat:
tune up". The smoke test now opens the tuner on every instrument.
