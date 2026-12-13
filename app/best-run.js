// best-run-v1 (13 Dec 2026): "vs your best" on the result screen. When a run lands in the training history
// (al-workshop-runs-v1) while the result screen (.al-result-overlay) shows, the run is put next to your best earlier run of
// the same drill with the same picks (same sceneHash: rank, bot armor and round length change it).
// Best = highest score; drills played for time (the lobby shows their best in seconds) = fastest cleared run.
// The rows compare with that one run (what made the difference), not with each row's best from different runs.
(() => {
  const RUNS_KEY = "al-workshop-runs-v1";
  const FRESH_MS = 20000; // a run saved this long ago or less is the run the result screen shows

  const headshotRate = (r) => (r.killed > 0 && Number.isFinite(r.headshots) ? (100 * r.headshots) / r.killed : null);
  const valueOf = (r, timed) => (timed ? (r.end === "cleared" && Number.isFinite(r.seconds) ? r.seconds : null) : Number.isFinite(r.score) ? r.score : null);

  // The best earlier run of the same drill and picks, or null.
  function pickBest(runs, run, timed) {
    let best = null;
    for (const r of runs) {
      if (!r || r.deletedAt || r.id === run.id || r.shareCode !== run.shareCode || (r.sceneHash || "") !== (run.sceneHash || "")) continue;
      if (Number.isFinite(r.createdAt) && Number.isFinite(run.createdAt) && r.createdAt > run.createdAt) continue;
      const v = valueOf(r, timed);
      if (v == null) continue;
      if (!best || (timed ? v < valueOf(best, timed) : v > valueOf(best, timed))) best = r;
    }
    return best;
  }

  // Rows: { label, now, best, diff, better } (better: true / false / null when equal or unknown); and the headline.
  function compare(run, best, timed) {
    const rows = [];
    const add = (label, get, higherIsBetter, unit, digits) => {
      const now = get(run), was = best ? get(best) : null;
      if (now == null || !Number.isFinite(now)) return;
      const diff = was == null || !Number.isFinite(was) ? null : now - was;
      const better = diff == null || Math.abs(diff) < 10 ** -digits / 2 ? null : (diff > 0) === higherIsBetter;
      rows.push({ label, now, best: was, diff, better, unit, digits });
    };
    if (timed) add("Time", (r) => valueOf(r, true), false, " s", 2);
    else add("Score", (r) => (Number.isFinite(r.score) ? r.score : null), true, "", 0);
    add("Hit rate", (r) => (Number.isFinite(r.accuracy) ? r.accuracy : null), true, "%", 1);
    add("Headshots", headshotRate, true, "%", 0);
    add("Avg. kill time", (r) => (r.avgKillTime > 0 ? r.avgKillTime : null), false, " ms", 0);
    add("First-shot hits", (r) => (Number.isFinite(r.firstShotHitRate) ? r.firstShotHitRate : null), true, "%", 0);
    const main = rows[0] && rows[0].label === (timed ? "Time" : "Score") ? rows[0] : null;
    const head = !best ? { kind: "first" } : !main || main.diff == null ? { kind: "none" }
      : main.better ? { kind: "record", by: Math.abs(main.diff) } : main.better === null ? { kind: "equal" } : { kind: "off", by: Math.abs(main.diff) };
    return { rows, head };
  }

  if (typeof module === "object" && module.exports) { module.exports = { pickBest, compare }; return; }
  if (window.__aimBestRun) return;
  window.__aimBestRun = true;

  const fmt = (v, unit, digits) => (unit === "" ? Math.round(v).toLocaleString("en-US") : v.toFixed(digits) + unit);
  const style = document.createElement("style");
  style.textContent = `
.es-run-side{position:fixed;right:24px;top:96px;z-index:2147483000;display:flex;flex-direction:column;gap:10px;width:270px}
.es-run-side:empty{display:none}
.es-best{order:0;padding:14px 16px 12px;background:rgba(15,20,27,.94);border:1px solid rgba(255,255,255,.12);border-top:2px solid #ff4655;
  color:#ece8e1;font:13px/1.4 system-ui,sans-serif}
.es-best h4{margin:0 0 2px;font-size:13px;letter-spacing:.08em;text-transform:uppercase}
.es-best .say{margin:0 0 8px;font-weight:600}.es-best .say.up{color:#5ce16e}.es-best .say.dn{color:#ff8a94}
.es-best table{width:100%;border-collapse:collapse}
.es-best th{font-weight:400;color:#8b97a5;text-align:left;padding:2px 0}.es-best th.h{font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.es-best td{text-align:right;padding:2px 0 2px 8px;white-space:nowrap}.es-best td.was{color:#8b97a5}
.es-best td.up{color:#5ce16e}.es-best td.dn{color:#ff8a94}`;
  document.head.appendChild(style);

  const side = () => {
    let s = document.querySelector(".es-run-side");
    if (!s) { s = document.createElement("div"); s.className = "es-run-side"; document.body.appendChild(s); }
    return s;
  };
  window.__aimRunSide = side; // counter-strafe.js puts its summary in the same column

  const timedDrill = (code) => {
    const d = window.__aimLobby?.drills?.().find((x) => x.code === code || (x.codes || []).includes(code));
    return /^s/i.test(d?.unit || ""); // the lobby shows a timed drill's best in seconds
  };

  let shownFor = "", panel = null, lastRaw = null;
  function show(run, runs) {
    const timed = timedDrill(run.shareCode);
    const best = pickBest(runs, run, timed);
    const { rows, head } = compare(run, best, timed);
    const main = rows[0];
    panel?.remove();
    panel = document.createElement("div");
    panel.className = "es-best";
    const say = head.kind === "first" ? ["", "First run on this drill"]
      : head.kind === "record" ? ["up", `New best! ${timed ? "−" : "+"}${fmt(head.by, main.unit, main.digits)}`]
      : head.kind === "off" ? ["dn", `${fmt(head.by, main.unit, main.digits)} off your best`]
      : head.kind === "equal" ? ["", "Same as your best"] : ["", ""];
    let html = `<h4>vs your best</h4><p class="say ${say[0]}">${say[1]}</p>`;
    if (best) {
      html += `<table><tr><th></th><th class="h" style="text-align:right">Now</th><th class="h" style="text-align:right">Best</th><th></th></tr>`;
      for (const r of rows) {
        const d = r.diff == null ? "" : `${r.diff > 0 ? "+" : r.diff < 0 ? "−" : "±"}${fmt(Math.abs(r.diff), r.unit, r.digits)}`;
        html += `<tr><th>${r.label}</th><td>${fmt(r.now, r.unit, r.digits)}</td><td class="was">${r.best == null ? "—" : fmt(r.best, r.unit, r.digits)}</td><td class="${r.better === true ? "up" : r.better === false ? "dn" : ""}">${d}</td></tr>`;
      }
      html += "</table>";
    }
    panel.innerHTML = html;
    side().prepend(panel);
  }

  function sync() {
    const overlay = document.querySelector(".al-result-overlay");
    if (!overlay) { if (panel) { panel.remove(); panel = null; } shownFor = ""; lastRaw = null; return; }
    let runs, raw;
    try { raw = localStorage.getItem(RUNS_KEY) || "[]"; } catch { return; }
    if (raw === lastRaw) return; // nothing new saved since the last look
    lastRaw = raw;
    try { runs = JSON.parse(raw); } catch { return; }
    if (!Array.isArray(runs) || !runs.length) return;
    const run = runs.filter((r) => r && !r.deletedAt && Number.isFinite(r.createdAt)).reduce((a, r) => (!a || r.createdAt > a.createdAt ? r : a), null);
    if (!run || run.id === shownFor || Date.now() - run.createdAt > FRESH_MS) return;
    shownFor = run.id;
    show(run, runs);
  }
  setInterval(sync, 400);
})();
