// da-v2-launch (DA v2 board 7): extras on the game's drill loading screen (.al-wkload, restyled in
// theme-esports.css). Only adds its own elements; the game's own ones are left as they are.
// - the map name in outline behind the agent (from the minimap's label)
// - the lobby's picks as chips (weapon, round, bot armor, enemy rank), when the lobby shows this drill
// - your record on this drill and your last run (training history al-workshop-runs-v1, runs saved
//   under this drill's name), when you have played it
// - "Step 3 of 6" on the loading bar (data-step, shown by the CSS)
(() => {
  if (window.__esLaunchScreen) return;
  window.__esLaunchScreen = true;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const norm = (s) => (s || "").trim().replace(/\s+/g, " ").toLowerCase();

  // The lobby's bottom bar: weapon button, then steppers whose <small> names them. Each chip is a list of
  // the lobby's own words, kept as separate text so the interface language translates each one.
  function picks(title) {
    const lobby = window.__aimLobby?.root?.();
    const shown = lobby?.querySelector(".es-ml h1, .es-ml h2")?.textContent;
    if (!lobby || !shown || !norm(title).includes(norm(shown))) return [];
    const out = [];
    const gun = lobby.querySelector(".es-ml-gunbtn span");
    if (gun) out.push([gun.querySelector("b")?.textContent, gun.querySelector("small")?.textContent].filter(Boolean));
    // steppers: <b>value</b><small>name</small>; segments (da-v2-lobby): <small class="lbl">name</small> + the pressed button
    const pairs = [...lobby.querySelectorAll(".es-ml-step small, .es-ml-seg, .es-ml-pick")].map((n) => (n.matches(".es-ml-seg, .es-ml-pick")
      ? [n.querySelector(".lbl")?.textContent.trim(), n.querySelector("button.on")?.textContent.trim()]
      : [n.textContent.trim(), n.previousElementSibling?.textContent.trim()])); // in the bar's order
    for (const [name, value] of pairs) {
      if (!value) continue;
      if (name === "Round time") out.push([value]);
      else if (name === "Bot armor") out.push([value, name]);
      else if (name === "Enemy rank") out.push(value === "Off" ? [name, value] : [value]);
    }
    return out;
  }

  // Best and latest run saved under this drill's name. Timed drills (the lobby shows their best in
  // seconds) count the fastest cleared run, others the highest score.
  function record(title) {
    let runs = [];
    try { runs = JSON.parse(localStorage.getItem("al-workshop-runs-v1") || "[]"); } catch {}
    runs = (Array.isArray(runs) ? runs : []).filter((r) => r && !r.deletedAt && norm(r.name) === norm(title));
    if (!runs.length) return null;
    const code = runs[0].shareCode;
    const drill = window.__aimLobby?.drills?.().find((d) => d.code === code || (d.codes || []).includes(code));
    const timed = /^s/i.test(drill?.unit || "");
    const value = (r) => (timed ? (r.end === "cleared" && Number.isFinite(r.seconds) ? r.seconds : null) : Number.isFinite(r.score) ? r.score : null);
    const say = (n) => (timed ? n.toFixed(2) + " s" : Math.round(n).toLocaleString("en-US"));
    let best = null, last = null;
    for (const r of runs) {
      if (!last || (r.createdAt || 0) > (last.createdAt || 0)) last = r;
      const v = value(r);
      if (v != null && (best == null || (timed ? v < best : v > best))) best = v;
    }
    if (best == null) return null;
    const lastValue = value(last);
    return { best: say(best), last: lastValue == null ? "Last run not finished." : lastValue === best ? "Your last run is your record." : `Last run ${say(lastValue)}.` };
  }

  function decorate(root) {
    const head = root.querySelector(".al-wkload-head"), title = head?.querySelector("h1")?.textContent || "";
    if (!head) return;
    const chips = picks(title);
    if (chips.length) { const row = el("div", "es-wl-chips"); for (const c of chips) { const chip = el("span"); c.forEach((word, i) => chip.append(i ? " " : "", word)); row.append(chip); } head.append(row); }
    const rec = record(title);
    if (rec) {
      const box = el("div", "es-wl-record"), top = el("span");
      top.append(el("small", "", "Your record"), el("b", "", rec.best));
      box.append(top, el("p", "", rec.last));
      head.append(box);
    }
  }

  // The minimap's label only shows once the minimap is ready (step 3 or 4), so the name comes first from the
  // background art, there from the first paint: its file is named after the map id, which a lobby drill names.
  function artMap(root) {
    const src = root.querySelector(".al-wkload-art img")?.getAttribute("src") || "";
    const file = decodeURIComponent(src.split(/[?#]/)[0].split("/").pop() || "");
    return window.__aimLobby?.drills?.().find((d) => d.mapId && d.map && file.startsWith(d.mapId + "."))?.map;
  }
  function mapName(root) {
    const map = (root.querySelector(".al-wkload-plan-top b")?.textContent || artMap(root) || "").trim();
    if (map && !root.querySelector(".es-wl-map")) { const b = el("b", "es-wl-map", map); b.setAttribute("aria-hidden", "true"); root.append(b); }
  }

  function steps(root) {
    const ticks = [...root.querySelectorAll(".al-wkload-ticks > span")], line = root.querySelector(".al-wkload-line");
    if (!line || !ticks.length) return;
    let at = ticks.findIndex((t) => t.classList.contains("active"));
    if (at < 0) at = ticks.every((t) => t.classList.contains("done")) ? ticks.length - 1 : 0;
    const text = (window.__aimLang?.t || String)(`Step ${at + 1} of ${ticks.length}`); // an attribute: translated here
    if (line.dataset.step !== text) line.dataset.step = text;
  }

  // The loader is put straight into <body> (Vue Teleport), so watching body's children is enough.
  let current = null, inner = null;
  new MutationObserver(() => {
    const root = document.querySelector("body > .al-wkload");
    if (root === current) return;
    inner?.disconnect(); inner = null; current = root;
    if (!root) return;
    decorate(root);
    mapName(root);
    steps(root);
    inner = new MutationObserver(() => { mapName(root); steps(root); });
    inner.observe(root, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
  }).observe(document.body, { childList: true });
})();
