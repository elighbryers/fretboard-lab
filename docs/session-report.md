# Session report: tuner, guitar sounds, electric piano and organ, drum extras, privacy

Started 2026-12-03. Worked through the six parts in order without stopping to ask. Every part ends with the
lesson validator, the unit tests and the smoke test (every tab on all four instruments, phone upright and sideways,
no console errors) and a local commit. Nothing has been pushed.

How the checks were run: Playwright isn't a project dependency, so I installed `playwright@1.49.1` (it matches the
Chromium already in `~/Library/Caches/ms-playwright`) in this session's scratch folder and ran
`NODE_PATH=<that>/node_modules sh tools/test-all.sh`. Before any change: 16,190 validator checks, 36 unit tests,
152 smoke screens, all passing.

## Summary

| Part | Result | Commit |
|---|---|---|
| 1. Tuner | Done: Practice → Tuner, cents needle, green within ±5 cents, 5 guitar + 3 bass presets, piano note + cents, hidden on drums, mic only after Start | `5fcd798` |
| 2. Guitar sounds | Done with **samples**: Acoustic (archtop), Electric clean, Nylon, all CC0, 0.7–0.9 MB each. No CC0 steel-string acoustic exists in the catalogue (see below) | `0788093` |
| 3. Electric piano and organ | Done: Electric piano (FM) from CC0 samples; Organ and Organ with vibrato synthesized | `68ff412` |
| 4. Drum extras | Done: "Hands up, feet down" stems (default stays all up); Map my kit for e-drum MIDI notes | `80edb8c` |
| 5. Privacy page | Done: Progress → Settings → Privacy | `bc54339` |
| 6. Final checks | Done: all checks green, offline works on all four instruments, old saved progress survives | (this commit) |

Nothing was skipped. Nothing has been pushed.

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

---

## Part 2: Guitar sounds — done (three recorded sets)

**What was added**: Settings → Sound (and Fretboard → More → Sound) on guitar now offers **Synth** (still the
default), **Acoustic (archtop)**, **Electric clean** and **Nylon (classical)**. Each set is credited on Progress →
About (the list is built from the same catalogue) and has its own `LICENSE.txt` in `sounds/guitar/<id>/`.

| Set | Source | Licence (file I opened) | Web set |
|---|---|---|---|
| Acoustic (archtop) | Karoryfer Samples, *Shinyguitar* (GitHub release v1.002, 368 MB zip) | `LICENSE`: CC0 1.0 Universal; readme: "royalty-free for all commercial and non-commercial use" | 15 notes × 2 layers, 886 KB |
| Electric clean | FreePats, *FSBS Electric Guitar Clean #1*, small bridge-pickup bank (3 MB) | `LICENSE.txt`: CC0 1.0 Universal; README says CC0 | 11 notes × 2 layers, 669 KB |
| Nylon (classical) | FreePats, *Spanish Classical Guitar* (4.5 MB) | `cc0.txt`: CC0 1.0 Universal; readme says CC0 | 15 notes × 2 layers, 754 KB |

Raw downloads are in `~/sound-samples/` (`shinyguitar/`, `fsbs-clean-guitar/`, `spanish-classical-guitar/`, archives in
`_downloads/`), not in the repo. Free disk space was checked before each download: 65 GB throughout.

**Looked at and skipped**
- *Steel-string acoustic*: the catalogue has no CC0 one. FreePats' *FSS Steel-String* is GPL-3.0 → skipped. So
  "acoustic" is Shinyguitar's archtop heard through its **microphone** (its pickup/mic blend set fully to mic). It's a
  real acoustic guitar body sound, but warmer and less bright than a flat-top dreadnought.
- *Ovation Guitar*, *Damien's Funky Guitar* (sfzinstruments GitHub): no licence file at all → unclear → skipped.
- *Emilyguitar*, *Black and Green Guitars* (Karoryfer, CC0): fine licences, but both are electrics, and the FreePats
  clean electric was already a better fit at 3 MB instead of 100–500 MB. Not downloaded.
- *Metal GTX*, *Standard Guitar*, *The Slapper* (custom licences), all Commercial sets → skipped.

**Choices I made**
- Same trimming as the other instruments (`tools/sounds/build.py`): one sample every 3 semitones from E2 to about C6,
  2 velocity layers (like bass), mono 96 kbps MP3, 0.7–0.9 MB per set.
- The synth stays the default, so nobody downloads anything until they pick a set.
- Each set gets its own playback level (`js/app.js`) so all four sound about equally loud (I measured the first
  0.4 s of each: archtop was much quieter than electric and nylon).
