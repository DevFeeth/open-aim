// result-coach-v1 (14 Dec 2026): da-v2 board 5. On the full-screen result (.al-result-overlay.es-has-pm) the left column
// is ours: a Coach panel (stats rated Elite / Great to keep, Needs work to work on) and one stats table with the board's
// columns: This run, vs last, Best. "This run", "vs last" and the rating come from the game's stat strip (.al-run-strip,
// hidden in this layout); "Best" comes from best-run.js's "vs your best" table (.es-best, hidden too). Other panels of
// the side column (.es-run-side, e.g. the counter-strafe summary) move under the table. Nothing is saved.
(() => {
  if (window.__aimResultCoach) return;
  window.__aimResultCoach = true;
  const TIER = { elite: 3, great: 2, good: 1, weak: 0 };
  const SAY = { elite: "Elite", great: "Great", good: "Good", weak: "Needs work" };
  const BEST_LABEL = { "Headshot rate": "Headshots" }; // strip label -> best-run label, when they differ
  // stat-history-v1: the game compares only some stats with the last run and keeps none of the newer ones in its
  // history, so we keep each run's stat values per drill (es-rx-stats-v1) for "vs last" and "Best" when it gives none.
  const HIST_KEY = "es-rx-stats-v1", HIST_MAX = 30;
  const SKIP = new Set(["Bots killed"]);
  const LOWER = new Set(["Avg. kill time", "Overflick", "Shooting mid-flick"]); // lower is better
  const num = (v) => { const n = parseFloat(String(v).replace(/[^\d.+-]/g, "")); return Number.isFinite(n) ? n : null; };
  const unitOf = (v) => (/%/.test(v) ? "%" : /ms/.test(v) ? "ms" : "");
  const readHist = () => { try { return JSON.parse(localStorage.getItem(HIST_KEY) || "{}") || {}; } catch { return {}; } };
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };

  // [{ label, value, delta, deltaCls, tier }] from the game's stat strip
  function stats(overlay) {
    return [...overlay.querySelectorAll(".al-run-strip > div")].map((d) => {
      const b = d.querySelector("b"), i = b?.querySelector("i");
      const v = b?.cloneNode(true);
      v?.querySelector("i")?.remove();
      const tier = [...(d.querySelector(".al-run-tier")?.classList || [])].find((c) => c.startsWith("is-"))?.slice(3);
      return { label: d.querySelector("span")?.textContent.trim() || "", value: v?.textContent.trim() || "", delta: i?.textContent.trim() || "", deltaCls: i?.className || "", tier: tier in TIER ? tier : "" };
    }).filter((s) => s.label);
  }
  // label -> best value, from best-run.js's table
  function bests() {
    const out = {};
    for (const tr of document.querySelectorAll(".es-best tr")) {
      const th = tr.querySelector("th"), was = tr.querySelector("td.was");
      if (th && was) out[th.textContent.trim()] = was.textContent.trim();
    }
    return out;
  }

  function coachLines(list) {
    const keep = list.filter((s) => TIER[s.tier] >= 2).sort((a, b) => TIER[b.tier] - TIER[a.tier]).slice(0, 2)
      .map((s) => ({ kind: "keep", text: `${s.label} ${s.value}. ${s.tier === "elite" ? "Elite level" : "Great"}: keep doing what you did.` }));
    const work = list.filter((s) => s.tier === "weak").slice(0, 2)
      .map((s) => ({ kind: "work", text: `${s.label} ${s.value}. This is where your next points are.` }));
    return [...keep, ...work];
  }

  function coach(list) {
    const todo = coachLines(list);
    if (!todo.length) return null;
    const box = el("section", "es-coach");
    box.setAttribute("aria-label", "Coach");
    box.append(el("h3", "", "Coach"));
    for (const l of todo) {
      const row = el("div", `es-coach-row is-${l.kind}`), txt = el("span");
      txt.append(el("b", "", l.kind === "keep" ? "▲ Keep it" : "▼ Work on"), el("span", "", l.text));
      row.append(txt);
      box.append(row);
    }
    return box;
  }

  // fill "vs last" and "Best" from our own history where the game and best-run.js give nothing
  function fillFromHistory(list, best, earlier) {
    for (const s of list) {
      if (SKIP.has(s.label)) continue;
      const now = num(s.value), unit = unitOf(s.value);
      if (now == null) continue;
      const past = earlier.map((e) => e[s.label]).filter((v) => Number.isFinite(v));
      if (!past.length) continue;
      const low = LOWER.has(s.label), digits = /\.\d/.test(s.value) ? 1 : 0;
      if (!s.delta) {
        const d = now - past[past.length - 1], r = Math.round(d * 10 ** digits) / 10 ** digits;
        s.delta = r === 0 ? "±0" : `${r > 0 ? "+" : "−"}${Math.abs(r).toFixed(digits)}`;
        s.deltaCls = r === 0 ? "is-flat" : (r < 0) === low ? "is-up" : "is-down";
      }
      const key = BEST_LABEL[s.label] || s.label;
      if (!best[key] || best[key] === "—") {
        const b = low ? Math.min(...past) : Math.max(...past);
        best[key] = `${b.toFixed(digits)}${unit === "ms" ? " ms" : unit}`;
      }
    }
  }
  // the drill the result is for: the lobby's pick. shortcut: ignores the lobby picks (round time, armor...); key on sceneHash if that matters.
  function record(overlay, list) {
    const code = window.__aimLobby?.current?.()?.code;
    if (!code) return [];
    const all = readHist(), runs = Array.isArray(all[code]) ? all[code] : [];
    if (!overlay.dataset.esRxAt) { // first look at this result: save it once
      const vals = {};
      for (const s of list) { const n = num(s.value); if (!SKIP.has(s.label) && n != null) vals[s.label] = n; }
      if (!Object.keys(vals).length) return runs;
      overlay.dataset.esRxAt = String(Date.now());
      all[code] = [...runs, { at: Number(overlay.dataset.esRxAt), ...vals }].slice(-HIST_MAX);
      try { localStorage.setItem(HIST_KEY, JSON.stringify(all)); } catch {}
      return runs;
    }
    return runs.filter((r) => r.at < Number(overlay.dataset.esRxAt));
  }

  function table(list, best) {
    const box = el("section", "es-rx-stats"), t = el("table"), head = el("tr");
    box.setAttribute("aria-label", "Stats");
    for (const h of ["Stat", "This run", "vs last", "Best"]) { const th = el("th", "", h); th.scope = "col"; head.append(th); }
    t.append(el("thead"), el("tbody"));
    t.tHead.append(head);
    for (const s of list) {
      const tr = el("tr"), th = el("th", "", s.label);
      th.scope = "row";
      if (s.tier) th.append(el("small", `is-${s.tier}`, SAY[s.tier]));
      const b = best[BEST_LABEL[s.label] || s.label];
      tr.append(th, el("td", "now", s.value), el("td", `vs ${s.deltaCls}`, s.delta || "—"), el("td", "best", b && b !== "—" ? b : "—"));
      t.tBodies[0].append(tr);
    }
    box.append(t);
    return box;
  }

  // the chip above the title says "Map · Type" (the drill picked in the lobby); the map's picture shows behind the screen
  function dress(overlay) {
    const d = window.__aimLobby?.current?.();
    const ey = overlay.querySelector(".al-result-head .al-eyebrow");
    const say = d ? [d.map, d.type].filter(Boolean).join(" · ") : "";
    if (ey && say && ey.dataset.esEy !== say) ey.dataset.esEy = say;
    const art = d?.art ? `url("${d.art}")` : "none";
    if (overlay.style.getPropertyValue("--rx-art") !== art) overlay.style.setProperty("--rx-art", art);
  }

  let shown = "";
  function sync() {
    const any = document.querySelector(".al-result-overlay.es-has-pm");
    document.body.classList.toggle("es-rx-on", !!any); // hides the in-round shot graph over the result
    const overlay = any;
    if (!overlay) { shown = ""; return; }
    dress(overlay);
    let left = overlay.querySelector(":scope > .es-rx-left");
    if (!left) { left = el("div", "es-rx-left"); overlay.append(left); shown = ""; }
    const side = document.querySelector(".es-run-side");
    if (side && side.parentElement !== left) left.append(side);
    const list = stats(overlay), best = bests();
    fillFromHistory(list, best, record(overlay, list));
    const key = JSON.stringify([list, best]);
    if (key === shown) return;
    shown = key;
    left.querySelectorAll(":scope > .es-coach, :scope > .es-rx-stats").forEach((n) => n.remove());
    const c = coach(list), t = list.length ? table(list, best) : null;
    if (t) left.prepend(t);
    if (c) left.prepend(c);
  }
  setInterval(sync, 400);
})();
