// Startup screen: covers the lobby while it is still half loaded ("Loading…", 0 tasks)
// and lifts once the page has really finished. Steps follow real page state:
// page started, interface in place, training list filled. Never stays longer than
// MAX_MS, and never shows on later in-page navigation (only on a page load).
//
// Look (da-v2-startup, DA v2 board 8): a target in the middle closes in around a red V (lock-on), the
// OPENVAIM wordmark, a 4-step bar with the current step, and a tip. Behind it:
//  - normal start: every map as a slanted strip with its agent and name, one lit at a time
//    (all still in Performance mode, Settings > Video > Smoothness);
//  - coming back with the Studio's Lobby button: the Studio home's wall art, with CREATOR above the step.
// Pictures are the game's own: /aim-maps/<map>.cover.webp, /images/agent-art/, /studio/icons/agents/.
(() => {
  if (window.__aimStartupScreen) return;
  window.__aimStartupScreen = true;
  // creator-loading-v1: the lobby (the app's start page, also reloaded when leaving the Creator) and the Creator
  // page (/studio/) each get this screen while they load. Every other page only gets the cover shown when you
  // open the Creator (window.__aimLoadingCover, below).
  const onLobby = /^\/aim\/?$/.test(location.pathname);
  const onCreator = location.pathname.startsWith("/studio/");
  const MAX_MS = 20000;
  const STABLE_MS = 350;
  const started = performance.now();

  const style = document.createElement("style");
  style.textContent = `
.es-startup{position:fixed;inset:0;z-index:2147483000;overflow:hidden;isolation:isolate;background:#07090d;color:var(--es-text,#f4f5f7);font-family:var(--es-head,"Bahnschrift",sans-serif);transition:opacity .28s ease;cursor:progress}
.es-startup *{box-sizing:border-box}
.es-startup.is-done{opacity:0;pointer-events:none}
/* drill-launch-screen-v1: hand over to the drill's loading screen in the very frame it first draws */
body:has(.al-wkload,.tl-wait) .es-startup.su-launch{display:none}
.es-startup .su-corner{position:absolute;left:56px;top:40px;z-index:6;display:flex;align-items:center;gap:10px;font-size:12px;font-weight:700;letter-spacing:.15em}
.es-startup .su-corner i{width:5px;height:17px;background:var(--es-red,#ff4655);transform:skew(-16deg)}
/* lock-on centre: target, wordmark, step bar, tip */
.es-startup .su-mid{position:absolute;left:50%;top:50%;z-index:5;transform:translate(-50%,-54%);display:flex;flex-direction:column;align-items:center;gap:26px}
.es-startup .su-lock{position:relative;width:260px;height:260px}
.es-startup .su-lock svg{width:100%;height:100%;overflow:visible}
.es-startup .su-ring{transform-origin:150px 150px;animation:su-close 2.2s cubic-bezier(.6,0,.3,1) infinite}
.es-startup .su-ring.b{animation-delay:.18s}.es-startup .su-ring.c{animation-delay:.36s}
.es-startup .su-brk{transform-origin:150px 150px;animation:su-snap 2.2s cubic-bezier(.6,0,.3,1) infinite}
@keyframes su-close{0%{transform:scale(1.5);opacity:0}40%{opacity:.8}70%,100%{transform:scale(1);opacity:.55}}
@keyframes su-snap{0%{transform:scale(1.25)}60%,100%{transform:scale(1)}}
.es-startup .su-word{font-size:56px;font-weight:700;font-stretch:75%;line-height:1;letter-spacing:.04em}
.es-startup .su-word span{color:var(--es-red,#ff4655)}
.es-startup .su-tag{display:flex;align-items:center;gap:10px;margin-bottom:-12px;color:#c9ced6;font-size:13px;font-weight:700;letter-spacing:.18em}
.es-startup .su-tag i{width:4px;height:15px;background:var(--es-red,#ff4655);transform:skew(-16deg)}
.es-startup .su-bar{width:420px;display:flex;flex-direction:column;align-items:center;gap:10px}
.es-startup .su-segs{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.es-startup .su-segs i{position:relative;height:6px;overflow:hidden;background:#ffffff26}
.es-startup .su-segs i.done{background:#f4f5f7}
.es-startup .su-segs i.now:after{content:"";position:absolute;left:0;top:0;bottom:0;background:var(--es-red,#ff4655);animation:su-fill 2.6s linear infinite}
@keyframes su-fill{from{width:0}to{width:100%}}
.es-startup .su-lock-step{font-size:20px;color:#e6e8ec;white-space:nowrap}
.es-startup .su-lock-step small{font-size:inherit;color:var(--es-muted,#9aa1ae)}
.es-startup .su-tip{max-width:520px;margin:6px 0 0;text-align:center;font-size:16px;line-height:1.45;color:#c9ced6}
.es-startup .su-vig{position:absolute;inset:0;z-index:3;pointer-events:none;background:radial-gradient(ellipse 620px 420px at 50% 52%,#07090de6 0%,#07090dbf 45%,#07090d00 100%)}
/* Studio: the Studio home's wall art */
.es-startup.su-studio{background:#08111b}
.es-startup .sw-wall{position:absolute;inset:0;width:100%;height:100%;z-index:0}
/* map strips */
.es-startup .i-strips{position:absolute;left:-140px;top:-40px;bottom:-40px;display:flex;gap:6px}
.es-startup .i-strip{position:relative;width:196px;height:100%;overflow:hidden;transform:skewX(-12deg);filter:brightness(.38) saturate(.55);transition:filter .3s}
.es-startup .i-strip .m{position:absolute;inset:0 -120px;transform:skewX(12deg);background:center/cover no-repeat;transition:opacity .35s}
.es-startup .i-strip .a{position:absolute;left:-60%;right:-60%;bottom:0;height:74%;transform:skewX(12deg);background:center bottom/contain no-repeat;transition:opacity .35s}
.es-startup .i-strip.wait .m,.es-startup .i-strip.wait .a{opacity:0}
.es-startup .i-strip:before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,#07090dbf 0,#07090d00 26%,#07090d00 70%,#07090dcc 100%)}
.es-startup .i-strip b{position:absolute;z-index:2;left:0;right:0;bottom:84px;transform:skewX(12deg);text-align:center;font-size:24px;font-weight:700;font-stretch:75%;letter-spacing:.06em}
.es-startup .i-strip.hi{filter:brightness(1.05) saturate(1.1)}
.es-startup .i-strip.hi:after{content:"";position:absolute;z-index:2;left:0;right:0;bottom:60px;height:5px;background:var(--es-red,#ff4655)}
@media(prefers-reduced-motion:reduce){.es-startup .su-ring,.es-startup .su-brk,.es-startup .su-segs i.now:after{animation:none}}`;
  document.head.append(style);
  const pageStyle = style;

  // Came back with the Studio's Lobby button (studio.js sets this just before leaving).
  let fromStudio = false;
  try { fromStudio = sessionStorage.getItem("aim-from-studio") === "1"; sessionStorage.removeItem("aim-from-studio"); } catch {}
  // drill-launch-screen-v1: the lobby page loaded only to start a drill (Play / Record in the Creator, a review play,
  // a ?pw= drill link). The drill's own loading screen (.al-wkload) follows, so this screen hands over to it as soon
  // as it is up, instead of waiting for the lobby and then showing a second loading screen.
  const fromCreatorPlay = onLobby && /(^|[#&])studio-(play|record)=/.test(location.hash);
  let launching = fromCreatorPlay || (onLobby && /[?&]pw=/.test(location.search));
  try { if (onLobby && sessionStorage.getItem("review-play")) launching = true; } catch {}

  // Each map with the same agent every time (DA v2 board 8).
  const MAPS = [["ascent", "Ascent", "astra"], ["bonsai", "Split", "jett"], ["triad", "Haven", "sage"], ["plummet", "Summit", "sova"], ["jam", "Lotus", "viper"], ["rook", "Corrode", "chamber"], ["duality", "Bind", "raze"], ["juliett", "Sunset", "neon"], ["pitt", "Pearl", "harbor"], ["port", "Icebox", "killjoy"], ["canyon", "Fracture", "breach"]];
  // Small copies cut for the narrow strips (tools/make-loading-thumbs.cjs): about 1 MB instead of 5.
  const cover = (m) => `/local/loading/thumbs/maps/${m}.cover.webp`;
  const art = (a) => `/local/loading/thumbs/agents/${a}.webp`;
  // One at random under the step bar. Only things the app really has: check them again when a feature moves.
  const TIPS = [
    "Tip: Playlists starts with the 5-min warm-up, five 1-minute drills in a row.",
    "Tip: in a drill's lobby, Bot armor gives the bots 100 HP plus real armor.",
    "Tip: Settings › Video › Smoothness › Performance turns off the glass blur and looping animations.",
    "Tip: Import VALORANT settings, in Settings, brings in your sensitivity, crosshair and key binds.",
    "Tip: Tools › Backups keeps your last 10 launch backups and can restore any of them.",
  ];
  let still = false; // Performance mode: nothing loops but the lock-on
  try { still = localStorage.getItem("es-ui-mode") === "performance"; } catch {}

  const LOCK = (tag) => '<div class="su-mid">' +
    (tag ? `<div class="su-tag"><i></i>${tag}</div>` : "") +
    '<div class="su-lock" aria-hidden="true"><svg viewBox="0 0 300 300">' +
    '<g fill="none" stroke="#f4f5f7" stroke-width="2"><circle class="su-ring" cx="150" cy="150" r="130"/><circle class="su-ring b" cx="150" cy="150" r="88"/><circle class="su-ring c" cx="150" cy="150" r="46"/></g>' +
    '<g class="su-brk" fill="none" stroke="#ff4655" stroke-width="4"><path d="M88 58H58v30M212 58h30v30M88 242H58v-30M212 242h30v-30"/></g>' +
    '<g transform="translate(110 112) scale(.8)"><polygon points="4,10 30,10 62,90 47,90" fill="#ff4655"/><polygon points="96,10 70,10 52,55 64,72" fill="#ff4655" fill-opacity=".72"/></g></svg></div>' +
    '<b class="su-word">OPEN<span>VAIM</span></b>' +
    '<div class="su-bar"><div class="su-segs"><i></i><i></i><i></i><i></i></div><div class="su-lock-step"></div></div>' +
    (tag ? "" : `<p class="su-tip">${TIPS[Math.floor(Math.random() * TIPS.length)]}</p>`) + '</div>';
  const CORNER = '<div class="su-corner"><i></i>OPENVAIM</div>';

  // The Studio home's wall art (site/local/workshop-wall.svg), without its big target.
  const STUDIO_WALL = '<svg class="sw-wall" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
    '<linearGradient id="sw-base" x2="1" y2="1"><stop stop-color="#08131d"/><stop offset=".55" stop-color="#0b1520"/><stop offset="1" stop-color="#060b11"/></linearGradient>' +
    '<radialGradient id="sw-glow"><stop stop-color="#b62f47" stop-opacity=".16"/><stop offset="1" stop-color="#b62f47" stop-opacity="0"/></radialGradient>' +
    '<pattern id="sw-grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#7ba8b7" stroke-opacity=".08" stroke-width="1"/></pattern>' +
    '<linearGradient id="sw-rail"><stop stop-color="#ff6170" stop-opacity="0"/><stop offset=".52" stop-color="#ff6170" stop-opacity=".26"/><stop offset="1" stop-color="#ff6170" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="sw-vig"><stop offset=".45" stop-color="#05080c" stop-opacity="0"/><stop offset="1" stop-color="#05080c" stop-opacity=".75"/></radialGradient></defs>' +
    '<rect width="1600" height="900" fill="url(#sw-base)"/><rect width="1600" height="900" fill="url(#sw-grid)"/>' +
    '<ellipse cx="800" cy="450" rx="520" ry="380" fill="url(#sw-glow)"/>' +
    '<g fill="none" stroke="url(#sw-rail)" stroke-width="3"><path d="M-80 690 660 270 1215 475 1720 180"/><path d="M-60 785 730 345 1215 565 1710 290"/></g>' +
    '<g fill="#92d1dd" fill-opacity=".45"><circle cx="646" cy="287" r="4"/><circle cx="774" cy="369" r="3"/><circle cx="917" cy="598" r="4"/><circle cx="1432" cy="326" r="3"/></g>' +
    '<path d="M0 854h420M0 865h260M1350 62h250M1460 75h140" stroke="#ff6b78" stroke-opacity=".2" stroke-width="2"/>' +
    '<rect width="1600" height="900" fill="url(#sw-vig)"/></svg>';

  // Shown the moment you open the Creator from the lobby (or anywhere else in the game), so the jump isn't flat:
  // the Creator page then starts on the same screen and lifts it once your drills are on screen.
  // Returns a promise that settles once the cover has been drawn (two frames plus a short gap: its first paint over
  // the busy lobby took 220-300 ms in tests), so the page can be left only after that.
  const drawn = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))));
  window.__aimLoadingCover = () => {
    if (document.querySelector(".es-startup.su-cover")) return drawn();
    const cover = document.createElement("div");
    cover.className = "es-startup su-studio su-cover";
    cover.setAttribute("role", "status");
    cover.innerHTML = STUDIO_WALL + LOCK("CREATOR");
    cover.querySelector(".su-lock-step").textContent = "Opening the Creator · 1/4";
    cover.querySelector(".su-segs i").className = "now";
    document.body.append(cover);
    // If the page is still here after a while (the jump didn't happen), take it away again.
    setTimeout(() => { cover.classList.add("is-done"); setTimeout(() => cover.remove(), 320); }, 9000);
    return drawn();
  };
  const toCreator = (url) => { try { const u = new URL(url, location.href); return u.origin === location.origin && /^\/(studio(\/|$)|aim\/studio(\/|$))/.test(u.pathname); } catch { return false; } };
  if (!onCreator && window.navigation && !window.__aimCreatorNavHook) {
    window.__aimCreatorNavHook = true;
    let letGo = false;
    window.navigation.addEventListener("navigate", (e) => {
      if (letGo || !toCreator(e.destination.url) || e.hashChange || e.downloadRequest) return;
      const ready = window.__aimLoadingCover();
      if (!e.cancelable) return;
      // Hold the jump until the cover is on screen.
      e.preventDefault();
      const url = e.destination.url;
      ready.then(() => { letGo = true; location.assign(url); });
    });
  }
  if (!onLobby && !onCreator) return;

  const root = document.createElement("div");
  root.className = launching ? "es-startup su-launch" : "es-startup";
  root.setAttribute("role", "status");
  root.setAttribute("aria-live", "polite");
  root.setAttribute("aria-label", "Loading");
  const timers = [];
  const every = (ms, fn) => { fn(); timers.push(setInterval(fn, ms)); };

  if (fromStudio || onCreator || fromCreatorPlay) {
    root.classList.add("su-studio");
    root.innerHTML = STUDIO_WALL + LOCK("CREATOR");
  } else {
    root.classList.add("su-i");
    root.innerHTML = '<div class="i-strips">' +
      MAPS.map(([m, name, agent]) => `<div class="i-strip wait"><div class="m" style="background-image:url(${cover(m)})"></div><div class="a" style="background-image:url(${art(agent)})"></div><b>${name.toUpperCase()}</b></div>`).join("") +
      '</div><div class="su-vig"></div>' + CORNER + LOCK("");
    const strips = root.querySelectorAll(".i-strip");
    // Each strip fades in once both its pictures are decoded, instead of showing them half drawn.
    MAPS.forEach(([m, , agent], i) => {
      const ready = (url) => { const img = new Image(); img.src = url; return img.decode().catch(() => {}); };
      Promise.all([ready(cover(m)), ready(art(agent))]).then(() => strips[i].classList.remove("wait"));
    });
    let k = 0;
    if (still) strips[0].classList.add("hi");
    else every(900, () => { strips.forEach((el, i) => el.classList.toggle("hi", i === k % strips.length)); k++; });
  }
  document.body.append(root);
  performance.mark("aim-startup-screen");

  const TITLES = onCreator ? ["Opening the Creator", "Loading the Creator", "Loading your drills", "Ready"]
    : launching ? ["Opening your drill", "Loading the game", "Loading your drill", "Ready"]
    : ["Starting up", "Loading the interface", "Loading your training list", "Ready"];
  let step = -1;
  function show(n) {
    if (n <= step) return;
    step = n;
    const at = Math.min(n, 3), line = root.querySelector(".su-lock-step");
    // Two parts so the step's name finds its translation; "· 3/4" has no words.
    line.replaceChildren(TITLES[at], Object.assign(document.createElement("small"), { textContent: ` · ${at + 1}/4` }));
    root.querySelectorAll(".su-segs i").forEach((seg, i) => { seg.className = i < at || n >= 3 ? "done" : i === at ? "now" : ""; });
  }
  show(0);

  // Still loading while any visible text outside this screen reads "Loading…".
  function stillLoading() {
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length || root.contains(el)) continue;
      const t = el.textContent.trim();
      if (/^(Loading|加载中|正在加载|로딩|불러오는 중|読み込み中|ロード中)/.test(t) && el.offsetParent) return true;
    }
    return false;
  }

  let quietSince = 0;
  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    timers.forEach(clearInterval);
    show(3);
    // Handing over to a drill's loading screen: gone at once (the page is busy loading the drill then, and the fade's
    // timers ran up to 4 s late in tests).
    if (launching && document.querySelector(".al-wkload, .tl-wait")) { root.remove(); return; }
    setTimeout(() => {
      root.classList.add("is-done");
      // The lobby keeps the style: the Creator cover above uses it later.
      setTimeout(() => { root.remove(); if (onCreator) pageStyle.remove(); }, 320);
    }, 180);
  }

  const timer = setInterval(() => {
    const now = performance.now();
    if (now - started > MAX_MS) return finish();
    if (launching) {
      // Hand over once the drill's loading screen (or the round) is up; if no drill comes (bad code), the lobby
      // shows after it has been ready for 2.5 s.
      if (document.querySelector(".al-wkload, .tl-wait") || document.body.classList.contains("al-training-active")) return finish();
      if (!document.querySelector(".hall-topnav")) return show(1);
      show(2);
      if (!document.querySelector(".hall-root")) { quietSince = 0; return; }
      if (!quietSince) quietSince = now;
      else if (now - quietSince >= 2500) finish();
      return;
    }
    // Creator: its home (.library) or a drill opened straight away (.editor) is on screen and nothing reads "Loading…".
    if (!document.querySelector(onCreator ? "#app > *" : ".hall-topnav")) return show(1);
    show(2);
    if (!document.querySelector(onCreator ? ".library, .editor" : ".hall-root") || stillLoading()) {
      quietSince = 0;
      return;
    }
    if (!quietSince) quietSince = now;
    else if (now - quietSince >= STABLE_MS) finish();
  }, 100);
})();
