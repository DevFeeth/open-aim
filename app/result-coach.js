// result-coach-v1 (14 Dec 2026): da-v2 board 5. On the full-screen result (.al-result-overlay.es-has-pm), a Coach panel
// sits in the left column: what to keep (the stats rated Elite or Great) and what to work on (the ones rated Needs work),
// read from the game's own stat strip (.al-run-strip: label, value, tier). The "vs your best" column (.es-run-side,
// best-run.js and counter-strafe.js) moves under it, so nothing covers the score. Nothing is saved.
(() => {
  if (window.__aimResultCoach) return;
  window.__aimResultCoach = true;
  const TIER = { elite: 3, great: 2, good: 1, weak: 0 };
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };

  // [{ label, value, tier }] from the stat strip; stats without a tier are left out
  function stats(overlay) {
    return [...overlay.querySelectorAll(".al-run-strip > div")].map((d) => {
      const tier = [...(d.querySelector(".al-run-tier")?.classList || [])].find((c) => c.startsWith("is-"))?.slice(3);
      const b = d.querySelector("b")?.cloneNode(true);
      b?.querySelector("i")?.remove(); // the "vs last" arrow
      return { label: d.querySelector("span")?.textContent.trim() || "", value: b?.textContent.trim() || "", tier };
    }).filter((s) => s.label && s.tier in TIER);
  }

  // the lines the panel shows: up to 2 strengths, up to 2 things to work on
  function lines(list) {
    const keep = list.filter((s) => TIER[s.tier] >= 2).sort((a, b) => TIER[b.tier] - TIER[a.tier]).slice(0, 2)
      .map((s) => ({ kind: "keep", text: `${s.label} ${s.value}: ${s.tier === "elite" ? "elite level" : "great"}, keep it up.` }));
    const work = list.filter((s) => s.tier === "weak").slice(0, 2)
      .map((s) => ({ kind: "work", text: `${s.label} ${s.value}: this is where the most points are.` }));
    return [...keep, ...work];
  }

  let shown = "";
  function sync() {
    const overlay = document.querySelector(".al-result-overlay.es-has-pm");
    if (!overlay) { shown = ""; return; }
    let left = overlay.querySelector(":scope > .es-rx-left");
    if (!left) { left = el("div", "es-rx-left"); overlay.append(left); shown = ""; }
    const side = document.querySelector(".es-run-side");
    if (side && side.parentElement !== left) left.append(side);
    const todo = lines(stats(overlay));
    const key = JSON.stringify(todo);
    if (key === shown) return;
    shown = key;
    left.querySelector(".es-coach")?.remove();
    if (!todo.length) return;
    const box = el("section", "es-coach");
    box.setAttribute("aria-label", "Coach");
    box.append(el("h3", "", "Coach"));
    for (const l of todo) {
      const row = el("div", `es-coach-row is-${l.kind}`), txt = el("span");
      txt.append(el("b", "", l.kind === "keep" ? "▲ Keep it" : "▼ Work on"), el("span", "", l.text));
      row.append(txt);
      box.append(row);
    }
    left.prepend(box);
  }
  setInterval(sync, 400);
})();
