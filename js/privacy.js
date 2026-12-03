// The Privacy page (#progress?page=privacy, linked from Progress → Settings and About). Plain
// language, and true to what the app does today: no accounts, no analytics, nothing sent anywhere.
// When accounts arrive (docs/research-app-features.md 3.5), this page changes first.
export const PRIVACY_UPDATED = '3 December 2026';

export const privacyHTML = () => `
  <article class="privacy">
    <div class="tool-head"><a class="back" href="#progress">← Progress</a><h2>Privacy</h2></div>
    <p class="lead">Fretboard Lab has no accounts. Your progress stays on this device, and nothing about you is sent anywhere.</p>

    <h3>What's stored, and where</h3>
    <ul>
      <li>Your progress: lessons, review schedule, practice log, streak, badges, tempos and settings. It's saved in
        <b>this browser on this device only</b> (the browser's local storage). Another browser or another device has its own, separate copy.</li>
      <li>So the app can work offline, your browser also keeps a copy of the app's own files and any sounds you've played.
        That's the app, not your data.</li>
    </ul>

    <h3>What's sent anywhere</h3>
    <ul>
      <li><b>Nothing about you.</b> There are no accounts, no analytics, no ads and no tracking cookies. Your progress is
        never uploaded.</li>
      <li>Like any website, the server that delivers the app's files sees the ordinary details of each request (such as
        your IP address and browser type). The app adds nothing to those requests.</li>
    </ul>

    <h3>Microphone and MIDI</h3>
    <ul>
      <li>The microphone is used only when you ask for it: the tuner, or the optional "Use microphone" setting. Your
        browser asks for permission first.</li>
      <li>The sound is analysed <b>on this device</b>, as it happens, to find the note you play. It is never recorded,
        saved or sent anywhere, and the microphone turns off when you leave that screen.</li>
      <li>A MIDI keyboard or e-drum kit is read the same way, on this device only. "Map my kit" saves which note
        each drum sends, alongside your other settings.</li>
    </ul>

    <h3>Export or delete your data</h3>
    <ul>
      <li><b>Export:</b> saves all your progress as one file you can keep or import on another device.
        <button id="pv-export">Export my progress</button></li>
      <li><b>Delete:</b> Progress → <a href="#progress?page=data">Your data</a> → Reset all progress deletes it from this
        device. Clearing this site's data in your browser settings does the same.</li>
      <li>On iPhone and iPad, Safari may delete a website's saved data after about a week of not visiting it. Adding the
        app to your Home Screen, or exporting now and then, keeps it safe.</li>
    </ul>

    <h3>If accounts are added</h3>
    <p>Accounts (for example, to sync progress between devices) don't exist yet. If they're added, this page will be
      updated <b>before</b> they arrive, to say exactly what would be stored, where, who handles it, and how to delete it.
      Using the app without an account will stay possible.</p>

    <p class="muted small">Last updated ${PRIVACY_UPDATED}.</p>
  </article>`;
