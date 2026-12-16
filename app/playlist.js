// playlist-v1 (3 Dec 2026); v2 look; v3 (3 Dec, user: "should match this ui"): Playlists is a map in the lobby.
// - Change map > Playlists: same wipe as the other maps. Left list = your playlists (search),
//   right = the picked playlist's drills, bottom row = name, facts, tools (Edit, Share code, Delete), Auto next /
//   Shuffle and START PLAYLIST. match-lobby.js calls window.__aimPlaylist.lobby for all of it.
// - Edit = the same stage with rounds −/+, remove, drag to reorder, add drill. No ready-made lists (v4): everyone starts empty.
// - Between rounds: the game's own result screen stays; one card at the bottom shows your score, the next drill and a
//   5 s ring. Same drill again = the game's "Play again"; next drill = the game's back button, then Start on its card.
// - At the end: the Playlists map opens on that playlist with the run's results in the stage ("es-playlist-runs-v1").
// Data: "es-playlists-v1" (your playlists), sessionStorage "es-playlist-live-v1" (the run in progress).
(() => {
  if (window.__aimPlaylist) return;
  try { if (localStorage.getItem("es-match-lobby") === "0") return; } catch {}

  const LISTS = "es-playlists-v1", RUNS = "es-playlist-runs-v1", LIVE = "es-playlist-live-v1", SEL = "es-playlist-sel-v1";
  const get = (k, d, s = localStorage) => { try { return JSON.parse(s.getItem(k)) ?? d; } catch { return d; } };
  const put = (k, v, s = localStorage) => { try { v == null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch {} };
  const L = () => window.__aimLobby;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; if (tag === "button") e.type = "button"; return e; };
  const bt = (cls, txt, fn) => { const b = el("button", cls, txt); b.addEventListener("click", (e) => { e.stopPropagation(); fn(e); }); return b; };
  const lb = (cls, txt, val) => { const b = el("button", cls, txt); b.dataset.act = "pl"; b.dataset.val = val; return b; }; // handled by the lobby's click -> act("pl")
  const fmt = (n, timed) => (n == null || !Number.isFinite(n) ? "—" : timed ? `${n.toFixed(2)}s` : Math.round(n).toLocaleString("en-US"));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const pic = (cls, src) => { const d = el("div", cls); if (src) d.style.backgroundImage = `url("${src}")`; return d; };

  // ---- Drills (from the lobby) ----
  const drills = () => L()?.drills() || [];
  const drillOf = (code) => drills().find((d) => d.code === code || d.codes.includes(code));
  const isTimed = (d) => /^s/i.test(d?.unit || "");
  function allRuns() { const r = get("al-workshop-runs-v1", []); return Array.isArray(r) ? r.filter((x) => x && x.shareCode && !x.deletedAt) : []; }
  const valueOf = (r, timed) => (timed ? (r.end === "cleared" && Number.isFinite(r.seconds) ? r.seconds : null) : Number.isFinite(r.score) ? r.score : null);
  function bestOf(codes, timed) {
    let best = null;
    for (const r of allRuns()) if (codes.includes(r.shareCode)) { const v = valueOf(r, timed); if (v != null && (best == null || (timed ? v < best : v > best))) best = v; }
    return best;
  }
  const minutes = (p) => Math.max(1, Math.round(p.items.reduce((a, it) => a + it.rounds * 75, 0) / 60)); // rough: 75 s a round

  const mine = () => get(LISTS, []);
  const saveMine = (v) => put(LISTS, v);
  // warmup-v1 (13 Dec 2026, user): the 5-min warm-up, five 1-minute drills always in this order so the scores compare from
  // day to day. Pinned above your playlists but not one of them (playlist-v4: no ready-made lists): never saved in
  // es-playlists-v1, nothing on it can be changed (ro), so edit() finds nothing to change. Its runs are kept under pid "warmup".
  const WARMUP_ITEMS = [
    { code: "fa57a1ef00000002", rounds: 1, secs: 60 }, // Aim Reflex — Rush: flicks
    { code: "95db7dec27f4fb1c", rounds: 1, secs: 60 }, // Easy-Haven — A site hold vs. flashes
    { code: "2049b5275021138e", rounds: 1, secs: 60 }, // Counter-strafe
    { code: "8bc169307d5a99cd", rounds: 1, secs: 60 }, // Easy-Ascent — A Main attack, pre-aim
    { code: "b840a9b06efea122", rounds: 1, secs: 60 }, // Easy-Ascent — Mid to A Short, pre-aim
  ];
  const WARMUP = { id: "warmup", name: "5-min warm-up", ro: true, items: WARMUP_ITEMS, opts: { auto: true, shuffle: false }, made: 0 };
  const find = (id) => (id === WARMUP.id ? WARMUP : mine().find((p) => p.id === id));
  function edit(id, fn) { const all = mine(), p = all.find((x) => x.id === id); if (!p) return; fn(p); saveMine(all); }
  const runsOf = (pid) => get(RUNS, []).filter((x) => x.pid === pid);
  const optsOf = (p) => Object.assign({ auto: true, shuffle: false }, p.opts);

  // rank-v2 (5 Dec 2026, user: "add the ranks here so player gets to choose drill and rank"): an Enemy rank stepper on
  // each drill row. It is the drill's own rank (the same save as the lobby's stepper), so Start playlist and ▶ Play use it.
  // Drills whose bots don't shoot get an empty cell (keeps the columns lined up).
  const RK = () => window.__aimEnemyRank;
  // da-v2 board 22: every setting of a row is a cell: small label, − value + box, a line under it
  function cell(cls, label, value, less, more, note) {
    const c = el("div", `cell ${cls}`), box = el("span", "box");
    box.append(less, value, more);
    c.append(el("span", "lbl", label), box, el("small", "", note || ""));
    return c;
  }
  function rankCell(code) {
    const ranks = RK()?.ranks, st = code && RK()?.cards?.get(code);
    if (!ranks || !st || !st.eligible) return el("span", "cell es-pl-rk none");
    const at = Math.max(0, ranks.findIndex((x) => x.id === st.rank)), r = ranks[at];
    const go = (i) => { const n = ranks[Math.max(0, Math.min(ranks.length - 1, i))]; if (n && n.id !== st.rank) { const p = RK().set(code, n.id); repaint(); Promise.resolve(p).finally(repaint); } };
    const less = bt("", "−", () => go(at - 1)), more = bt("", "+", () => go(at + 1));
    less.disabled = at <= 0; more.disabled = at >= ranks.length - 1;
    less.setAttribute("aria-label", "Lower enemy rank"); more.setAttribute("aria-label", "Higher enemy rank");
    const mid = el("b", `v rk-${r.id}`);
    if (r.id !== "off") { const i = el("img"); i.src = `/studio/icons/ranks/${r.id}.png`; i.alt = ""; i.draggable = false; mid.append(i); }
    mid.append(r.id === "off" ? "Off" : r.name);
    const note = r.reaction ? `Reacts ${((r.reaction[0] + r.reaction[1]) / 2).toFixed(2)} s · ${r.heads ? "goes for your head" : "aims at your body"}` : "Bots don't shoot back";
    const c = cell("es-pl-rk", "Enemy rank", mid, less, more, note); c.title = note;
    return c;
  }
  // playlist-length-v1 (5 Dec 2026, user: "only add round length"): a Round length stepper on each drill row. Unlike the
  // rank, it belongs to the playlist row (item.secs) and is used only while the playlist plays: the lobby's own pick is put
  // back after (SWAP). No item.secs = the lobby's pick. Drills without a round length get an empty cell.
  const lenInfo = new Map(); // code -> info | null | "loading"
  const sayLen = (n) => (n >= 120 && n % 60 === 0 ? `${n / 60} min` : `${n} sec`);
  function lenCell(p, i, code) {
    const info = code ? lenInfo.get(code) : null;
    if (code && info === undefined) {
      lenInfo.set(code, "loading");
      Promise.resolve(L()?.length?.(code)).then((v) => { lenInfo.set(code, v || null); repaint(); }, () => lenInfo.set(code, null));
    }
    if (!info || info === "loading") return el("span", "cell es-pl-len none");
    const it = p.items[i], base = info.lobby || info.def, now = it.secs && info.lengths.includes(it.secs) ? it.secs : base;
    const at = info.lengths.indexOf(now);
    const go = (j) => {
      const n = info.lengths[Math.max(0, Math.min(info.lengths.length - 1, j))];
      edit(p.id, (pp) => { if (n === base) delete pp.items[i].secs; else pp.items[i].secs = n; });
      repaint();
    };
    const less = bt("", "−", () => go(at - 1)), more = bt("", "+", () => go(at + 1));
    less.disabled = at <= 0; more.disabled = at >= info.lengths.length - 1;
    less.setAttribute("aria-label", "Shorter round"); more.setAttribute("aria-label", "Longer round");
    const note = now !== base ? `Only in this playlist · lobby: ${sayLen(base)}` : "Same as the lobby";
    const c = cell(`es-pl-len${now !== base ? " is-changed" : ""}`, "Round", el("b", "v", sayLen(now)), less, more, note); c.title = note;
    return c;
  }
  // The lobby's own length while a playlist length is in use: { code, seconds } (0 = drill default). Kept in localStorage so a
  // closed game still puts it back next time.
  const SWAP = "es-playlist-len-swap-v1";
  let swapBusy = false;
  async function useLength(code, secs) { // secs = 0: no playlist length for this round
    const sw = get(SWAP, null);
    if (sw && (sw.code !== code || !secs)) { await L()?.setLength?.(sw.code, sw.seconds); put(SWAP, null); }
    if (!secs) return;
    const info = await L()?.length?.(code);
    if (!info) return;
    if (!get(SWAP, null)) put(SWAP, { code, seconds: info.lobby });
    await L()?.setLength?.(code, secs);
  }
  function restoreLength() { // back in the lobby with nothing playing: the lobby's own length again
    if (swapBusy || !get(SWAP, null)) return;
    swapBusy = true;
    useLength("", 0).finally(() => { swapBusy = false; lenInfo.clear(); repaint(); });
  }
  const setOpt = (p, k, v) => edit(p.id, (pp) => { pp.opts = { ...optsOf(pp), [k]: v }; });

  // ---- Share codes ----
  const enc = (p) => "PL1." + btoa(unescape(encodeURIComponent(JSON.stringify({ n: p.name, d: p.items.map((i) => [i.code, i.rounds]) }))));
  function dec(s) {
    try { const o = JSON.parse(decodeURIComponent(escape(atob(String(s).trim().replace(/^PL1\./, ""))))); if (!o || !Array.isArray(o.d)) return null;
      return { name: String(o.n || "Shared playlist").slice(0, 40), items: o.d.filter((x) => Array.isArray(x) && /^[\w-]{4,40}$/.test(x[0])).map(([code, r]) => ({ code, rounds: Math.max(1, Math.min(9, r | 0 || 1)) })) };
    } catch { return null; }
  }

  // =========================================================== The Playlists map (match-lobby.js asks, we paint)
  let sel = get(SEL, ""), editing = false, picking = false, q = "", showRun = "";
  const all = () => mine(); // playlist-v4 (3 Dec, user): no ready-made lists, everyone starts empty
  const current = () => find(sel) || all()[0] || WARMUP; // warmup-v1
  function choose(id) { if (id !== sel) { editing = picking = false; showRun = ""; } sel = id; put(SEL, id); }
  function rows(type, query) {
    const s = String(query || "").trim().toLowerCase();
    const list = [WARMUP, ...mine()].filter((p) => !s || p.name.toLowerCase().includes(s)); // warmup-v1: pinned first
    return list.map((p) => {
      const runs = runsOf(p.id), rounds = p.items.reduce((a, i) => a + i.rounds, 0);
      return { id: p.id, name: p.name, pin: !!p.ro, sub: [plural(p.items.length, "drill"), plural(rounds, "round"), `about ${minutes(p)} min`], ...noteOf(p, runs) };
    });
  }
  // da-v2 board 22: the line under a playlist in the list
  const ago = (t) => { const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };
  function noteOf(p, runs) {
    if (!runs.length) return { note: "Not played yet" };
    if (p.ro && runs[1]) { // warmup-v1: how many drills went better than the warm-up before
      const better = runs[0].items.filter((it) => /^\+/.test(lastDelta(runs[1], it, bestScore(it)))).length;
      return { note: `${better} of ${runs[0].items.length} better than last warm-up`, tone: better * 2 >= runs[0].items.length ? "up" : "dn" };
    }
    return { note: `Played ${ago(runs[0].at)}${runs[0].total ? ` · total ${fmt(runs[0].total)}` : ""}` };
  }
  function step(dir, type, query) {
    const list = rows(type, query); if (!list.length) return;
    const i = list.findIndex((r) => r.id === current()?.id);
    choose(list[Math.min(list.length - 1, Math.max(0, i + dir))].id);
  }
  function create(items = [], name) {
    const list = mine(), p = { id: uid(), name: name || `Playlist ${list.length + 1}`, items, opts: { auto: true }, made: Date.now() };
    list.push(p); saveMine(list); choose(p.id); editing = true; picking = !items.length; q = "";
    return p;
  }
  const repaint = () => {
    const box = document.querySelector(".es-plx"), top = box ? box.scrollTop : 0, focus = document.activeElement?.closest?.(".es-plx .pick") ? document.activeElement.selectionStart : null;
    L()?.repaint();
    const nb = document.querySelector(".es-plx"); if (nb) nb.scrollTop = top;
    if (focus != null) { const i = document.querySelector(".es-plx .pick input"); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(focus, focus); } }
  };

  const TOOL = { edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', share: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>' };
  function tool(val, label) {
    const b = lb("es-ml-tool", undefined, val);
    b.setAttribute("aria-label", label);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${TOOL[val]}</svg>`;
    b.append(el("span", "tip", label));
    return b;
  }
  function flag(val, label, on, title) {
    const b = lb("es-pl-sw", undefined, val); // da-v2 board 22: not the lobby's flag look
    b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(on)); b.setAttribute("aria-label", label);
    if (title) b.title = title;
    b.append(el("i"), el("b", "", label));
    return b;
  }

  // no-edit-v1: renaming ends with Enter, Esc, or any click outside the name box
  function endRename(save) {
    if (!editing) return;
    const n = document.querySelector(".es-pl-name"), p = current();
    const v = n ? n.value.replace(/\s+/g, " ").trim() : "";
    editing = false;
    if (save && p && v && v !== p.name) edit(p.id, (pp) => { pp.name = v; });
    repaint();
  }
  document.addEventListener("click", (e) => { if (editing && !e.target.closest?.(".es-pl-name")) setTimeout(() => endRename(true), 0); }, true);

  function stage(plan, foot) {
    const p = current();
    const box = el("div", "es-plx");
    if (!p) {
      const empty = el("div", "empty"), go = el("button", "es-ml-go es-pl-first", "New playlist");
      go.type = "button"; go.dataset.act = "plnew";
      empty.append(el("h2", "", "No playlists yet"), el("p", "", "Pick the drills you want, set how many rounds each, and play them back to back."), go);
      box.append(empty);
      plan.replaceChildren(box); foot.replaceChildren(); return;
    }
    const run = showRun && runsOf(p.id).find((r) => r.id === showRun);
    if (run) { results(p, run, box, foot); plan.replaceChildren(box); return; }

    const list = el("div", "list");
    if (p.ro) p.items.forEach((it, i) => list.append(row(p, it, i))); // warmup-v1: fixed list
    else {
    if (!picking || !p.items.length) p.items.forEach((it, i) => list.append(row(p, it, i))); // map-first-v1: the picker takes the whole page
    // add-row-v1: "+ Add drill" under the list always, no need to press Edit first
    if (picking || !p.items.length) list.append(picker(p));
    else list.append(bt("addrow", p.items.length ? "+ Add drill" : "+ Add your first drill", () => { picking = true; pickMap = ""; repaint(); }));
    }
    const head = el("div", "lhead");
    head.append(el("span", "", p.ro ? "Always these five, in this order" : "Drills in this playlist"), el("small", "", p.ro ? "Runs are kept, so each drill shows your last and best" : "Each row keeps its own rank, length and rounds"));
    box.append(head, list);
    if (p.ro) { const f = el("div", "fixed"); f.append(el("b", "", "Fixed"), "Same five drills, same order, one minute each: your scores compare from day to day. Make your own playlist to change anything."); box.append(f); }
    plan.replaceChildren(box); // da-v2 board 22: plain background, no stripes or name watermark (stage-bg-v1 removed)

    // bottom row, the same parts as a drill's
    const who = el("div", "es-ml-who"), facts = el("div", "es-ml-facts");
    const rounds = p.items.reduce((a, i) => a + i.rounds, 0), runs = runsOf(p.id), best = runs.length ? Math.max(...runs.map((r) => r.total || 0)) : 0;
    if (p.ro) who.append(el("h1", "", p.name)); // warmup-v1
    else if (editing) {
      const name = el("input", "es-ml-name es-pl-name");
      name.value = p.name; name.maxLength = 40; name.spellcheck = false;
      // no-edit-v1: Enter or a click elsewhere saves, Esc cancels; the page is redrawn only after the click has landed
      name.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); endRename(true); } if (e.key === "Escape") endRename(false); });
      who.append(name);
    } else { // no-edit-v1: the name itself is the rename button
      const t = el("button", "es-pl-title"); t.type = "button"; t.dataset.act = "pl"; t.dataset.val = "edit"; t.title = "Rename";
      t.append(el("h1", "", p.name)); t.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 24 24" aria-hidden="true">${TOOL.edit}</svg>`);
      who.append(t);
    }
    facts.classList.add("es-pl-facts");
    facts.append(el("span", "", [plural(p.items.length, "drill"), plural(rounds, "round"), `about ${minutes(p)} min`, ...(runs.length ? [`last one ${ago(runs[0].at)}`] : [])].join(" · ")));
    if (best) { const b = el("span", "best"); b.append(el("span", "", "Best"), el("b", "", fmt(best))); facts.append(b); }
    who.append(facts);
    const tools = el("div", "es-pl-tools"); // da-v2 board 22: right of the name, not under it
    if (!p.ro) tools.append(lb("es-pl-ghost", "Share code", "share"), lb("es-pl-ghost is-del", "Delete", "del"));
    const act = el("div", "es-ml-act");
    const o = optsOf(p);
    if (live && live.phase === "paused" && live.pid === p.id && !editing) { // layout-v1: paused controls live in the bottom row, nothing floats
      act.classList.add("es-pl-paused");
      const q = cur(), txt = el("div", "es-pl-at");
      txt.append(el("small", "", `Paused · drill ${live.i + 1} of ${live.queue.length}`), el("b", "", q?.name || ""));
      act.append(txt, lb("es-pl-ghost", "Stop", "pstop"), lb("es-pl-ghost", "Skip drill", "pskip"), lb("es-pl-ghost", "Finish", "pfinish"), lb("es-ml-go", "Resume", "presume"));
      foot.replaceChildren(who, act); return;
    }
    if (!p.ro) act.append(flag("auto", "Auto next", o.auto, "The next drill starts 5 s after each round"), flag("shuffle", "Shuffle", o.shuffle, "Play the drills in a random order"));
    { const go = el("button", "es-ml-go", p.ro ? "Start warm-up" : "Start playlist"); go.dataset.act = "start"; go.disabled = !p.items.some((it) => drillOf(it.code)); act.append(go); }
    foot.replaceChildren(who, ...(tools.childElementCount ? [tools] : []), act);
  }

  // Buttons in the bottom row land here (match-lobby act "pl").
  function act(val, b) {
    if (val === "presume") { paused(false); live.phase = "launch"; saveLive(); repaint(); return; }
    if (val === "pskip") { paused(false); live.results[live.i].skipped = true; next(true); repaint(); return; }
    if (val === "pfinish") { paused(false); finish(); return; }
    if (val === "pstop") { stop(); repaint(); return; }
    const p = current(); if (!p) return;
    if (p.ro && val !== "start") return; // warmup-v1: nothing on it can be changed
    if (val === "edit") { editing = true; repaint(); const n = document.querySelector(".es-pl-name"); n?.focus(); n?.select(); return; } // no-edit-v1: "edit" = rename the playlist
    if (val === "done") { document.querySelector(".es-pl-name")?.dispatchEvent(new Event("change")); editing = picking = false; repaint(); return; }
    if (val === "auto" || val === "shuffle") { setOpt(p, val, !optsOf(p)[val]); repaint(); return; }
    if (val === "share") { shareCode(p, b.querySelector(".tip") || b); return; } // playlist-share-v1
    if (val === "del") {
      const tip = b.querySelector(".tip") || b;
      if (!b.dataset.sure) { b.dataset.sure = "1"; b.classList.add("is-sure"); say(tip, "Click again to delete", 2500, () => { delete b.dataset.sure; b.classList.remove("is-sure"); }); return; }
      saveMine(mine().filter((x) => x.id !== p.id)); choose(all()[0]?.id || ""); repaint(); return;
    }
  }
  function say(tip, txt, ms = 1400, after) { if (!tip) return; const old = tip.dataset.txt || tip.textContent; tip.dataset.txt = old; tip.textContent = txt; tip.style.visibility = "visible"; setTimeout(() => { tip.textContent = old; tip.style.visibility = ""; after?.(); }, ms); }

  // map-rows-v1: the row thumbnail is the drill's flat map (the lobby's own drawing), cached per drill
  const mapCache = new Map(); // code -> { svg: string, bots: number } | null
  function mapThumb(d) {
    const box = el("div", "th mm");
    const put = (m) => { if (m) { box.innerHTML = m.svg; box.dataset.bots = m.bots; } else if (d?.src) { box.classList.remove("mm"); box.style.backgroundImage = `url("${d.src}")`; } };
    if (!d) return box;
    if (mapCache.has(d.code)) { put(mapCache.get(d.code)); return box; }
    L()?.plan?.(d.code, 360, 200, false).then((svg) => {
      const m = svg ? (svg.setAttribute("preserveAspectRatio", "xMidYMid slice"), { svg: svg.outerHTML, bots: svg.querySelectorAll("circle").length }) : null;
      mapCache.set(d.code, m);
      document.querySelectorAll(`.es-plx .th.mm[data-code="${CSS.escape(d.code)}"]`).forEach((b) => { b.innerHTML = m ? m.svg : ""; if (!m && d.src) { b.classList.remove("mm"); b.style.backgroundImage = `url("${d.src}")`; } });
      document.querySelectorAll(`.es-plx .bots[data-code="${CSS.escape(d.code)}"] b`).forEach((b) => { b.textContent = m ? String(m.bots) : "–"; });
    }).catch(() => mapCache.set(d.code, null));
    box.dataset.code = d.code;
    return box;
  }
  const col = (cls, val, label, code) => { const c = el("div", `col ${cls}`); if (code) c.dataset.code = code; c.append(el("b", "", val), el("span", "", label)); return c; };

  let dragFrom = -1;
  // playlist-gun-v1 (16 Dec 2026, user: pick the loadout that goes with each drill): the drill's own start weapons, the same
  // save as the lobby's Weapon button, so a change here is also the drill's loadout when played on its own.
  const gunWait = new Set();
  let gunPan = null;
  const closeGuns = () => { gunPan?.remove(); gunPan = null; };
  function gunCell(code, ro) {
    const info = code ? L()?.guns?.(code) : null;
    if (info instanceof Promise) { if (!gunWait.has(code)) { gunWait.add(code); info.finally(() => { gunWait.delete(code); repaint(); }); } return el("span", "cell es-pl-gun none"); }
    if (!info) return el("span", "cell es-pl-gun none");
    const c = el("div", "cell es-pl-gun"), i = el("i", "gi"), b = bt("box", undefined, () => openGuns(code, b));
    i.style.backgroundImage = info.pic(info.first);
    b.append(i, el("b", "v", info.name(info.first)));
    b.disabled = ro || !info.buy;
    if (!b.disabled) { b.append(el("i", "chev", "▾")); b.setAttribute("aria-haspopup", "true"); b.title = "Start weapon"; }
    c.append(el("span", "lbl", "Weapon"), b, el("small", "", info.rest ? `+ ${info.name(info.rest)}` : info.buy ? "Same as the lobby" : "Set by the drill"));
    return c;
  }
  function openGuns(code, anchor) {
    const was = gunPan?.dataset.code === code; closeGuns(); if (was) return;
    const root = L()?.root(), pan = root && L().gunMenu(code, () => { closeGuns(); repaint(); });
    if (!pan) return;
    pan.dataset.code = code; pan.classList.add("es-pl-guns"); gunPan = pan; root.append(pan);
    const rr = root.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), w = pan.offsetWidth, h = pan.offsetHeight;
    pan.style.left = `${Math.max(8, Math.min(ar.left - rr.left, rr.width - w - 8))}px`;
    pan.style.top = `${ar.bottom - rr.top + h + 6 <= rr.height ? ar.bottom - rr.top + 6 : Math.max(8, ar.top - rr.top - h - 6)}px`;
    const off = (e) => {
      if (e.type === "keydown" ? e.key !== "Escape" : gunPan?.contains(e.target) || anchor.contains(e.target)) return;
      closeGuns(); document.removeEventListener("pointerdown", off, true); document.removeEventListener("keydown", off, true);
    };
    setTimeout(() => { document.addEventListener("pointerdown", off, true); document.addEventListener("keydown", off, true); }, 0);
  }

  function row(p, it, i) {
    const d = drillOf(it.code), r = el("div", `row${d ? "" : " gone"}`);
    const nm = el("div", "nm");
    nm.append(el("b", "", d ? d.name : "Missing drill"), el("small", "", d ? [d.map, d.type].filter(Boolean).join(" · ") : it.code));
    if (p.ro) { // warmup-v1: this drill in your last warm-up and your best one
      const runs = runsOf(p.id), at = (run) => run.items.find((x) => x.code === it.code), last = runs[0] && at(runs[0]);
      const vals = runs.map(at).filter(Boolean).map(bestScore).filter((v) => v != null), timed = !!last?.timed;
      if (last && vals.length) { const l = el("span", "wu"); l.append("Last warm-up ", el("b", "", fmt(bestScore(last), timed)), " · best ", el("b", "best", fmt(timed ? Math.min(...vals) : Math.max(...vals), timed))); nm.append(l); }
    }
    // no-edit-v1: every row is always editable: drag the grip to move, - / + rounds, Play, remove
    const grip = el("span", "grip", "⋮⋮");
    grip.title = "Drag to move";
    r.append(grip, el("span", "n", String(i + 1)), mapThumb(d), nm);
    const setR = (n) => { edit(p.id, (pp) => { pp.items[i].rounds = Math.max(1, Math.min(9, pp.items[i].rounds + n)); }); repaint(); };
    const less = bt("", "−", () => setR(-1)), more = bt("", "+", () => setR(1));
    less.setAttribute("aria-label", "Fewer rounds"); more.setAttribute("aria-label", "More rounds");
    less.disabled = it.rounds <= 1; more.disabled = it.rounds >= 9;
    const stepper = cell("step", "Rounds", el("b", "v", plural(it.rounds, "round")), less, more);
    const rm = bt("rm", "✕", () => { edit(p.id, (pp) => pp.items.splice(i, 1)); repaint(); });
    rm.setAttribute("aria-label", "Remove");
    const code = d ? (d.codes.includes(it.code) ? it.code : d.code) : "";
    const go = d ? bt("play1", "▶ Play", () => playOne(d.code, it.secs)) : el("span"); // play-one-v1
    if (d) { go.title = "Play only this drill"; go.setAttribute("aria-label", `Play only ${d.name}`); }
    const len = lenCell(p, i, d ? d.code : "");
    r.append(rankCell(code), gunCell(code, p.ro), len, stepper, go, rm); // rank-v2, playlist-gun-v1, playlist-length-v1
    if (p.ro) { // warmup-v1: shown, not changeable
      r.classList.add("ro");
      grip.style.visibility = rm.style.visibility = "hidden";
      for (const b of [less, more, ...len.querySelectorAll("button")]) b.disabled = true;
      return r;
    }
    r.draggable = true;
    r.addEventListener("dragstart", (e) => { dragFrom = i; r.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; });
    r.addEventListener("dragend", () => { r.classList.remove("dragging"); dragFrom = -1; });
    r.addEventListener("dragover", (e) => { if (dragFrom < 0) return; e.preventDefault(); r.classList.add("over"); });
    r.addEventListener("dragleave", () => r.classList.remove("over"));
    r.addEventListener("drop", (e) => { e.preventDefault(); const from = dragFrom; if (from < 0 || from === i) return; edit(p.id, (pp) => { const [m] = pp.items.splice(from, 1); pp.items.splice(i, 0, m); }); repaint(); });
    return r;
  }

  // map-first-v1: adding drills = pick a map tile, then click that map's drill cards (each click adds one)
  let pickMap = "";
  function picker(p) {
    const box = el("div", "pick mapfirst"), bar = el("div", "pbar"), body = el("div", "pbody");
    const all = drills(), count = (code) => p.items.filter((i) => i.code === code).length;
    const crumb = el("div", "crumb");
    const home = bt(pickMap ? "" : "on", "All maps", () => { pickMap = ""; repaint(); });
    crumb.append(home);
    if (pickMap) crumb.append(el("span", "sep", "›"), el("b", "", pickMap));
    bar.append(crumb);
    if (p.items.length) bar.append(bt("pdone", "Done", () => { picking = false; pickMap = ""; repaint(); }));
    if (!pickMap) {
      const maps = [];
      for (const d of all) if (d.map && !maps.includes(d.map)) maps.push(d.map);
      const g = el("div", "maps");
      for (const m of maps) {
        const ds = all.filter((d) => d.map === m), have = p.items.filter((i) => ds.some((d) => d.code === i.code)).length;
        const t = bt("map", undefined, () => { pickMap = m; repaint(); document.querySelector(".es-plx")?.scrollTo(0, 0); });
        const cov = ds.find((d) => d.src); if (cov) t.style.backgroundImage = `url("${cov.src}")`;
        const tx = el("div", "mt"); tx.append(el("b", "", m), el("small", "", plural(ds.length, "drill") + (have ? ` · ${have} in playlist` : "")));
        t.append(tx); g.append(t);
      }
      if (!maps.length) g.append(el("p", "none", "No drills yet."));
      body.append(g);
    } else {
      const g = el("div", "cards");
      for (const d of all.filter((x) => x.map === pickMap)) {
        const n = count(d.code);
        // toggle-v1 (user: clicked Add 10 times by mistake, no way back): a card is in or out; click again = take it out. Rounds are set on the row (- / +).
        const c = bt(`card${n ? " in" : ""}`, undefined, () => { edit(p.id, (pp) => { if (n) pp.items = pp.items.filter((i) => i.code !== d.code); else pp.items.push({ code: d.code, rounds: 1 }); }); repaint(); });
        const info = el("div", "info"), nm = el("div");
        nm.append(el("b", "", d.name), el("small", "", [d.type].filter(Boolean).join(" · ")));
        const tag = el("span", "tag");
        if (n) tag.append(el("span", "on", n > 1 ? `✓ Added ×${n}` : "✓ Added"), el("span", "off", "✕ Remove")); else tag.textContent = "+ Add";
        info.append(nm, tag);
        c.title = n ? `Take ${d.name} out of the playlist` : `Add ${d.name}`;
        c.append(mapThumb(d), info); g.append(c);
      }
      body.append(g);
    }
    box.append(bar, body);
    return box;
  }
  // playlist-share-v1 (5 Dec 2026): Share = a short code (PL-XXXXXXXX) from the workshop service, with your own drills inside,
  // so anyone can play the whole playlist. Same playlist = same code (remembered here, no request). Signed out: the old
  // long PL1 code (official + Community drills only). Import: either code; drills you don't have are downloaded.
  const WS = () => window.__aimDesktop?.workshop;
  const REOPEN = "es-playlist-reopen-v1";
  { // after an import reload: open the Playlists map on the imported playlist once the lobby is ready
    let id = null; try { id = sessionStorage.getItem(REOPEN); sessionStorage.removeItem(REOPEN); } catch {}
    if (id) { let n = 0; const t = setInterval(() => { if (L()?.ready?.()) { clearInterval(t); open(id); } else if (++n > 150) clearInterval(t); }, 200); }
  }
  const errText = (e) => String(e?.message || e || "").replace(/^Error invoking remote method '[^']+': (Error: )?/, "");
  const codeOf = (it) => { const d = drillOf(it.code); return d ? (d.codes.includes(it.code) ? it.code : d.code) : it.code; };
  const copy = (txt) => (navigator.clipboard ? navigator.clipboard.writeText(txt).then(() => true, () => false) : Promise.resolve(false));
  async function shareCode(p, tip) {
    const items = p.items.map((it) => { const code = codeOf(it), st = RK()?.cards?.get(code); return { code, rounds: it.rounds, ...(st && st.eligible && st.rank ? { rank: st.rank } : {}) }; });
    const sig = JSON.stringify([p.name, items]);
    if (p.shared && p.shared.sig === sig) { say(tip, (await copy(p.shared.code)) ? `Copied ${p.shared.code}` : "Copy failed", 2500); return; }
    if (!WS()?.sharePlaylist) { say(tip, (await copy(enc(p))) ? "Copied" : "Copy failed"); return; }
    say(tip, "Sharing…", 15000);
    try {
      const r = await WS().sharePlaylist({ name: p.name, items });
      edit(p.id, (pp) => { pp.shared = { sig, code: r.code }; });
      say(tip, (await copy(r.code)) ? `Copied ${r.code}` : "Copy failed", 3000);
    } catch (e) {
      const m = errText(e);
      if (/sign in/i.test(m)) say(tip, (await copy(enc(p))) ? "Copied long code · sign in to Discord for a short code with your own drills" : "Copy failed", 4500);
      else say(tip, m || "Could not share", 4500);
    }
  }
  async function applyRanks(items) {
    for (const it of items) if (it.rank) await fetch(`/api/local/enemy-rank?code=${encodeURIComponent(it.code)}&set=${encodeURIComponent(it.rank)}`, { headers: { "X-Aim-Local": "1" }, cache: "no-store" }).catch(() => {});
  }
  function importBox() {
    const box = el("div", "imp"), inp = el("input"), msg = el("small");
    inp.placeholder = "Paste a playlist code and press Enter"; inp.spellcheck = false; inp.setAttribute("aria-label", "Playlist code");
    let busy = false;
    inp.addEventListener("keydown", async (e) => {
      e.stopPropagation();
      if (e.key !== "Enter" || busy) return;
      const v = inp.value.trim(); if (!v) return;
      let got = null;
      const missing = [];
      if (/^PL-?[2-9A-HJKMNP-Z]{8}$/i.test(v)) {
        if (!WS()?.getPlaylist) { msg.textContent = "This version can't read short codes."; return; }
        busy = true; inp.disabled = true; msg.textContent = "Getting the playlist and its drills…";
        try {
          const r = await WS().getPlaylist(v);
          got = { name: String(r.name || "Shared playlist").slice(0, 40), items: r.items.map((i) => ({ code: i.code, rounds: Math.max(1, Math.min(9, i.rounds | 0 || 1)) })) };
          missing.push(...(r.missing || []));
          await applyRanks(r.items);
        } catch (err) { msg.textContent = errText(err) || "This playlist could not be read."; }
        busy = false; inp.disabled = false;
        if (!got) return;
      } else {
        got = dec(v);
        if (!got || !got.items.length) { msg.textContent = "That is not a playlist code."; return; }
        // Community drills you don't have yet are downloaded (official ones are always there)
        if (WS()?.download) {
          busy = true; msg.textContent = "Getting the drills…";
          for (const it of got.items) if (!drillOf(it.code)) await WS().download(it.code, true).catch(() => missing.push(it.code));
          busy = false;
        }
      }
      window.dispatchEvent(new CustomEvent("aim-downloads-changed"));
      let p = current();
      if (!p || p.ro || p.items.length) { const list = mine(); p = { id: uid(), name: got.name, items: got.items, opts: { auto: true }, made: Date.now() }; list.push(p); saveMine(list); choose(p.id); }
      else edit(p.id, (pp) => { pp.items = got.items; if (/^Playlist \d+$/.test(pp.name)) pp.name = got.name; });
      inp.value = "";
      editing = picking = false;
      if (missing.length) console.warn("Playlist: drills not found", missing);
      // The lobby lists the game's own drill cards, which the game only reads when the page loads: after new downloads,
      // reload once and come back to this playlist.
      if (got.items.some((it) => !drillOf(it.code) && !missing.includes(it.code))) {
        msg.textContent = "Adding the drills to My scenarios…";
        try { sessionStorage.setItem(REOPEN, p.id); } catch {}
        location.reload();
        return;
      }
      repaint();
    });
    const lbl = el("label", "es-pl-imp"); lbl.append(el("span", "lbl", "Got a code from a friend?"), inp, el("small", "", "The playlist and its drills are added to My scenarios."), msg);
    lbl.addEventListener("click", (e) => e.stopPropagation());
    return lbl;
  }

  // "Add to playlist" from a drill's tools row: a small menu by the button (da-v2-lobby board 25: one row per playlist,
  // + Add / ✓ In it / ✓ Added, a new playlist with this drill, and a toast).
  function add(code, anchor) {
    document.querySelector(".es-pl-menu")?.remove();
    const root = L()?.root(); if (!root) return;
    const m = el("div", "es-pl-menu"), r = anchor.getBoundingClientRect(), rr = root.getBoundingClientRect();
    m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Add to playlist");
    m.style.left = `${Math.max(8, Math.min(r.left - rr.left - 120, rr.width - 390))}px`; m.style.top = `${r.bottom - rr.top + 6}px`;
    const toast = (p) => {
      document.querySelector(".es-pl-toast")?.remove();
      const t = el("div", "es-pl-toast", `✓ Added to ${p.name}`); t.setAttribute("role", "status");
      root.append(t); setTimeout(() => t.remove(), 1800);
    };
    const paint = (added) => {
      const list = el("div", "list");
      m.replaceChildren(el("h3", "", "Add to playlist"), list);
      for (const p of mine()) {
        const has = p.items.some((i) => i.code === code), n = p.items.length;
        const row = bt(`row${has ? " has" : ""}`, undefined, () => { if (has) return; edit(p.id, (pp) => pp.items.push({ code, rounds: 1 })); paint(p.id); toast(p); });
        const nm = el("span", "nm"); nm.append(el("b", "", p.name), el("small", "", `${n} drill${n === 1 ? "" : "s"}`));
        row.append(nm, el("i", "", has ? (added === p.id ? "✓ Added" : "✓ In it") : "+ Add"));
        if (has) row.setAttribute("aria-disabled", "true");
        list.append(row);
      }
      m.append(bt("new", "+ New playlist with this drill", () => { const list = mine(), p = { id: uid(), name: `Playlist ${list.length + 1}`, items: [{ code, rounds: 1 }], opts: { auto: true }, made: Date.now() }; list.push(p); saveMine(list); paint(p.id); toast(p); }));
    };
    paint("");
    root.append(m);
    const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener("pointerdown", off, true); } };
    setTimeout(() => document.addEventListener("pointerdown", off, true), 0);
  }

  // The run's results, in the stage.
  // warmup-v1: one drill's best score of a run, and "+12 vs last warm-up" against the same drill in the run before
  const bestScore = (it) => { const v = it.scores.filter((x) => x != null); return v.length ? (it.timed ? Math.min(...v) : Math.max(...v)) : null; };
  function lastDelta(prev, it, now) {
    const was = prev && prev.items.find((x) => x.code === it.code), then = was ? bestScore(was) : null;
    if (now == null || then == null) return "";
    const d = it.timed ? then - now : now - then;
    return `${d > 0 ? "+" : d < 0 ? "−" : "±"}${it.timed ? Math.abs(d).toFixed(2) + "s" : fmt(Math.abs(d))} vs last warm-up`;
  }
  function results(p, run, box, foot) {
    const before = runsOf(p.id).filter((r) => r.at < run.at), prev = before[0];
    const list = el("div", "list");
    run.items.forEach((it, i) => {
      const vals = it.scores.filter((v) => v != null);
      const top1 = vals.length ? (it.timed ? Math.min(...vals) : Math.max(...vals)) : null;
      const dv = top1 != null && it.prior != null ? (it.timed ? it.prior - top1 : top1 - it.prior) : null;
      const r = el("div", "row is-res");
      const vsLast = p.ro ? lastDelta(prev, it, top1) : ""; // warmup-v1
      const nm = el("div"); nm.append(el("b", "", it.name), el("small", "", it.skipped ? "skipped" : [it.sub, vals.length > 1 ? `best of ${vals.length}` : "", it.acc != null ? `${Math.round(it.acc)}% accuracy` : "", vsLast].filter(Boolean).join(" · ")));
      r.append(el("span", "n", String(i + 1)), pic("th", it.src), nm, el("span", "s", fmt(top1, it.timed)),
        el("span", `d ${dv == null ? "" : dv > 0 ? "up" : dv < 0 ? "dn" : ""}`, dv == null ? (it.prior == null && top1 != null ? "first score" : "") : dv > 0 ? "new best" : dv === 0 ? "= best" : "−" + (it.timed ? Math.abs(dv).toFixed(2) + "s" : fmt(Math.abs(dv))) + " off best"));
      list.append(r);
    });
    box.append(list);
    const who = el("div", "es-ml-who"), facts = el("div", "es-ml-facts");
    const diff = prev ? run.total - prev.total : null;
    who.append(el("h1", "", `${run.name} done`));
    if (p.ro) { // warmup-v1: how many drills went better than last time
      const better = run.items.filter((it) => /^\+/.test(lastDelta(prev, it, bestScore(it)))).length;
      facts.append(el("span", prev && better * 2 >= run.items.length ? "up" : prev ? "dn" : "", prev ? `${better} of ${run.items.length} better than last warm-up` : "First warm-up"));
    } else {
    const tot = el("span", "best"); tot.append(el("span", "", "Total"), el("b", "", fmt(run.total)));
    facts.append(tot);
    if (diff != null) facts.append(el("span", diff >= 0 ? "up" : "dn", `${diff >= 0 ? "+" : "−"}${fmt(Math.abs(diff))} vs last time`));
    }
    facts.append(el("span", "", `${Math.floor(run.secs / 60)}:${String(run.secs % 60).padStart(2, "0")} played`));
    who.append(facts);
    const act = el("div", "es-ml-act");
    const back = bt("es-ml-flag es-pl-back", undefined, () => { showRun = ""; repaint(); });
    back.append(el("b", "", "Back"), el("small", "", "Playlist"));
    const go = el("button", "es-ml-go", "Play again"); go.type = "button"; go.dataset.act = "start";
    act.append(back, go);
    foot.replaceChildren(who, act);
  }

  // play-one-v1: play a single drill from a playlist, like from its map. A paused playlist run waits ("solo") and is still there afterwards.
  function playOne(code, secs) {
    if (live && live.phase === "paused") { live.phase = "solo"; live.soloAt = Date.now(); live.soloBegan = false; shownPause = false; saveLive(); }
    else if (live) return; // a run is going: its own buttons drive it
    else soloAt = Date.now();
    swapBusy = true; // playlist-length-v1: this row's length for this one round; put back once the lobby shows again
    useLength(code, secs || 0).finally(() => { swapBusy = false; L()?.start(code); });
  }
  let soloAt = 0; // a ▶ Play without a playlist run: keep its length until that round is over
  function play() { const p = current(); if (p) { showRun = ""; start(p.id); } }
  function open(id) { if (id) choose(id); L()?.showPlaylists(); }

  // =========================================================== Playing a playlist
  let live = get(LIVE, null, sessionStorage);
  const saveLive = () => put(LIVE, live, sessionStorage);
  const cur = () => live && live.queue[live.i];

  function start(pid) {
    const p = find(pid); if (!p) return;
    const o = optsOf(p);
    const queue = p.items.map((it) => ({ ...it, d: drillOf(it.code) })).filter((x) => x.d)
      .map((x) => ({ code: x.d.codes.includes(x.code) ? x.code : x.d.code, codes: x.d.codes, name: x.d.name, src: x.d.src || "", sub: [x.d.map, x.d.type].filter(Boolean).join(" · "), rounds: x.rounds, timed: isTimed(x.d), lcode: x.d.code, secs: x.secs || 0 }));
    if (o.shuffle) for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; }
    if (!queue.length) return;
    live = { pid, name: p.name, opts: o, queue, i: 0, r: 0, startedAt: Date.now(), phase: "launch", tries: 0,
      results: queue.map((x) => ({ code: x.code, name: x.name, src: x.src, sub: x.sub, timed: x.timed, prior: bestOf(x.codes, x.timed), scores: [], acc: [] })) };
    saveLive();
    tick();
  }
  function stop() { live = null; saveLive(); hideCard(); paused(false); }

  const overlay = () => document.querySelector(".al-result-overlay");
  const training = () => document.body.classList.contains("al-training-active");
  const newest = () => allRuns().reduce((m, r) => Math.max(m, r.createdAt || 0), 0);

  function launch() {
    const q = cur();
    if (!L()?.ready()) return;
    // playlist-length-v1: this row's round length (or the lobby's own) before Start
    if (swapBusy) return;
    const want = q.secs ? q.lcode + ":" + q.secs : "";
    if (live.lenSet !== want) { swapBusy = true; useLength(q.lcode, q.secs).then(() => { if (live) { live.lenSet = want; saveLive(); } }).finally(() => { swapBusy = false; }); return; }
    live.seen = newest();
    if (L().start(q.code)) { live.phase = "playing"; live.began = false; live.launchedAt = Date.now(); live.tries = 0; live.waitRun = 0; saveLive(); return; }
    if (++live.tries > 10) { live.results[live.i].skipped = true; next(true); }
  }

  function record() {
    const q = cur(), res = live.results[live.i];
    const run = allRuns().filter((r) => q.codes.includes(r.shareCode) && (r.createdAt || 0) > (live.seen || 0)).sort((a, b) => b.createdAt - a.createdAt)[0];
    if (!run && Date.now() - (live.waitRun || (live.waitRun = Date.now())) < 2500) return false; // the run is saved a moment after the screen shows
    res.scores.push(run ? valueOf(run, q.timed) : null);
    if (run && Number.isFinite(run.accuracy) && run.shots) res.acc.push(run.accuracy); // percent
    live.seen = run ? run.createdAt : live.seen;
    live.r++; live.waitRun = 0;
    return true;
  }

  // What comes after this result: "again" (same drill), "next" or "done".
  const plan = () => (live.r < cur().rounds ? "again" : live.i + 1 < live.queue.length ? "next" : "done");

  function next(fromLobby) {
    live.i++; live.r = 0; live.lenSet = null;
    if (live.i >= live.queue.length) { finish(); return; }
    live.phase = fromLobby ? "launch" : "to-lobby"; saveLive();
  }

  function cont(how) { // Space / ring / timer on the card
    hideCard();
    const ov = overlay(), what = how || plan();
    if (what === "again") { live.phase = "playing"; live.began = true; live.seen = newest(); saveLive(); ov?.querySelector(".al-primary-btn")?.click(); return; }
    ov?.querySelector(".al-secondary-btn")?.click();
    if (what === "done") { finish(); return; }
    next(false);
  }

  function finish() {
    const secs = Math.round((Date.now() - live.startedAt) / 1000);
    const items = live.results.map((r) => ({ code: r.code, name: r.name, src: r.src, sub: r.sub, timed: r.timed, prior: r.prior, scores: r.scores, skipped: !!r.skipped, acc: r.acc.length ? r.acc.reduce((a, b) => a + b, 0) / r.acc.length : null }));
    const total = items.filter((r) => !r.timed).reduce((a, r) => a + r.scores.reduce((s, v) => s + (v || 0), 0), 0);
    const run = { id: uid(), pid: live.pid, name: live.name, at: Date.now(), secs, total, items };
    const all = get(RUNS, []); all.unshift(run); put(RUNS, all.slice(0, 200));
    live = { phase: "summary", run: run.id }; saveLive();
  }

  // ---- The card over the game's result screen ----
  let card = null, timer = 0;
  function hideCard() { clearInterval(timer); card?.remove(); card = null; document.body.classList.remove("es-pl-carded"); document.removeEventListener("keydown", cardKeys, true); }
  const retry = () => { live.r--; cont("again"); };
  const hideOnly = () => { hideCard(); live.phase = "card-off"; saveLive(); }; // the game's own buttons still work
  function cardKeys(e) {
    if (!card) return;
    const k = e.code;
    if (k === "Space" || k === "Enter") { e.preventDefault(); e.stopPropagation(); cont(); }
    else if (k === "KeyR") { e.preventDefault(); e.stopPropagation(); retry(); }
    else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); hideCard(); stop(); }
  }
  // da-v2 board 23: a full-width panel at the bottom of the game's result screen. Left: the playlist's drills with a pip
  // per round and their scores, then this round's score; right: the next drill's picture, a 5 s ring and Go now.
  const rankName = (code) => { const rs = RK()?.ranks, st = RK()?.cards?.get(code); const r = st?.eligible && rs?.find((x) => x.id === st.rank); return r && r.id !== "off" ? r.name : ""; };
  const clock = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
  function showCard() {
    hideCard();
    const q = cur(), what = plan(), N = live.queue.length;
    card = el("section"); card.id = "es-pl-card"; card.setAttribute("aria-label", "Playlist");
    const lft = el("div", "l"), head = el("div", "hd");
    head.append(el("span", "k", "Playlist"), el("b", "", live.name), el("span", "pr", what === "again" ? `Drill ${live.i + 1} of ${N} · round ${live.r} of ${q.rounds}` : `Drill ${live.i + 1} of ${N} done`));
    const ol = el("ol", "q");
    live.queue.forEach((x, i) => {
      const r = live.results[i], now = i === live.i, played = r.scores.length;
      const state = i < live.i ? (r.skipped ? "Skipped" : "Done") : now ? (what === "again" ? `Round ${live.r} of ${x.rounds}` : "Done") : i === live.i + 1 && what === "next" ? "Next" : "Waiting";
      const li = el("li", now ? "c" : i < live.i ? "d" : i > live.i + 1 ? "w far" : "w"), top = el("span", "t"), pips = el("span", "pp");
      top.append(el("b", "", x.name), el("span", "st", state));
      for (let k = 0; k < x.rounds; k++) pips.append(el("i", k < played ? "on" : ""));
      li.append(top, pips); li.title = played ? r.scores.map((n) => fmt(n, x.timed)).join(" · ") : `${x.rounds} round${x.rounds > 1 ? "s" : ""}${x.secs ? ` · ${x.secs} s` : ""}`;
      ol.append(li);
    });
    // board 23, compact (user: the panel hid the game's result screen): one strip, the game's own score stays visible above
    head.append(el("span", "tm", `Playlist time ${clock(Date.now() - live.startedAt)}`));
    const keys = el("span", "keys"), key = (k, t, fn) => { const b = bt("", undefined, fn); b.append(el("kbd", "", k), document.createTextNode(t)); return b; };
    keys.append(key("R", "retry", retry), key("Esc", "stop playlist", () => { hideCard(); stop(); }), bt("hide", "Hide", hideOnly));
    head.append(keys);
    lft.append(head, ol);

    const R = el("div", "nx"), n = what === "again" ? q : what === "next" ? live.queue[live.i + 1] : null;
    if (n) R.append(pic("art", n.src));
    const txt = el("div", "tx");
    if (n) {
      const rk = rankName(n.lcode);
      txt.append(el("span", "k", what === "again" ? `Again · round ${live.r + 1} of ${q.rounds}` : `Next · ${live.i + 2} of ${N}`), el("b", "", n.name), el("span", "", [n.sub, n.secs ? `${n.secs} s` : "", rk ? `enemy rank ${rk}` : ""].filter(Boolean).join(" · ")));
    } else txt.append(el("span", "k", `Finished · ${N} drill${N > 1 ? "s" : ""}`), el("b", "", "Results"), el("span", "", "Your scores open on the Playlists page"));
    const go = el("div", "go"), ring = bt("ring", undefined, () => cont());
    ring.setAttribute("aria-label", "Go now");
    ring.innerHTML = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="rgba(11,13,17,.7)" stroke="rgba(255,255,255,.15)" stroke-width="10"/><circle class="arc" cx="60" cy="60" r="52" fill="none" stroke="#ff4655" stroke-width="10" stroke-dasharray="326.7" stroke-dashoffset="0"/></svg><b></b>`;
    const now2 = bt("gonow", undefined, () => cont()); now2.append("Go now", el("kbd", "", "Space"));
    go.append(ring, now2);
    R.append(txt, go);
    card.append(lft, R);
    document.body.append(card); document.body.classList.add("es-pl-carded"); // the strip takes the place of Back to training / Play again
    document.addEventListener("keydown", cardKeys, true);
    const span = ring.querySelector("b"), arc = ring.querySelector(".arc");
    if (!live.opts.auto) { span.textContent = "▶"; return; }
    let t = 5; span.textContent = t;
    requestAnimationFrame(() => requestAnimationFrame(() => { arc.style.transition = "stroke-dashoffset 5s linear"; arc.style.strokeDashoffset = "326.7"; }));
    timer = setInterval(() => { t--; span.textContent = Math.max(0, t); if (t <= 0) { clearInterval(timer); cont(); } }, 1000);
  }

  // ---- In the lobby: paused bar; the results open on the Playlists map ----
  let shownPause = false; // layout-v1: the paused controls are drawn by stage() in the bottom row
  function paused(on) {
    if (!on) { shownPause = false; return; }
    if (shownPause) return;
    shownPause = true;
    choose(live.pid); editing = picking = false; showRun = "";
    L()?.showPlaylists();
  }
  function summary(id) {
    if (!L()?.ready()) return false;
    const run = get(RUNS, []).find((r) => r.id === id);
    if (run) { choose(run.pid); editing = picking = false; showRun = run.id; L().showPlaylists(); }
    return true;
  }

  // ---- The loop (only while a playlist is running) ----
  function tick() {
    if (!live) return;
    const ov = overlay(), tr = training(), lobby = L()?.ready();
    switch (live.phase) {
      case "launch": if (lobby) launch(); break;
      case "to-lobby": if (lobby) { live.phase = "launch"; saveLive(); launch(); } break;
      case "playing":
        if (tr && !live.began) { live.began = true; saveLive(); }
        if (ov) { if (record()) { live.phase = "card"; saveLive(); showCard(); } }
        else if (!tr && lobby && live.began) { live.phase = "paused"; saveLive(); } // quit mid-round (Esc > Quit)
        else if (!tr && !live.began && Date.now() - (live.launchedAt || 0) > 20000) { live.phase = "launch"; saveLive(); } // Start did nothing: try again
        break;
      case "card": case "card-off":
        if (!ov) { // the player used the game's own buttons
          hideCard();
          if (tr) { live.phase = "playing"; live.began = true; live.seen = newest(); if (live.r >= cur().rounds) live.r = cur().rounds - 1; saveLive(); }
          else if (lobby) { const w = plan(); if (w === "done") finish(); else if (w === "next") next(true); else { live.phase = "launch"; saveLive(); } }
        } else if (live.phase === "card" && !card) showCard();
        break;
      case "paused": if (tr) { paused(false); live.phase = "playing"; live.began = true; saveLive(); } else if (lobby) { paused(true); if (live.lenSet) { live.lenSet = null; saveLive(); } restoreLength(); } break; // playlist-length-v1: lobby length while paused
      case "solo": // play-one-v1
        if (tr) { if (!live.soloBegan) { live.soloBegan = true; saveLive(); } }
        else if (lobby && !ov && (live.soloBegan || Date.now() - (live.soloAt || 0) > 20000)) { live.phase = "paused"; delete live.soloBegan; saveLive(); }
        break;
      case "summary": if (summary(live.run)) { live = null; saveLive(); } break;
    }
  }
  setInterval(() => {
    if (live) tick();
    // playlist-length-v1: nothing playing and the lobby is up -> the lobby's own round length again
    else if (L()?.ready() && !overlay() && !training() && Date.now() - soloAt > 20000) restoreLength();
  }, 400);
  // Esc while editing: leave Edit (the lobby's own Esc does nothing on the stage).
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !editing || !L()?.isOpen() || e.target.closest?.("input") || document.body.classList.contains("al-training-active")) return;
    e.stopPropagation(); editing = picking = false; repaint();
  }, true);

  window.__aimPlaylist = {
    open, add, start, stop, get live() { return live; },
    lobby: { count: () => all().length + 1 /* warmup-v1: the warm-up is in the list too */, tabs: () => [], rows, importBox, selected: () => current()?.id || "", select: choose, step, create: () => create(), stage, act, play },
  };
})();