- Build tool: added `defines`, `cc` and `shift` options per set (Shinyguitar's `$sample_dir`, its mic blend, and its
  octave, which automatic measuring got wrong). A region with no `pitch_keycenter` now counts as 60 (the SFZ
  default; Shinyguitar's C4 group relied on it and was being labelled a semitone high). Only the three guitar sets
  were rebuilt; every bass, piano and drum set is untouched. I checked every guitar MP3's real pitch against
  `set.json`.
- **Test server fix:** twice in this part the smoke test failed with `ERR_SOCKET_NOT_CONNECTED` on bass or piano
  (a dropped connection, not an app error, and not reproducible on its own). `python3 -m http.server` only queues 5
  connections, and a sound set fetches 20–30 files at once. `tools/serve.py` now queues 64 and takes a bind
  address, and `tools/smoke.mjs` uses it. After that: two full runs, all clean.

---

## Part 3: Electric piano and organ (piano Sound picker) — done

**What was added**: the piano Sound picker (Settings, and Keyboard → More) now also lists **Electric piano (FM)**,
**Organ** and **Organ with vibrato**.

- **Electric piano (FM)**: recorded samples, so no synthesized fallback was needed. Source: FreePats *FM Synthesized
  Piano #1*, recordings of the free Hexter emulation of the Yamaha DX7 "E. Piano 1" patch (the 1980s electric piano
  sound). `LICENSE.txt` in the download is CC0 1.0 Universal, and its README says the same. Web set: 12 samples
  (the library has one every 6 semitones), 1 layer, 438 KB, in `sounds/piano/fm-epiano/` with its `LICENSE.txt`.
  Credited on Progress → About automatically.
- **Organ**: made in the browser, nothing to download (`js/piano/sound.js`). Drawbar-style additive tone: the nine
  drawbar footages added up into one waveform per note (registration 88 8400 000: 16', 5⅓', 8' full and a little 4').
  It holds steady while the note lasts and has a short release, like a real organ, without a piano's fade.
  **Organ with vibrato** adds a slow, gentle vibrato (about 6 Hz, ±7 cents) that eases in over a quarter second.

**Choices I made**
- *Note length:* an organ has to know how long to hold, which the sound engine never knew. `pluckAt` now takes an
  optional length in seconds, and the piano play-along passes each note's real length. Elsewhere (tapping a key,
  drills, review) the organ holds for 0.9 s. Every other sound ignores the length, so nothing else changes.
- *Levels*, measured live in the browser (RMS of the first 0.45 s of middle C): piano synth 0.10, Splendid 0.15,
  electric piano 0.21 → trimmed to about 0.15, organ about 0.09 (it's a held tone, so it sounds fuller than the
  number suggests; a 4-note chord still stays under full scale).
- *Not used:* jRhodes3c/3d (CC BY-NC / NC-SA), Greg Sullivan E-Pianos (CC BY 3.0: not CC0 or public domain), Electric V
  and PiAnnette (commercial). FreePats also has CC0 drawbar organ *samples*, but you asked for the organ to be
  synthesized, so I didn't download them.

**Tests added**: the picker lists the three new choices on piano only; drawbar footages land on the right harmonics
at the right levels. Smoke test clean on every instrument, both orientations.

---

## Part 4: Drum extras — done

**Drum notation stems**
- New choice **"All stems up"** (the default, unchanged) or **"Hands up, feet down"**: hands and cymbals stem up, kick
  and hi-hat foot stem down, as two voices on one staff (how most method books print it). It's a switch under the
  staff on Kit → Grid and notation, and also under Progress → Settings → Drums. It applies everywhere drum notation
  appears: the Kit grid, the drum play-along and the reading drill. It's saved as `settings.drumStems`.
- With "All stems up" the notation is byte-for-byte what it was before (I compared both versions on four grooves:
  rock, triplets, 6/8 and a four-bar groove with hi-hat foot).
- **Choice:** both voices break each beat at the same points, so the moving playhead still finds the right note and
  now lights the hands and feet notes together. The price is that the hands voice sometimes shows an extra short
  rest where only the kick plays (e.g. a 16th rest plus a dotted-8th rest instead of one 8th rest). The feet voice's
  rests are hidden, as is usual in drum notation.

**Map my kit** (`#fretboard?map=1`)
- Reached from a link on the Kit tab ("Map my e-drum kit") and from Settings → Drums. The link only appears where
  the browser has MIDI (not Safari or iPhone). Opening the address there explains why and keeps Start disabled.
- Tap Start; each of the 11 drums lights up in turn ("Hit the snare"). Hit it on the kit and it shows "Heard note
  38 ✓". Every note heard counts, so a pad with head and rim zones gets both. After 1.5 s of quiet it moves to the
  next drum on its own. Back and Skip/Next are there too, and the list below shows each drum's notes ("your kit:
  note 38, 40" or "standard: note 38, 40").
