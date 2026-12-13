// volume-mix-v1 (13 Dec 2026): Game and Kills volumes, under the game's Master volume (Settings > Audio). The game's
// audio class (OkAdunfX.js, tools/patch-volume-mix.cjs) sends kill / ace sounds, skin kill sounds and finishers and hit
// confirms to the Kills bus, everything else to the Game bus, at the levels in window.__aimVolumeMix. Saved in
// localStorage aim-volume-mix-v1 as { game, kills } from 0 to 1; nothing saved = 100 %, the sound as before.
(() => {
  if (window.__aimVolumeMixUi) return;
  window.__aimVolumeMixUi = true;
  const KEY = "aim-volume-mix-v1";
  const ROWS = [
    ["game", "Game volume", "Shots, bots, footsteps and abilities"],
    ["kills", "Kills volume", "Kill and ace sounds, skin kill sounds and finishers, hit sounds"],
  ];
  // The audio class reads this same object (it only loads it from localStorage when the page has not).
  const mix = (window.__aimVolumeMix ??= (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } })());
  const pct = (k) => (typeof mix[k] === "number" && mix[k] >= 0 && mix[k] <= 1 ? Math.round(mix[k] * 100) : 100);
  function set(k, value) {
    const n = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
    if (n === 100) delete mix[k]; else mix[k] = n / 100;
    try { if (Object.keys(mix).length) localStorage.setItem(KEY, JSON.stringify(mix)); else localStorage.removeItem(KEY); } catch {}
    return n;
  }
  // volume-mix-play-v1: a Play button per row, at Master volume x that row's level (the game's audio isn't running in
  // Settings). Game plays a Vandal shot; Kills plays the default kill sounds 1 to 5 in turn (5 = ace).
  const SAMPLES = { game: ["/aim-audio/default-weapons/vandal.ogg"], kills: [1, 2, 3, 4, 5].map((n) => `/media/default-kills/kill${n}.mp3`) };
  let ctx = null, next = { game: 0, kills: 0 };
  const buffers = new Map();
  function master() {
    try { const a = JSON.parse(localStorage.getItem("al-audio-settings-v1") || "{}"); return a.enabled === false ? 0 : typeof a.volume === "number" ? a.volume : 0.7; } catch { return 0.7; }
  }
  async function play(k) {
    ctx ||= new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    const url = SAMPLES[k][next[k]++ % SAMPLES[k].length];
    try {
      if (!buffers.has(url)) buffers.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)));
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = await buffers.get(url);
      gain.gain.value = master() * pct(k) / 100;
      source.connect(gain).connect(ctx.destination);
      source.start();
    } catch (error) { buffers.delete(url); console.warn("Volume mix sample:", error); }
  }
  const css = document.createElement("style");
  css.textContent = ".aim-vm-play{margin-left:10px;padding:5px 10px;font:700 11px var(--es-head,'Bahnschrift',sans-serif);letter-spacing:.05em;text-transform:uppercase;border:1px solid var(--es-line-2,#343b4a);background:var(--es-raised-2,#1e232d);color:var(--es-soft,#d6d9df);cursor:pointer;white-space:nowrap}.aim-vm-play:hover{color:#fff;border-color:var(--es-muted,#9aa1ae)}";
  document.head.append(css);
  // Same markup as the game's Master volume row, so the game's own styles apply.
  function row([k, name, hint]) {
    const box = document.createElement("div");
    box.className = "al-number-field aim-vm";
    box.dataset.mix = k;
    box.innerHTML = `<label><span>${name}</span><b></b></label><small class="al-number-hint">${hint}</small><div><input type="range" min="0" max="100" step="5"><input type="number" min="0" max="100" step="5"><small class="al-number-unit">%</small><button type="button" class="aim-vm-play">▶ Play</button></div>`;
    const [range, number] = box.querySelectorAll("input"), label = box.querySelector("b");
    const show = (n) => { range.value = number.value = n; range.style.setProperty("--fill", `${n}%`); label.textContent = `${n} %`; };
    range.setAttribute("aria-label", name); number.setAttribute("aria-label", name);
    range.addEventListener("input", () => show(set(k, range.value)));
    number.addEventListener("change", () => show(set(k, number.value)));
    const btn = box.querySelector(".aim-vm-play");
    btn.setAttribute("aria-label", `Play a sample at ${name}`);
    btn.addEventListener("click", (e) => { e.stopPropagation(); play(k); });
    show(pct(k));
    return box;
  }
  function scan() {
    const master = document.querySelector('[data-setting="volume"]');
    if (!master || master.nextElementSibling?.classList.contains("aim-vm")) return;
    master.after(...ROWS.map(row));
  }
  let queued = false;
  const watch = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; scan(); }); };
  if (window.__aimWatchPage) window.__aimWatchPage(watch, { childList: true, subtree: true });
  else new MutationObserver(watch).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
