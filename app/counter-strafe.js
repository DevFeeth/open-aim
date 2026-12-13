// counter-strafe-v1 (13 Dec 2026): counter-strafe coach. Under the crosshair, each shot gets a grade:
//   Early: still moving when it left (the game's own movement error, the blue of the Shooting error graph),
//   Good:  standing still and fired within GOOD_MS of the stop,
//   Slow:  standing still but later than that.
// The stop is when you let go of the movement key or press the opposite one, whichever comes first (your binds from
// al-keybinds-v1). "Counter" = the opposite key was pressed, "release" = the key was only let go. Only the first
// still shot after a stop is timed: the rest of a spray, or shooting while standing for a while, gets no grade.
// At the end of the run a summary shows the share of each grade and the median stop-to-shot time.
// On in the COUNTER-STRAFE drill; Settings > Video > Stats can turn it on for every drill, or off.
// Times are taken on the page (key events, shot arrival): about one frame off, more in the threaded game.
(() => {
  const GOOD_MS = 200;          // stop-to-shot time that still counts as Good
  const STOP_WINDOW_MS = 1000;  // a still shot later than this after the stop isn't a peek: no grade
  const TAP_MS = 250;           // the opposite key tapped this soon after letting go still makes it a counter-strafe
  const STILL_DEG = 0.01;       // movement error that still counts as standing still (as shooting-error.js)

  // Movement keys -> the stop events. axes: x = left/right, z = forward/back.
  function createStopTracker(binds) {
    const held = new Set();
    const axes = { x: [binds.moveLeft, binds.moveRight], z: [binds.moveBack, binds.moveForward] };
    const dirs = { x: 0, z: 0 };
    let stop = null; // { t, from: axis direction that stopped, axis, kind: "release" | "counter", used }
    const dirOf = (axis) => (axes[axis][1].some((c) => held.has(c)) ? 1 : 0) - (axes[axis][0].some((c) => held.has(c)) ? 1 : 0);
    function update(t) {
      for (const axis of ["x", "z"]) {
        const before = dirs[axis], now = dirOf(axis);
        if (before === now) continue;
        dirs[axis] = now;
        const opposite = stop && stop.axis === axis && t - stop.t <= TAP_MS;
        if (before === 0) { // starts moving
          if (opposite && now === -stop.from) stop.kind = "counter"; // the opposite key tapped after letting go
          else stop = null;
        } else if (now === 0) { // stops pressing
          if (!(opposite && before === -stop.from)) stop = { t, from: before, axis, kind: "release", used: false };
        } else { // opposite key pressed while still holding: stop starts now
          stop = { t, from: before, axis, kind: "counter", used: false };
        }
      }
    }
    return {
      key(code, down, t) {
        if (down) held.add(code); else held.delete(code);
        update(t);
      },
      clear() { held.clear(); dirs.x = dirs.z = 0; stop = null; },
      get stop() { return stop; },
    };
  }

  // One shot -> { grade: "early" | "good" | "slow" | null, ms, kind }
  function gradeShot(shot, stop, t) {
    const total = Math.max(0, shot.spreadDeg);
    const firing = typeof shot.firingDeg === "number" ? Math.min(total, Math.max(0, shot.firingDeg)) : total;
    const recent = stop && t - stop.t <= STOP_WINDOW_MS ? stop : null;
    const ms = recent ? Math.max(0, Math.round(t - recent.t)) : null;
    if (total - firing > STILL_DEG) return { grade: "early", ms, kind: recent ? recent.kind : null };
    if (!recent || recent.used) return { grade: null, ms: null, kind: null };
    recent.used = true;
    return { grade: ms <= GOOD_MS ? "good" : "slow", ms, kind: recent.kind };
  }

  function summarize(results) {
    const graded = results.filter((r) => r.grade);
    const count = (g) => graded.filter((r) => r.grade === g).length;
    const times = graded.filter((r) => r.grade !== "early").map((r) => r.ms).sort((a, b) => a - b);
    const stops = graded.filter((r) => r.grade !== "early" && r.kind);
    return {
      shots: graded.length, good: count("good"), slow: count("slow"), early: count("early"),
      medianMs: times.length ? times[Math.floor((times.length - 1) / 2)] : null,
      counter: stops.filter((r) => r.kind === "counter").length, release: stops.filter((r) => r.kind === "release").length,
    };
  }

  if (typeof module === "object" && module.exports) { module.exports = { createStopTracker, gradeShot, summarize, GOOD_MS }; return; }
  if (window.__aimCounterStrafe) return;
  window.__aimCounterStrafe = true;

  const DRILL_NAME = /^counter-strafe$/i;
  const MODE_KEY = "es-counter-strafe"; // "drill" (default) | "all" | "off"
  const RUNS_KEY = "al-workshop-runs-v1";
  const DEFAULT_BINDS = { moveForward: ["KeyW"], moveBack: ["KeyS"], moveLeft: ["KeyA"], moveRight: ["KeyD"] };
  const LABEL = { early: "Early", good: "Good", slow: "Slow" };
  const mode = () => { try { return localStorage.getItem(MODE_KEY) || "drill"; } catch { return "drill"; } };
  const readBinds = () => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem("al-keybinds-v1") || "null"); } catch {}
    const binds = {};
    for (const action of Object.keys(DEFAULT_BINDS)) {
      const list = saved && Array.isArray(saved[action]) ? saved[action].filter((c) => typeof c === "string") : [];
      binds[action] = list.length ? list : DEFAULT_BINDS[action];
    }
    return binds;
  };
  const runsLength = () => { try { return (localStorage.getItem(RUNS_KEY) || "").length; } catch { return 0; } };

  const style = document.createElement("style");
  style.textContent = `
.es-cs-note{position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);z-index:2147483000;pointer-events:none;
  font:700 15px/1.2 "Tungsten","DIN Next",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;
  text-shadow:0 1px 2px #000,0 0 6px rgba(0,0,0,.6);opacity:0;transition:opacity .35s ease .6s;white-space:nowrap}
.es-cs-note.is-on{opacity:1;transition:none}
.es-cs-note small{font-size:12px;opacity:.85;margin-left:6px;letter-spacing:.03em}
.es-cs-note[data-grade=good]{color:#5ce16e}.es-cs-note[data-grade=slow]{color:#ffd25a}.es-cs-note[data-grade=early]{color:#ff4655}
.es-cs-summary{position:fixed;right:24px;top:96px;z-index:2147483000;width:250px;padding:14px 16px 12px;background:rgba(15,20,27,.94);
  border:1px solid rgba(255,255,255,.12);border-top:2px solid #ff4655;color:#ece8e1;font:13px/1.4 system-ui,sans-serif}
.es-run-side .es-cs-summary{order:1;position:static;width:auto} /* best-run-v1: under "vs your best" */
.es-cs-summary h4{margin:0 0 8px;font-size:13px;letter-spacing:.08em;text-transform:uppercase}
.es-cs-summary button{position:absolute;right:8px;top:6px;background:none;border:0;color:#8b97a5;font-size:16px;cursor:pointer}
.es-cs-summary .bar{display:flex;height:6px;margin:6px 0 8px;background:#2a323c}
.es-cs-summary .bar i{display:block;height:100%}
.es-cs-summary dl{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:0}
.es-cs-summary dt{color:#8b97a5}.es-cs-summary dd{margin:0;text-align:right;font-weight:600}`;
  document.head.appendChild(style);

  let tracker = createStopTracker(readBinds());
  let inRound = false, active = false, results = [], runsAtStart = 0, note = null, noteTimer = 0, summary = null;

  const onKey = (down) => (e) => { if (!e.repeat) tracker.key(e.code, down, e.timeStamp || performance.now()); };
  addEventListener("keydown", onKey(true), true);
  addEventListener("keyup", onKey(false), true);
  addEventListener("blur", () => tracker.clear());

  const previousShot = window.__aimShot;
  window.__aimShot = (shot) => {
    try { previousShot?.(shot); } finally {
      if (active && shot && typeof shot.spreadDeg === "number") {
        const r = gradeShot(shot, tracker.stop, performance.now());
        results.push(r);
        if (r.grade) showNote(r);
      }
    }
  };

  function showNote(r) {
    if (!note) { note = document.createElement("div"); note.className = "es-cs-note"; document.body.appendChild(note); }
    note.dataset.grade = r.grade;
    note.textContent = LABEL[r.grade];
    if (r.ms !== null) {
      const small = document.createElement("small");
      small.textContent = `${r.ms} ms${r.kind ? ` · ${r.kind === "counter" ? "counter-strafe" : "released"}` : ""}`;
      note.appendChild(small);
    }
    note.classList.add("is-on");
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => note && note.classList.remove("is-on"), 400);
  }

  function showSummary() {
    const s = summarize(results);
    if (!s.shots) return;
    summary?.remove();
    summary = document.createElement("div");
    summary.className = "es-cs-summary";
    const pct = (n) => Math.round((100 * n) / s.shots);
    const stops = s.counter + s.release;
    summary.innerHTML = `<button type="button" aria-label="Close">✕</button><h4>Counter-strafe</h4>
<div class="bar"><i style="width:${pct(s.good)}%;background:#5ce16e"></i><i style="width:${pct(s.slow)}%;background:#ffd25a"></i><i style="width:${pct(s.early)}%;background:#ff4655"></i></div>
<dl><dt>Graded shots</dt><dd>${s.shots}</dd>
<dt style="color:#5ce16e">Good (≤ ${GOOD_MS} ms)</dt><dd>${pct(s.good)}%</dd>
<dt style="color:#ffd25a">Slow</dt><dd>${pct(s.slow)}%</dd>
<dt style="color:#ff4655">Early (moving)</dt><dd>${pct(s.early)}%</dd>
<dt>Median stop → shot</dt><dd>${s.medianMs === null ? "—" : `${s.medianMs} ms`}</dd>
<dt>Counter-strafed</dt><dd>${stops ? `${Math.round((100 * s.counter) / stops)}%` : "—"}</dd></dl>`;
    summary.querySelector("button").addEventListener("click", () => { summary.remove(); summary = null; });
    (window.__aimRunSide ? window.__aimRunSide() : document.body).appendChild(summary); // best-run-v1: same column
  }

  // Rounds: the round view is .al-aimlab-root; its start screen names the drill. A run saved to the training history
  // during the round = the run is over: show the summary.
  function sync() {
    const round = !!document.querySelector(".al-aimlab-root");
    if (round && !inRound) {
      inRound = true; results = []; runsAtStart = runsLength(); active = false;
      tracker = createStopTracker(readBinds());
      summary?.remove(); summary = null;
    } else if (!round && inRound) {
      inRound = false; active = false;
    }
    if (inRound) {
      const title = document.querySelector(".al-scene-start-title");
      const m = mode();
      if (title && title.textContent.trim()) active = m === "all" || (m === "drill" && DRILL_NAME.test(title.textContent.trim()));
      else if (m === "all") active = true;
      else if (m === "off") active = false;
      if (active && results.length && runsLength() !== runsAtStart) { runsAtStart = runsLength(); showSummary(); results = []; }
    }
    addSetting();
  }

  // Settings > Video > Stats, under the Shooting error graph row.
  function addSetting() {
    const anchor = document.querySelector(".es-shotgraph-setting") || document.querySelector('[data-setting="showPerformance"]');
    if (!anchor || anchor.parentElement.querySelector(".es-cs-setting")) return;
    const row = document.createElement("div");
    row.className = "hall-field es-cs-setting";
    row.innerHTML = '<span class="hall-field-text"><b>Counter-strafe coach</b><small>Grades each shot under the crosshair: Early (still moving), Good (within 200 ms of stopping) or Slow, with a summary after the run.</small></span><div class="es-shotgraph-seg" role="radiogroup"></div>';
    const group = row.querySelector(".es-shotgraph-seg");
    for (const [value, text] of [["drill", "Counter-strafe drill"], ["all", "Every drill"], ["off", "Off"]]) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = text; b.dataset.value = value; b.setAttribute("role", "radio");
      b.addEventListener("click", () => { try { localStorage.setItem(MODE_KEY, value); } catch {} mark(); });
      group.appendChild(b);
    }
    const mark = () => { for (const b of group.children) { const on = b.dataset.value === mode(); b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); } };
    mark();
    anchor.after(row);
  }

  setInterval(sync, 250);
  sync();
})();