- **Save my map** stores it (`settings.kitMap`, note → drum). **Use the standard map** goes back to General MIDI.
- Every place drums listen to MIDI (Kit pads, lessons, drills, play-along: they all go through one function) now
  uses your map first, and General MIDI for any note you didn't map. So a kit that's only partly mapped still works.
- **Choice:** saving a map also switches on "Use a MIDI keyboard or e-drum kit" if it was off (mapping a kit means
  you want to use it). The save message says so.

**Tests**: unit tests for both stem styles (same note numbers, hands and feet in the right voices, triplets) and the
kit map (your notes first, General MIDI fallback, moving a note). In the browser, a fake e-kit was injected in place
of Web MIDI: it mapped crash → 77 and ride → 80 + 81 (two zones), saved, and back on the Kit tab notes 80, 77 and 36
played ride, crash and kick. The playhead lit notes in both stem styles. The map screen is in the smoke test.

---

## Part 5: Privacy page — done

- A short, plain-language **Privacy** page at `#progress?page=privacy` (`js/privacy.js`). It's linked from Progress →
  Settings ("Privacy: what's stored…"), from About, and from the Your data card.
- It covers:
  - **What's stored:** progress, review schedule, log, streak, badges, tempos and settings, in this browser on this
    device only. It also explains the offline copy of the app's files and sounds.
  - **What's sent:** nothing about you. No accounts, analytics, ads or tracking cookies. It says honestly that the
    web server sees ordinary request details, like any site.
  - **Microphone and MIDI:** used only when you ask, analysed on the device, never recorded or sent, and the mic
    stops when you leave the screen.
  - **Export or delete:** an **Export my progress** button right on the page; a link to Your data → Reset all
    progress; clearing site data; and a note that Safari on iPhone/iPad can delete a site's data after about a week
    away unless the app is on the Home Screen.
  - **If accounts are added:** this page will be updated *before* they arrive, and using the app without an account
    stays possible.
  - Dated "Last updated 3 December 2026".
- **Checked before writing it:** apart from the bundled libraries, nothing in the app's code or pages points to
  another website, and the only data saved is localStorage (plus sessionStorage for two one-off screen flags). So
  "nothing is sent anywhere" is true today.
- **Left out on purpose:** a contact email (I don't know which one you'd want; easy to add in `js/privacy.js`), and any
  legal wording. The research file suggests a lawyer-reviewed policy before charging money or adding accounts.
- Tested: Export from the page downloads `fretboard-lab-progress-<date>.json`, and the Your data link opens Progress
  at that card. Both `?page=privacy` and `?page=data` are in the smoke test for all four instruments.

---

## Part 6: Final checks — done

| Check | How | Result |
|---|---|---|
| Lesson validator | `node tools/validate-lessons.mjs` | 16,190 passed, 0 failed |
| Unit tests | `node --test tests/*.test.mjs` | 47 passed (36 at the start + 11 new) |
| Every tab, every instrument, phone upright (390 × 844) | `tools/smoke.mjs` | 89 screens, 0 console errors, no sideways scrolling |
| Same, phone sideways (844 × 390) | `tools/smoke.mjs --landscape` | 89 screens, 0 problems |
| Offline | See below | All four instruments start and show every screen offline, 0 errors |
| No saved progress lost | See below | Nothing lost; only the new settings were added |

The smoke test now also covers the tuner, the Privacy page, Your data and Map my kit (89 screens per orientation,
up from 76).

**Offline test.** The service worker deliberately switches itself off on local addresses, so I served the app over
HTTPS on a made-up hostname (`fretboard.test`, self-signed certificate, scratch folder only). For each instrument:
visit every screen online, play the chosen sound (guitar Nylon, bass Growlybass, piano Electric piano, drums Big
Rusty), go offline, reload, and walk every screen again. All four started offline, no screen was empty, there were
no console errors, and each chosen sound set loaded offline.

**Saved-progress test.** I checked out the session's starting commit (`805c67c`) in a temporary worktree and used
*that* version to build a profile: a lesson completed on each instrument, review answers, clean tempos, log entries,
the bass on 5-string tuning, chosen sounds, metronome settings, favourites and a saved setup. Then I opened the same
saved data with the new version and used every new feature (tuner preset, guitar Nylon, piano Organ with vibrato,
drum stems, the kit map screen, the Privacy page). Comparing the saved data before and after: still version 5, all
four instruments' lessons, items, tempos, log and setups identical. The only differences were the new settings
(`tuner`, `soundSets.guitar`, `drumStems`, `kitMap`), the piano sound I changed, the Kit tab remembering its view,
and a "first lesson" badge the app awarded on load. `js/storage.js` wasn't changed this session, so no migration was
needed.

**Fixed during the final pass:** on a phone held sideways, the tuner's Start button and note readout were below the
fold. The needle now sits beside the controls on short landscape screens.

---

## Things worth knowing

- **Run the checks yourself:** Playwright isn't in the repo. I installed it in this session's scratch folder; to run
  `tools/test-all.sh` later, install `playwright@1.49.1` anywhere and set `NODE_PATH` to its `node_modules`.
- **Local server:** `tools/serve.py` now queues 64 connections instead of 5 (it was dropping connections while a sound
  set loaded). The server already running on port 8000 is still the old one: I wasn't permitted to stop it. It
  serves the latest files, but restart it (Ctrl-C, then `python3 tools/serve.py 8000`) to get the larger queue.
- **Raw sample libraries** for this session are in `~/sound-samples/` (Shinyguitar 368 MB zip plus its extracted copy,
  about 1.1 GB together; the FreePats ones are small). Archives are in `~/sound-samples/_downloads/`; you can delete
  that folder to save space. It's only needed to rebuild the sets.
- **Not done, could be next:** a real steel-string acoustic set if a CC0 one turns up; a contact line on the Privacy
  page; organ drawbar presets (only one registration today).

---

## Hand-test checklist

Use a real phone and a real instrument where it says so. Start the local server (`python3 tools/serve.py 8000`)
or use the links I sent.

**Tuner: guitar** (instrument switcher → Guitar, then Practice → Tuner)
- [ ] Opening the tuner does *not* ask for the microphone; the explanation is shown.
- [ ] Tap **Start tuner**: the browser asks once; allow it. "Listening. Nothing is recorded." appears.
- [ ] Play each open string: the right letter and octave show, the needle moves, and it turns green and says
      "In tune" within ±5 cents.
- [ ] Detune a string a little: it says "Flat: tune up" / "Sharp: tune down" the right way round.
- [ ] Change the preset to Drop D, Half-step down, Open G and DADGAD: the string buttons change.
- [ ] Tap a string button: you hear its note, and that string stays selected until you tap it again.
- [ ] Leave the screen (or switch apps): the browser's microphone indicator turns off.
- [ ] Deny the microphone once (or block it): a clear message, and the string buttons still play notes.

**Tuner: bass** (switch to Bass)
- [ ] The presets are 4-string, 5-string and Drop D. With the bass neck on 5-string tuning, the tuner opens on 5-string.
- [ ] The low E (and low B on a 5-string) read steadily. Open A shouldn't jump to "G, very sharp".
- [ ] Reference notes play with the bass sound.

**Tuner: piano and drums**
- [ ] Piano: no presets, just note + cents.
- [ ] Drums: there's no Tuner card on Practice.

**New sounds: try each on the phone speaker AND on headphones**
- [ ] Guitar (Progress → Settings → Sound, or Fretboard → More → Sound): Acoustic (archtop), Electric clean, Nylon
      (classical). Tap notes and play a chord or two from a lesson. All about as loud as the Synth, no clicks,
      nothing badly out of tune, high notes still clean.
- [ ] Piano (Settings or Keyboard → More): Electric piano (FM): bell-like attack and a soft fade, not louder than the
      grand. Organ: steady while held, no fade. Organ with vibrato: a gentle wobble that comes in after a moment.
      Play a piece in the play-along with the organ: notes hold for their written length.
- [ ] Switch each instrument back to its old sound: nothing else changed.
- [ ] Progress → About lists the new sets with their licences.

**Drum notation**
- [ ] Kit → Grid and notation: switch **All stems up** / **Hands up, feet down**. In the second, the kick and hi-hat
      foot point down and everything else up. Play the loop: the playhead lights notes in both styles.
- [ ] The same choice appears in Progress → Settings → Drums and stays in sync. It's also used by the drum
      play-along and the reading drill.
- [ ] Default for a new user: all stems up.

**Map my kit** (needs Chrome or Edge with an e-drum kit; on Safari or iPhone the link is hidden)
- [ ] Kit tab → "Map my e-drum kit" (or Settings → Drums). Tap Start and hit each drum when it's named; it shows the
      note and moves on after a moment. Hit both zones of the snare: both notes are kept.
- [ ] Skip a drum you don't have; Back works.
- [ ] Save my map, go back to the Kit: each pad lights and plays the right drum. MIDI input got switched on.
- [ ] Use the standard map: back to General MIDI.

**Privacy page**
- [ ] Progress → Settings → "Privacy" opens it; ← Progress goes back. It reads clearly on a phone.
- [ ] "Export my progress" downloads the file. The "Your data" link jumps to the Reset button.
- [ ] Check you're happy with the wording (and add a contact email if you want one).
