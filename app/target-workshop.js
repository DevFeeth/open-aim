// Target Workshop (lobby tab), rebuilt: design B "Gallery" (2-column cards) + full-page Tune screen.
// The lobby (ChJ6FlD4.js HallView, marker aim-target-workshop-rebuild) renders an empty
// <div class="tw-root"> and hands this file an API: state(), play, favorite, tunables, and the
// game's own 103-degree projection (project/draw). Every preview here is that projection, so a
// target drawn here has the same size and spacing, relative to the screen, as in a run.
(() => {
  if (window.__aimTargetWorkshop) return;

  const STYLE = `
.tw-root{position:relative;grid-column:1/-1;min-height:calc(100vh - 140px);width:100%;color:#f4f5f7;font:14px "Segoe UI",sans-serif}
.tw-root *{box-sizing:border-box}
.tw-page{display:grid;grid-template-columns:minmax(0,1fr) clamp(460px,35.4%,680px);min-height:inherit;height:calc(100vh - var(--es-top,72px))}
.tw-lbl{font:700 13px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.14em;text-transform:uppercase;color:#9aa1ae;white-space:nowrap}
.tw-none{display:flex;align-items:center;padding:0 18px;min-height:64px;border:1px dashed #ffffff2e;font-size:17px;color:#c9ced6}
.tw-note{display:flex;gap:14px;align-items:center;color:#d6d9df;margin:0}
.tw-note button,.tw-link{all:unset;cursor:pointer;color:#ff6b77;font-weight:600}
/* left: the picked task */
.tw-hero{position:relative;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;padding:0 56px 32px;background:radial-gradient(ellipse 900px 420px at 50% 22%,#1e2430 0,#0b0d11 75%)}
.tw-hero::before{content:"";position:absolute;left:-400px;right:-400px;top:300px;height:520px;transform-origin:50% 0;transform:perspective(500px) rotateX(64deg);background-image:linear-gradient(#ffffff17 2px,transparent 2px),linear-gradient(90deg,#ffffff17 2px,transparent 2px);background-size:120px 120px;-webkit-mask-image:linear-gradient(180deg,#000,transparent 85%);pointer-events:none}
.tw-hero>*{position:relative}
.tw-stagebox{flex:1 1 auto;min-height:220px;max-height:370px;width:min(760px,100%);aspect-ratio:760/370;align-self:center;margin-top:36px;background:linear-gradient(180deg,#ffffff0d,#ffffff05);border:1px solid #ffffff1a}
.tw-stagebox canvas{display:block;width:100%;height:100%}
.tw-hero-id{display:flex;flex-direction:column;gap:12px;margin-top:-28px;padding-top:28px;background:linear-gradient(0deg,#0b0d11 60%,transparent)}
.tw-eyebrow{display:flex;align-items:center;gap:12px;min-height:26px}
.tw-eyebrow span{font:700 14px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.16em;text-transform:uppercase;color:#ff4655}
.tw-eyebrow em{font:700 14px/24px var(--es-head,"Bahnschrift");font-stretch:75%;font-style:normal;letter-spacing:.08em;text-transform:uppercase;padding:0 10px;border:1px solid #ffffff80}
.tw-hero h1{margin:0;font:700 clamp(44px,3.5vw,66px)/.9 var(--es-head,"Bahnschrift");font-stretch:75%;text-transform:uppercase;color:#f4f5f7}
.tw-hero-id p{margin:0;max-width:680px;font-size:17px;line-height:1.45;color:#d6d9df}
.tw-hero-low{display:grid;grid-template-columns:minmax(0,1fr) 280px 250px;gap:24px;margin-top:20px;min-height:170px}
.tw-perf{display:flex;flex-direction:column;gap:14px;min-width:0}
.tw-nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tw-nums>div{padding:10px 12px;background:#ffffff0d;display:flex;flex-direction:column;gap:4px}
.tw-nums>div.is-best{background:#f5c45114;border-left:3px solid #f5c451}
.tw-nums b{font:700 29px/1.1 var(--es-head,"Bahnschrift");font-stretch:75%;font-variant-numeric:tabular-nums;color:#f4f5f7}
.tw-nums .is-best b{color:#f5c451}.tw-nums b.is-none{color:#5b6270}
.tw-trend{flex:1;display:flex;flex-direction:column;gap:8px;min-height:0}
.tw-bars{flex:1;min-height:60px;display:flex;align-items:flex-end;gap:6px}
.tw-bars i{flex:1;max-width:36px;background:#ffffff47}
.tw-bars i.is-last{background:#f4f5f7}.tw-bars i.is-pb{background:#f5c451}
.tw-set{display:flex;flex-direction:column;gap:6px}
.tw-set>div{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:5px 0;border-bottom:1px solid #ffffff14}
.tw-set>div span{font-size:15px;color:#c9ced6}
.tw-set>div b{font:700 18px/1 var(--es-head,"Bahnschrift");font-stretch:75%;white-space:nowrap}
.tw-tunebtn{all:unset;cursor:pointer;margin-top:6px;height:38px;display:flex;align-items:center;justify-content:center;border:1px solid #ffffff59;background:#ffffff0a;color:#f4f5f7;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);font:700 15px/1 var(--es-head,"Bahnschrift");font-stretch:75%;text-transform:uppercase}
.tw-tunebtn:hover{background:#ffffff17}.tw-tunebtn[aria-disabled="true"]{opacity:.45;cursor:default}
.tw-go{display:flex;flex-direction:column;justify-content:flex-end;gap:10px}
.tw-favbtn{all:unset;cursor:pointer;align-self:flex-end;font:700 15px/1 var(--es-head,"Bahnschrift");font-stretch:75%;text-transform:uppercase;color:#c9ced6}
.tw-favbtn:hover{color:#f4f5f7}.tw-favbtn.is-on{color:#ff4655}
.tw-play{all:unset;cursor:pointer;height:60px;display:flex;align-items:center;justify-content:center;background:#ff4655;color:#f4f5f7;clip-path:polygon(14px 0,100% 0,calc(100% - 14px) 100%,0 100%);font:700 26px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.06em;text-transform:uppercase}
.tw-play:hover{background:#ff6b77}.tw-play[aria-disabled="true"]{opacity:.45;cursor:default}
.tw-go>span{text-align:right;font-size:13px;color:#9aa1ae}
.tw-hero :is(button,[data-act]):focus-visible,.tw-item:focus-visible,.tw-chips button:focus-visible{outline:2px solid #f4f5f7;outline-offset:2px}
/* right: every task */
.tw-aside{min-width:0;min-height:0;display:flex;flex-direction:column;gap:16px;padding:32px 40px 28px;background:#11141a;border-left:1px solid #ffffff14}
.tw-aside-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.tw-aside-head h2{margin:0;font:700 34px/1 var(--es-head,"Bahnschrift");font-stretch:75%;text-transform:uppercase;color:#f4f5f7;white-space:nowrap}
.tw-aside-head span{font-size:16px;color:#9aa1ae;white-space:nowrap}
.tw-chips{display:flex;flex-wrap:wrap;gap:6px}
.tw-chips button{all:unset;cursor:pointer;height:34px;padding:0 14px;display:inline-flex;align-items:center;gap:5px;background:#ffffff12;color:#c9ced6;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);font:700 16px/1 var(--es-head,"Bahnschrift");font-stretch:75%;text-transform:uppercase}
.tw-chips button:hover{color:#f4f5f7}.tw-chips button.is-on{background:#f4f5f7;color:#0b0d11}
.tw-chips button i{font-style:normal;opacity:.6}
.tw-list{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;display:flex;flex-direction:column;gap:8px;padding-left:12px;margin-left:-12px}
.tw-item{all:unset;cursor:pointer;position:relative;flex:none;display:flex;gap:16px;align-items:center;padding:10px 14px 10px 12px;border-left:5px solid transparent;background:#ffffff08;color:#f4f5f7;transition:transform .15s}
.tw-item:hover{background:#ffffff0d}
.tw-item.is-on{border-left-color:#ff4655;background:#ff46551a;transform:translateX(-12px)}
.tw-thumb{flex:none;width:168px;height:96px;background:#0b0d11;border:1px solid #ffffff1a}
.tw-thumb canvas{display:block;width:100%;height:100%}
.tw-item-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.tw-item-txt b{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:700 23px/1.05 var(--es-head,"Bahnschrift");font-stretch:75%;text-transform:uppercase}
.tw-item-txt small{font-size:15px;color:#9aa1ae}
.tw-item-txt em{font-style:normal;font-size:16px;color:#c9ced6}.tw-item-txt em.is-best{color:#f5c451}
.tw-star{font-style:normal;font-size:18px;color:transparent}.tw-star.is-on{color:#ff4655}
.tw-tip{margin:0;padding:14px 16px;border:1px dashed #ffffff2e;font-size:16px;line-height:1.45;color:#c9ced6}
.tw-tip b{color:#f4f5f7}
@media (max-width:1500px){.tw-hero{padding:0 32px 24px}.tw-hero-low{grid-template-columns:minmax(0,1fr) 260px 220px;gap:20px}.tw-thumb{width:128px;height:72px}}
.tw-root .tw-btn{text-transform:uppercase!important}
.tw-btn{all:unset;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:8px;font:800 14px var(--es-head,"Bahnschrift");letter-spacing:.08em;text-transform:uppercase;color:#fff;background:#ff4655;padding:11px 30px;clip-path:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);transition:filter .15s}
.tw-btn:hover{filter:brightness(1.12)}.tw-btn.is-ghost{background:#1e232d;color:#d6d9df;padding:11px 18px}.tw-btn.is-ghost:hover{background:#2a303c;color:#fff}
.tw-btn:disabled,.tw-btn[aria-disabled="true"]{opacity:.45;cursor:default}
.tw-btn svg{width:13px;height:13px}
/* Tune screen */
.tw-tune{position:fixed;left:0;right:0;top:var(--tw-top,64px);bottom:var(--tw-bottom,0px);z-index:900;display:grid;grid-template-columns:minmax(0,1fr) clamp(440px,30.2%,580px);background:#090b0f}
.tw-stage{position:relative;display:flex;flex-direction:column;gap:12px;padding:26px 40px 28px 80px;min-width:0;min-height:0;overflow:hidden}
.tw-back{all:unset;cursor:pointer;align-self:flex-start;height:32px;padding:0 12px;display:inline-flex;align-items:center;border:1px solid #ffffff40;font:700 14px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.08em;text-transform:uppercase;color:#c9ced6}.tw-back:hover{color:#fff;border-color:#ffffff80}
.tw-titlerow{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.tw-stage h1{margin:0;font:700 clamp(44px,3.4vw,64px)/.9 var(--es-head,"Bahnschrift");font-stretch:75%;text-transform:uppercase}
.tw-titlerow .tw-tag{height:26px;display:inline-flex;align-items:center;padding:0 9px;font:700 13px/1 var(--es-head,"Bahnschrift");font-stretch:75%}
.tw-mine{height:26px;display:inline-flex;align-items:center;padding:0 9px;background:#ffd23d;color:#111;font:700 13px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.1em;text-transform:uppercase}.tw-mine[hidden]{display:none}
.tw-screen-wrap{flex:1 1 0;position:relative;display:grid;place-items:start;min-height:0;overflow:hidden}
.tw-screen{position:relative;box-shadow:0 0 0 1px #ffffff1f}
.tw-screen canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.tw-screen svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.tw-screen-label{position:absolute;left:14px;bottom:12px;font:700 13px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.08em;text-transform:uppercase;color:#e6e8ec;background:#0009;padding:4px 8px}
.tw-readout{display:flex;gap:6px}
.tw-readout div{flex:1;display:flex;flex-direction:column;gap:2px;padding:10px 14px;background:#ffffff0a;border-top:3px solid transparent}
.tw-readout div.is-on{border-top-color:#ffd23d}
.tw-readout span{font:700 12px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.14em;text-transform:uppercase;color:#9aa1ae;white-space:nowrap}
.tw-readout b{font:700 32px/1.1 var(--es-head,"Bahnschrift");font-stretch:75%;font-variant-numeric:tabular-nums}
.tw-readout b small{font-size:16px;color:#9aa1ae;margin-left:3px}
.tw-side{background:#11141a;border-left:1px solid #ffffff14;display:flex;flex-direction:column;min-height:0}
.tw-tabs{display:flex;flex:none;height:60px;border-bottom:1px solid #ffffff14}
.tw-tabs button{all:unset;cursor:pointer;flex:1;display:flex;align-items:center;justify-content:center;font:700 20px/1 var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.08em;text-transform:uppercase;color:#9aa1ae}
.tw-tabs button[aria-selected="true"]{color:#f4f5f7;box-shadow:inset 0 -4px 0 #ff4655}
.tw-panel{flex:1;overflow:auto;padding:18px 28px}
.tw-rows{display:flex;flex-direction:column;gap:6px}
.tw-row{background:#ffffff08;border-left:4px solid transparent;padding:10px 14px 8px;cursor:pointer}
.tw-row:hover{filter:brightness(1.12)}
.tw-row.is-changed{border-left-color:#ffd23d59}
.tw-row.is-active{background:#ffd23d12;border-left-color:#ffd23d}
.tw-row-top{display:flex;align-items:center;gap:10px}
.tw-row-top>span{flex:1;font-size:16px;font-weight:600;color:#f4f5f7}
.tw-step{all:unset;cursor:pointer;width:32px;height:32px;display:grid;place-items:center;border:1px solid #ffffff2e;color:#f4f5f7;font-size:17px}.tw-step:hover{border-color:#ffffff80}
.tw-val{width:92px;height:32px;display:flex;align-items:center;justify-content:center;gap:3px;background:#ffffff0f}
.tw-val input{all:unset;width:52px;text-align:right;font:700 20px/1 var(--es-head,"Bahnschrift");font-stretch:75%;font-variant-numeric:tabular-nums;color:#f4f5f7}
.tw-row.is-changed .tw-val input{color:#ffd23d}
.tw-val small{color:#9aa1ae;font-size:13px;min-width:8px}
.tw-track{position:relative;margin:6px 0 2px}
.tw-track .tw-def{position:absolute;top:3px;height:12px;border-left:2px solid #ffffff66;pointer-events:none}
.tw-row input[type=range]{-webkit-appearance:none;appearance:none;display:block;width:100%;height:18px;margin:0;background:transparent;cursor:pointer}
.tw-row input[type=range]::-webkit-slider-runnable-track{height:4px;background:linear-gradient(90deg,#ff4655 var(--p,0%),#ffffff1f var(--p,0%))}
.tw-row.is-changed input[type=range]::-webkit-slider-runnable-track{background:linear-gradient(90deg,#ffd23d var(--p,0%),#ffffff1f var(--p,0%))}
.tw-row input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border-radius:50%;background:#f4f5f7;border:0}
.tw-row-foot{display:flex;justify-content:space-between;font-size:12px;color:#9aa1ae}
.tw-row-foot button{all:unset;cursor:pointer;color:#ff6b77;font-weight:600}
.tw-sec{font:700 13px var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.14em;text-transform:uppercase;color:#9aa1ae;margin:22px 0 10px}
.tw-sec:first-child{margin-top:4px}
.tw-seg{display:flex;gap:6px}
.tw-seg button{all:unset;cursor:pointer;flex:1;height:90px;display:flex;align-items:center;justify-content:center;border:2px solid #ffffff26;font:700 18px var(--es-head,"Bahnschrift");font-stretch:75%;letter-spacing:.06em;text-transform:uppercase}
.tw-seg button[data-bg="white"]{background:#e9ebee;color:#0b0d11}.tw-seg button[data-bg="black"]{background:#14171d;color:#f4f5f7}
.tw-seg button[aria-pressed="true"]{border-color:#ff4655}
.tw-swatches{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.tw-sw{all:unset;cursor:pointer;width:44px;height:44px;border:3px solid transparent;box-sizing:border-box;box-shadow:inset 0 0 0 1px #0004}
.tw-sw[aria-pressed="true"]{border-color:#f4f5f7}
.tw-sw-auto{all:unset;cursor:pointer;height:44px;padding:0 14px;box-sizing:border-box;display:inline-flex;align-items:center;font:700 12px var(--es-head,"Bahnschrift");letter-spacing:.06em;text-transform:uppercase;color:#d6d9df;border:1px solid #343b4a}
.tw-sw-auto[aria-pressed="true"]{border-color:#ff4655;color:#fff;background:#ff465524}
.tw-hex{display:flex;align-items:center;gap:8px;margin-top:12px;color:#9aa1ae;font-size:12px}
.tw-hex input[type=color]{all:unset;width:30px;height:30px;cursor:pointer}
.tw-hex input[type=text]{all:unset;width:80px;padding:6px 8px;border:1px solid #343b4a;color:#fff;font:600 13px Consolas,monospace;text-transform:uppercase}
.tw-help{color:#9aa1ae;font-size:14px;line-height:1.5;margin:12px 0 0}
.tw-foot span.is-changed{color:#ffd23d}
.tw-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:18px 28px;border-top:1px solid #ffffff14}
.tw-foot .tw-btn{height:56px;padding:0 30px;font-size:22px;font-stretch:75%}.tw-foot .tw-btn.is-ghost{padding:0 18px;font-size:18px;background:transparent;border:1px solid #ffffff4d}
.tw-foot span{flex:1}
.tw-foot span{color:#9aa1ae;font-size:15px}.tw-foot div{display:flex;gap:10px}
@media (max-width:1300px){.tw-tune{grid-template-columns:1fr 440px}.tw-rows{grid-template-columns:1fr}}
`;

  const ICON = {
    play: '<svg viewBox="0 0 12 12"><path d="M2 1l9 5-9 5z" fill="currentColor"/></svg>',
    tune: '<svg viewBox="0 0 16 16"><path d="M2 4h7M13 4h1M2 12h1M7 12h7M11 2v4M5 10v4" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
    mark: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    markOn: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => (n == null ? "—" : Math.round(n).toLocaleString("en-US"));
  const FAV = "__fav", MINE = "__mine";

  // In-round Parameters window: same Tune layout, as a centred box over the round.
  const MODAL_STYLE = `
.tw-modal{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;background:#000b;color:#f4f5f7;font:14px "Segoe UI",sans-serif}
.tw-modal *{box-sizing:border-box}
.tw-modal .tw-tune{position:relative;inset:auto;width:min(1560px,96vw);height:min(900px,94vh);box-shadow:0 30px 90px #000c;border-top:3px solid #ff4655}
.tw-x{all:unset;cursor:pointer;position:absolute;right:14px;top:12px;width:32px;height:32px;display:grid;place-items:center;font-size:22px;color:#9aa1ae;z-index:2}.tw-x:hover{color:#fff}
.tw-warn{color:#ffd23d!important}
`;
  let api = null, root = null, state = null;
  let filter = "all";
  let tune = null; // lobby Tune controller
  const requested = new Set();
  let resizeObs = null, drawQueued = 0;

  function injectCss() {
    if (document.getElementById("tw-style")) return;
    const st = document.createElement("style");
    st.id = "tw-style";
    st.textContent = STYLE + MODAL_STYLE;
    document.head.appendChild(st);
  }

  // ---- drawing (the game's own projection) -------------------------------------------------
  // project(values, w, h) gives the drill exactly as the game's 103-degree camera sees it on a
  // w x h screen. A canvas that is not 16:9 shows the middle of a 16:9 screen at true scale.
  function paint(canvas, project, draw, values, ballColor, backdrop) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    const sh = Math.max(h, w * 9 / 16), sw = sh * 16 / 9;
    const layout = project(values, sw, sh);
    if (!layout) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(-(sw - w) / 2, -(sh - h) / 2);
    draw(ctx, layout, ballColor);
    ctx.restore();
    crosshair(ctx, w / 2, h / 2, backdrop === "white" ? "#111" : "#fff");
    // marks() works in canvas coordinates
    return { ...layout, ox: -(sw - w) / 2, oy: -(sh - h) / 2 };
  }
  function crosshair(ctx, x, y, color) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.globalAlpha = .85;
    ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x - 2, y); ctx.moveTo(x + 2, y); ctx.lineTo(x + 7, y);
    ctx.moveTo(x, y - 7); ctx.lineTo(x, y - 2); ctx.moveTo(x, y + 2); ctx.lineTo(x, y + 7); ctx.stroke(); ctx.restore();
  }

  // ---- Tune screen (shared by the lobby and the in-round Parameters window) -----------------
  // o = { title, tag, rows, values, h (helpers: project, draw, clamp, format, label, colors,
  //       getBackdrop, setBackdrop), ballColor(), setBallColor(c), live(values|null) (save as you
  //       drag, or null), primary: {label, run(values), ready(values)}, note(values),
  //       back: {label, run} | null, close() | null }
  // "Grid spacing" sets both gaps at once; Horizontal and Vertical spacing already do it, so it is not shown
  const shownRows = (rows) => rows.some((r) => r.tunable.field === "spacingX") && rows.some((r) => r.tunable.field === "spacingY") ? rows.filter((r) => r.tunable.field !== "spacing") : rows;
  function createTune(host, o) {
    o.rows = shownRows(o.rows);
    const t = { values: { ...o.values }, tab: "drill", active: null, timer: 0, raf: 0, ro: null };
    const H = o.h;
    const valueOf = (r) => t.values[r.key] ?? r.def;
    const isChanged = (r) => Math.abs(valueOf(r) - r.def) > 1e-9;
    const pct = (r, v) => { const span = r.tunable.max - r.tunable.min; return span > 0 ? Math.min(100, Math.max(0, (v - r.tunable.min) / span * 100)) : 0; };
    const out = () => { const v = {}; for (const r of o.rows) if (isChanged(r)) v[r.key] = valueOf(r); return v; };

    function flush() {
      clearTimeout(t.timer); t.timer = 0;
      o.live?.(out());
    }
    function setValue(r, v, now) {
      if (!Number.isFinite(v)) return;
      const c = H.clamp(r, v);
      if (Math.abs(c - r.def) > 1e-9) t.values[r.key] = c; else delete t.values[r.key];
      syncRow(r); syncFoot(); queue();
      if (o.live) { clearTimeout(t.timer); t.timer = setTimeout(flush, now ? 0 : 150); }
    }

    function rowHtml(r) {
      const v = valueOf(r), changed = isChanged(r), lab = H.label(r), u = r.unit || "";
      return `<div class="tw-row${changed ? " is-changed" : ""}" data-row="${esc(r.key)}" data-field="${esc(r.tunable.field)}">
        <div class="tw-row-top"><span>${esc(lab)}</span><button type="button" class="tw-step" data-step="-1" aria-label="Less ${esc(lab)}">−</button><label class="tw-val"><input type="text" inputmode="decimal" value="${esc(H.format(r, v))}" aria-label="${esc(lab)}"><small>${esc(u)}</small></label><button type="button" class="tw-step" data-step="1" aria-label="More ${esc(lab)}">+</button></div>
        <div class="tw-track"><input type="range" min="${r.tunable.min}" max="${r.tunable.max}" step="${r.tunable.step}" value="${v}" style="--p:${pct(r, v)}%" aria-label="${esc(lab)} slider"><i class="tw-def" style="left:${pct(r, r.def)}%" title="Default"></i></div>
        <div class="tw-row-foot"><span>${esc(H.format(r, r.tunable.min))}${esc(u)}</span>${changed ? `<button type="button" data-act="reset-row">Reset to ${esc(H.format(r, r.def))}</button>` : ""}<span>${esc(H.format(r, r.tunable.max))}${esc(u)}</span></div></div>`;
    }
    function syncRow(r) {
      const el = host.querySelector(`.tw-row[data-row="${CSS.escape(r.key)}"]`);
      if (!el) return;
      const v = valueOf(r), changed = isChanged(r);
      el.classList.toggle("is-changed", changed);
      const text = el.querySelector('input[type="text"]');
      if (document.activeElement !== text) text.value = H.format(r, v);
      const range = el.querySelector('input[type="range"]');
      range.value = v; range.style.setProperty("--p", pct(r, v) + "%");
      const foot = el.querySelector(".tw-row-foot"), btn = foot.querySelector("button");
      if (changed && !btn) foot.children[0].insertAdjacentHTML("afterend", `<button type="button" data-act="reset-row">Reset to ${esc(H.format(r, r.def))}</button>`);
      if (!changed && btn) btn.remove();
    }
    function syncFoot() {
      const n = o.rows.filter(isChanged).length, el = host.querySelector(".tw-foot span");
      if (el) { const note = o.note?.(out(), n); el.textContent = note?.text ?? (n ? `${n} changed from default` : "All at default"); el.classList.toggle("tw-warn", !!note?.warn); el.classList.toggle("is-changed", n > 0); }
      host.querySelector('[data-act="reset-all"]')?.setAttribute("aria-disabled", String(!n));
      host.querySelector(".tw-mine")?.toggleAttribute("hidden", !n);
      const p = host.querySelector('[data-act="primary"]');
      if (p) p.setAttribute("aria-disabled", String(!(o.primary.ready?.(out()) ?? true)));
    }
    function lookHtml() {
      const bc = o.ballColor(), presets = H.colors || [], bd = H.getBackdrop();
      return `<div class="tw-sec">Background</div>
        <div class="tw-seg" role="group">${[["white", "White room"], ["black", "Dark room"]].map(([k, l]) => `<button type="button" data-bg="${k}" aria-pressed="${bd === k}">${l}</button>`).join("")}</div>
        <p class="tw-help">The room around the targets, in every Target Workshop drill.</p>
        <div class="tw-sec">Target colour</div>
        <div class="tw-swatches"><button type="button" class="tw-sw-auto" data-color="" aria-pressed="${bc == null}">Drill's own</button>
          ${presets.map((p) => `<button type="button" class="tw-sw" data-color="${esc(p.value)}" title="${esc(p.label)}" aria-pressed="${bc === p.value}" style="background:${esc(p.value)}"></button>`).join("")}</div>
        <div class="tw-hex">Custom <input type="color" value="${esc(bc || "#ff4655")}" aria-label="Pick a custom colour"><input type="text" value="${esc((bc || "").toUpperCase())}" placeholder="#FF4655" maxlength="7" aria-label="Colour code"></div>
        <p class="tw-help">Used for the targets in every Target Workshop drill.</p>`;
    }
    function render() {
      const drill = o.rows.length
        ? `<div class="tw-sec">${esc(o.title || "Drill")} · the preview follows every change</div><div class="tw-rows">${o.rows.map(rowHtml).join("")}</div>
           <p class="tw-help">Click or point at a setting to see what it changes on the screen.${o.help ? " " + esc(o.help) : ""}</p>`
        : `<p class="tw-help">This drill has no adjustable settings. The Look tab still applies.</p>`;
      host.innerHTML = `<div class="tw-tune">${o.close ? `<button type="button" class="tw-x" data-act="close" aria-label="Close">×</button>` : ""}
        <section class="tw-stage">${o.back ? `<button type="button" class="tw-back" data-act="back">← ${esc(o.back.label)}</button>` : `<span class="tw-back" style="cursor:default">Parameters</span>`}
          <div class="tw-titlerow"><h1>${esc(o.title || "")}</h1>${o.tag ? `<span class="tw-tag">${esc(o.tag)}</span>` : ""}<span class="tw-mine" hidden>Your version</span></div>
          <div class="tw-screen-wrap"><div class="tw-screen"><canvas></canvas><svg></svg><span class="tw-screen-label">Your screen · 103° FOV · true scale</span></div></div>
          <div class="tw-readout"></div></section>
        <aside class="tw-side"><div class="tw-tabs" role="tablist">${[["drill", "Drill"], ["look", "Look"]].map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${t.tab === k}">${l}</button>`).join("")}</div>
          <div class="tw-panel">${t.tab === "drill" ? drill : lookHtml()}</div>
          <div class="tw-foot"><span></span><div><button type="button" class="tw-btn is-ghost" data-act="reset-all">Reset</button><button type="button" class="tw-btn" data-act="primary">${ICON.play} ${esc(o.primary.label)}</button></div></div></aside></div>`;
      syncFoot(); fit(); queue();
    }
    function fit() {
      o.fitBars?.(host);
      const wrap = host.querySelector(".tw-screen-wrap"), scr = host.querySelector(".tw-screen");
      if (!wrap || !scr) return;
      const W = wrap.clientWidth, Hh = wrap.clientHeight;
      let w = W, h = W * 9 / 16;
      if (h > Hh) { h = Hh; w = Hh * 16 / 9; }
      scr.style.width = Math.floor(w) + "px"; scr.style.height = Math.floor(h) + "px";
    }
    function queue() { if (!t.raf) t.raf = requestAnimationFrame(() => { t.raf = 0; draw(); }); }
    function draw() {
      const scr = host.querySelector(".tw-screen");
      if (!scr) return;
      const cv = scr.querySelector("canvas"), svg = scr.querySelector("svg");
      const L = paint(cv, (v, w, h) => H.project(v, w, h), H.draw, t.values, o.ballColor(), H.getBackdrop());
      svg.setAttribute("viewBox", `0 0 ${cv.clientWidth} ${cv.clientHeight}`);
      svg.innerHTML = L ? `<g transform="translate(${L.ox} ${L.oy})">${marks(L)}</g>` : "";
      const f = L?.facts || {}, deg = (v) => (v == null ? null : v.toFixed(1) + "<small>°</small>");
      const dist = o.rows.find((r) => r.tunable.field === "distance");
      const items = [["Target size", deg(f.ballDeg), ["radius"]], ["Gap side to side", deg(f.stepDegX), ["spacingX", "spacing"]], ["Gap up and down", deg(f.stepDegY), ["spacingY", "spacing"]],
        ["Distance", f.distance == null ? null : (dist ? H.format(dist, f.distance) : f.distance.toFixed(1)) + "<small>m</small>", ["distance"]]].filter(([, v]) => v);
      const ro = host.querySelector(".tw-readout");
      if (ro) ro.innerHTML = items.map(([a, b, fields]) => `<div class="${fields.includes(t.active) ? "is-on" : ""}"><span>${a}</span><b>${b}</b></div>`).join("");
    }
    // Highlights for the setting under the mouse.
    function marks(L) {
      const field = t.active, s = [];
      if (!field || !L.focus) return "";
      const mine = L.targets.filter((x) => x.owner.kind === L.focus.kind && x.owner.id === L.focus.id), lit = mine.filter((x) => x.lit);
      const line = (x1, y1, x2, y2, dash) => s.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffd23d" stroke-width="2" ${dash ? 'stroke-dasharray="6 5"' : ""}/>`);
      const ring = (x) => s.push(`<circle cx="${x.center.x}" cy="${x.center.y}" r="${x.radius + 6}" fill="none" stroke="#ffd23d" stroke-width="2"/>`);
      const tag = (x, y, text) => s.push(`<g><rect x="${x - text.length * 3.6 - 8}" y="${y - 11}" width="${text.length * 7.2 + 16}" height="22" fill="#000c"/><text x="${x}" y="${y + 4}" fill="#ffd23d" font-size="12" font-weight="700" text-anchor="middle" font-family="Bahnschrift,Segoe UI">${esc(text)}</text></g>`);
      const row = o.rows.find((r) => r.tunable.field === field);
      const label = row ? `${H.format(row, valueOf(row))} ${row.unit || ""}`.trim() : "";
      const cell = (c, r) => mine.find((x) => x.cell?.col === c && x.cell?.row === r);
      const lastRow = Math.max(0, ...mine.map((x) => x.cell?.row ?? 0));
      if (field === "spacingX" || field === "spacing") {
        const a = cell(0, lastRow), b = cell(1, lastRow);
        if (a && b) { const y = Math.min(a.center.y, b.center.y) - a.radius - 18; line(a.center.x, y, b.center.x, y); line(a.center.x, y - 5, a.center.x, y + 5); line(b.center.x, y - 5, b.center.x, y + 5); tag((a.center.x + b.center.x) / 2, y - 16, `${label}  ${L.facts.stepDegX?.toFixed(1) ?? "—"}°`); }
      }
      if (field === "spacingY" || field === "spacing") {
        const a = cell(0, 0), b = cell(0, 1);
        if (a && b) { const x = a.center.x - a.radius - 20; line(x, a.center.y, x, b.center.y); line(x - 5, a.center.y, x + 5, a.center.y); line(x - 5, b.center.y, x + 5, b.center.y); tag(x - 62, (a.center.y + b.center.y) / 2, `${label}  ${L.facts.stepDegY?.toFixed(1) ?? "—"}°`); }
      } else if (field === "radius") {
        const sp = lit.filter((x) => x.shape === "sphere");
        sp.forEach(ring);
        const x = sp.sort((p, q) => q.center.x - p.center.x)[0];
        if (x) tag(x.center.x + x.radius + 70, x.center.y, `${label}${L.facts.ballDeg != null ? "  " + L.facts.ballDeg.toFixed(1) + "°" : ""}`);
      } else if (field === "distance") {
        const y = Math.max(...mine.map((x) => x.center.y + (x.shape === "sphere" ? x.radius : x.height * .38)));
        if (Number.isFinite(y)) { line(L.width / 2, L.height - 10, L.width / 2, y + 8, true); tag(L.width / 2, (L.height + y) / 2, label); }
      } else if (field === "width" || field === "height") {
        const r = L.regions?.[0];
        if (r) s.push(`<polygon points="${r.map((p) => `${p.x},${p.y}`).join(" ")}" fill="#ffd23d14" stroke="#ffd23d" stroke-width="2" stroke-dasharray="6 5"/>`);
      } else if (field !== "duration" && field !== "spacing") lit.forEach(ring);
      return s.join("");
    }
    function setColor(c) {
      o.setBallColor(c);
      if (t.tab === "look") { const p = host.querySelector(".tw-panel"); if (p) p.innerHTML = lookHtml(); }
      queue();
    }

    function onClick(e) {
      const b = e.target.closest("button");
      if (!b || !host.contains(b)) return;
      const act = b.dataset.act;
      if (b.dataset.tab) { t.tab = b.dataset.tab; render(); return; }
      if (b.dataset.bg) { H.setBackdrop(b.dataset.bg); host.querySelectorAll("[data-bg]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.bg === H.getBackdrop()))); queue(); return; }
      if (b.dataset.color !== undefined) { setColor(b.dataset.color || null); return; }
      if (b.dataset.step) { const r = o.rows.find((x) => x.key === b.closest(".tw-row").dataset.row); r && setValue(r, valueOf(r) + Number(b.dataset.step) * r.tunable.step, true); return; }
      if (act === "reset-row") { const r = o.rows.find((x) => x.key === b.closest(".tw-row").dataset.row); r && setValue(r, r.def, true); return; }
      if (act === "reset-all") { if (!o.rows.some(isChanged)) return; t.values = {}; o.rows.forEach(syncRow); syncFoot(); queue(); if (o.live) flush(); return; }
      if (act === "primary") { if (b.getAttribute("aria-disabled") === "true") return; if (o.live) flush(); o.primary.run(out()); return; }
      if (act === "back") { if (o.live) flush(); o.back.run(); return; }
      if (act === "close") { o.close?.(); }
    }
    function onInput(e) {
      const el = e.target, rowEl = el.closest(".tw-row");
      if (rowEl && el.type === "range") { const r = o.rows.find((x) => x.key === rowEl.dataset.row); r && setValue(r, Number(el.value), false); }
      if (el.type === "color") setColor(el.value.toLowerCase());
    }
    function onChange(e) {
      const el = e.target, rowEl = el.closest(".tw-row");
      if (rowEl && el.type === "text") {
        const r = o.rows.find((x) => x.key === rowEl.dataset.row), v = Number(el.value.replace(",", "."));
        if (r) { if (el.value.trim() && Number.isFinite(v)) setValue(r, v, true); el.value = H.format(r, valueOf(r)); }
      }
      if (el.type === "range" && o.live) flush();
      if (el.type === "text" && el.closest(".tw-hex")) {
        const v = el.value.trim(), hex = (v.startsWith("#") ? v : "#" + v).toLowerCase();
        if (/^#[0-9a-f]{6}$/.test(hex)) setColor(hex); else el.value = (o.ballColor() || "").toUpperCase();
      }
    }
    function onKey(e) {
      if (!host.isConnected) return;
      if (e.key === "Escape") {
        e.preventDefault(); e.stopPropagation();
        if (o.back) { if (o.live) flush(); o.back.run(); } else o.close?.();
        return;
      }
      if (e.key === "Enter" && host.contains(e.target) && e.target.matches?.('input[type="text"]')) e.target.blur();
    }
    function onOver(e) {
      const rowEl = e.target.closest?.(".tw-row"), f = rowEl ? rowEl.dataset.field : null;
      if (f === t.active || (!rowEl && e.type === "pointerover" && t.pinned)) return;
      if (e.type === "pointerdown") t.pinned = !!rowEl;
      host.querySelectorAll(".tw-row.is-active").forEach((x) => x.classList.remove("is-active"));
      rowEl?.classList.add("is-active");
      t.active = f; queue();
    }
    host.addEventListener("click", onClick);
    host.addEventListener("input", onInput);
    host.addEventListener("change", onChange);
    host.addEventListener("pointerover", onOver);
    host.addEventListener("pointerdown", onOver);
    window.addEventListener("keydown", onKey, true);
    t.ro = new ResizeObserver(() => { fit(); queue(); });
    t.ro.observe(host);
    render();
    return {
      redraw: queue,
      flush,
      setRows(rows, values) { o.rows = shownRows(rows); if (values) t.values = { ...values }; render(); },
      refreshLook() { if (t.tab === "look") { const p = host.querySelector(".tw-panel"); if (p) p.innerHTML = lookHtml(); } syncFoot(); queue(); },
      destroy() {
        if (o.live && t.timer) flush();
        cancelAnimationFrame(t.raf);
        t.ro.disconnect();
        window.removeEventListener("keydown", onKey, true);
        host.removeEventListener("click", onClick);
        host.removeEventListener("input", onInput);
        host.removeEventListener("change", onChange);
        host.removeEventListener("pointerover", onOver);
        host.removeEventListener("pointerdown", onOver);
        host.innerHTML = "";
      },
    };
  }

  // Lobby helpers for the Tune controller.
  const lobbyHelpers = (code) => ({
    project: (v, w, h) => api.project(code, v, w, h, api.getBackdrop()), draw: (x, l, bc) => api.draw(x, l, bc),
    clamp: (r, v) => api.clamp(r, v), format: (r, v) => api.format(r, v), label: (r) => api.label(r), colors: api.colors,
    getBackdrop: () => api.getBackdrop(), setBackdrop: (v) => { api.setBackdrop(v); state.backdrop = api.getBackdrop(); },
  });
  function fitBars(host) {
    const el = host.querySelector(".tw-tune");
    if (!el || !root) return;
    const top = root.getBoundingClientRect().top;
    const foot = [...document.querySelectorAll("footer, .hall-bottombar")].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 20 && r.height < 120 && r.bottom >= window.innerHeight - 2);
    const bottom = foot.length ? window.innerHeight - Math.min(...foot.map((r) => r.top)) : 0; // no-bottom-bar-v1: nothing below
    el.style.setProperty("--tw-top", Math.max(0, Math.round(top)) + "px");
    el.style.setProperty("--tw-bottom", Math.max(0, Math.round(bottom)) + "px");
  }

  // ---- list page ----------------------------------------------------------------------------
  function sparkline(scores) {
    if (scores.length < 2) return `<p>${scores.length ? "One run so far: your trend starts after the next" : "Play once to start your trend"}</p>`;
    const W = 400, Hh = 64, lo = Math.min(...scores) * .96, hi = Math.max(...scores) * 1.02 || 1;
    const pts = scores.map((v, i) => [4 + i * (W - 8) / (scores.length - 1), Hh - 6 - (v - lo) / (hi - lo || 1) * (Hh - 14)]);
    const best = Math.max(...scores), by = Hh - 6 - (best - lo) / (hi - lo || 1) * (Hh - 14), last = pts[pts.length - 1];
    const area = `M${pts[0][0]},${Hh} ` + pts.map((p) => `L${p[0]},${p[1]}`).join(" ") + ` L${last[0]},${Hh} Z`;
    return `<svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" aria-label="Score trend, last ${scores.length} runs">
      <defs><linearGradient id="twg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4655" stop-opacity=".28"/><stop offset="1" stop-color="#ff4655" stop-opacity="0"/></linearGradient></defs>
      <line x1="0" x2="${W}" y1="${by}" y2="${by}" stroke="#ffffff22" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      <path d="${area}" fill="url(#twg)"/>
      <polyline points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="#ff4655" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <circle cx="${last[0]}" cy="${last[1]}" r="4" fill="#fff" stroke="#ff4655" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function isCustom(code) {
    const t = api.tunables(code);
    return !!t && t.rows.some((r) => t.values[r.key] != null && Math.abs(t.values[r.key] - r.def) > 1e-9);
  }
  function visibleItems() {
    return state.items.filter((it) => it.match && (filter === "all" || (filter === FAV ? state.favorites.includes(it.shareCode) : filter === MINE ? it.doc === "ready" && isCustom(it.shareCode) : it.facts?.skill === filter)));
  }
  // da-v2-targets (DA v2 board 10, 15 Dec 2026): the picked task big on the left (its own preview, best, trend,
  // settings, Play), every task as a row on the right with filters.
  function bars(scores) {
    if (!scores.length) return `<div class="tw-none">Not played yet. Your first run sets the record to beat.</div>`;
    const last = scores.slice(-10), best = Math.max(...scores), lo = Math.min(...last) * .8, hi = Math.max(...last);
    const pb = last.lastIndexOf(best);
    return `<span class="tw-lbl">Last ${last.length} run${last.length === 1 ? "" : "s"} · gold = record</span>
      <div class="tw-bars" aria-label="Scores of the last ${last.length} runs">${last.map((v, i) => `<i class="${i === pb ? "is-pb" : i === last.length - 1 ? "is-last" : ""}" style="height:${Math.round(20 + 80 * (v - lo) / (hi - lo || 1))}%" title="${num(v)}"></i>`).join("")}</div>`;
  }
  function settingsOf(code) {
    const tn = api.tunables(code);
    if (!tn) return [];
    return shownRows(tn.rows).slice(0, 4).map((r) => { const v = tn.values[r.key] ?? r.def; return [api.label(r), api.format(r, v) + (r.unit || "")]; });
  }
  function picked(items) {
    return items.find((it) => it.shareCode === state.selected) || state.items.find((it) => it.shareCode === state.selected) || items[0] || null;
  }
  function hero(it) {
    if (!it) return `<section class="tw-hero is-empty"><div class="tw-none">Pick a task on the right.</div></section>`;
    const f = it.facts, fav = state.favorites.includes(it.shareCode), custom = it.doc === "ready" && isCustom(it.shareCode);
    const facts = it.doc === "ready" ? settingsOf(it.shareCode) : [];
    return `<section class="tw-hero" data-code="${esc(it.shareCode)}" aria-label="Selected task">
      <div class="tw-stagebox"><canvas data-pv="${esc(it.shareCode)}" data-big></canvas></div>
      <div class="tw-hero-id">
        <div class="tw-eyebrow">${f ? `<span>${esc(f.skill)} · ${esc(f.form)} · ${esc(f.length)}</span>` : ""}${custom ? `<em>Your version</em>` : ""}</div>
        <h1>${esc(it.name)}</h1>
        <p>${esc(it.description || f?.summary || "")}</p>
      </div>
      <div class="tw-hero-low">
        <div class="tw-perf">
          <div class="tw-nums"><div class="is-best"><span class="tw-lbl">Best</span><b class="${it.best == null ? "is-none" : ""}">${num(it.best)}</b></div>
            <div><span class="tw-lbl">Accuracy</span><b>${it.accuracy == null ? "—" : Math.round(it.accuracy) + "%"}</b></div>
            <div><span class="tw-lbl">Runs</span><b>${it.attempts}</b></div></div>
          <div class="tw-trend">${bars(it.scores)}</div>
        </div>
        <div class="tw-set"><span class="tw-lbl">Settings, as seen on screen</span>
          ${facts.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}
          <button type="button" class="tw-tunebtn" data-act="tune" ${it.doc === "ready" ? "" : 'aria-disabled="true"'}>Tune these settings ›</button></div>
        <div class="tw-go">
          <button type="button" class="tw-favbtn${fav ? " is-on" : ""}" data-act="fav" aria-pressed="${fav}">${fav ? "★" : "☆"} Favorite</button>
          <button type="button" class="tw-play" data-act="play" ${state.paused ? 'aria-disabled="true"' : ""}>Play${f?.length ? ` · ${esc(f.length)}` : ""}</button>
          <span>or press Enter</span>
        </div>
      </div>
    </section>`;
  }
  function row(it, on) {
    const f = it.facts, fav = state.favorites.includes(it.shareCode), custom = it.doc === "ready" && isCustom(it.shareCode);
    return `<button type="button" role="option" aria-selected="${on}" class="tw-item${on ? " is-on" : ""}" data-code="${esc(it.shareCode)}">
      <span class="tw-thumb"><canvas data-pv="${esc(it.shareCode)}"></canvas></span>
      <span class="tw-item-txt"><b>${esc(it.name)}</b><small>${f ? `${esc(f.skill)} · ${esc(f.form)} · ${esc(f.length)}` : ""}${custom ? " · your version" : ""}</small>
        <em class="${it.best == null ? "" : "is-best"}">${it.best == null ? "New · not played yet" : `Best ${num(it.best)} · ${it.attempts} run${it.attempts === 1 ? "" : "s"}`}</em></span>
      <i class="tw-star${fav ? " is-on" : ""}" aria-label="${fav ? "Favorite" : ""}">★</i>
    </button>`;
  }
  function renderList() {
    const skills = [...new Set(state.items.map((it) => it.facts?.skill).filter(Boolean))];
    if (filter !== "all" && filter !== FAV && filter !== MINE && !skills.includes(filter)) filter = "all";
    const chip = (key, label, n) => `<button type="button" role="radio" data-filter="${esc(key)}" aria-checked="${filter === key}" class="${filter === key ? "is-on" : ""}">${esc(label)}${n != null ? ` <i>${n}</i>` : ""}</button>`;
    const items = visibleItems(), q = state.query.trim();
    const mine = state.items.filter((it) => it.doc === "ready" && isCustom(it.shareCode)).length;
    let list;
    if (state.status === "loading") list = `<div class="tw-none">Loading target tasks…</div>`;
    else if (state.status === "error") list = `<p class="tw-note">Could not load target tasks. <button type="button" data-act="retry">Try again</button></p>`;
    else if (!items.length) list = `<div class="tw-none">${q ? "No matching target tasks." : filter === FAV ? "No favorites yet: pick a task and press Favorite." : filter === MINE ? "No tuned task yet." : "No target tasks yet."}</div>`;
    else { const cur = picked(items); list = items.map((it) => row(it, it === cur)).join(""); }
    root.innerHTML = `<div class="tw-page">
      ${hero(state.status === "ready" || state.items.length ? picked(items) : null)}
      <aside class="tw-aside" aria-label="Tasks">
        <div class="tw-aside-head"><h2>Target workshop</h2><span>Aim basics, no map</span></div>
        <div class="tw-chips" role="radiogroup" aria-label="Filter">${chip("all", "All", state.items.length)}${skills.map((s) => chip(s, s, state.items.filter((it) => it.facts?.skill === s).length)).join("")}${chip(MINE, "Yours", mine)}${chip(FAV, "Favorites", state.favorites.filter((c) => state.items.some((it) => it.shareCode === c)).length)}</div>
        ${q ? `<p class="tw-note">Search "${esc(q)}" · ${items.length} tasks <button type="button" data-act="clear">Clear search</button></p>` : ""}
        <div class="tw-list" role="listbox" aria-label="Tasks">${list}</div>
        <p class="tw-tip">Make it yours: open <b>Tune</b> on any task, change the size or spacing, then <b>Save &amp; play</b>. Your version shows up here.</p>
      </aside></div>`;
    queueDraw();
  }
  function queueDraw() {
    if (drawQueued) return;
    drawQueued = requestAnimationFrame(() => { drawQueued = 0; drawAll(); });
  }
  function drawAll() {
    if (!root || !state) return;
    if (tune) { tune.redraw(); return; }
    for (const cv of root.querySelectorAll("canvas[data-pv]")) {
      const code = cv.dataset.pv, it = state.items.find((x) => x.shareCode === code);
      if (!it || it.doc !== "ready") continue;
      const tn = api.tunables(code);
      paint(cv, (v, w, h) => api.project(code, v, w, h, state.backdrop), api.draw, tn ? tn.values : {}, state.ballColor, state.backdrop);
    }
  }

  // ---- lobby Tune page ----------------------------------------------------------------------
  function openTune(code) {
    const tn = api.tunables(code), it = state.items.find((x) => x.shareCode === code);
    if (!tn) return;
    api.select(code);
    root.innerHTML = "";
    const host = document.createElement("div");
    root.appendChild(host);
    tune = createTune(host, {
      title: it?.name, tag: it?.facts ? `${it.facts.skill} / ${it.facts.form} · ${it.facts.length}` : "",
      rows: tn.rows, values: tn.values, h: lobbyHelpers(code), fitBars,
      ballColor: () => state.ballColor, setBallColor: (c) => { api.setBallColor(c); state.ballColor = c; },
      live: (v) => api.tunables(code)?.set(v),
      help: "Runs with changed settings still go into Training History.",
      primary: { label: "Save & play", ready: () => !state.paused, run: () => { closeTune(); api.play(code); } },
      back: { label: "Back to Target Workshop", run: () => closeTune() },
      close: null,
    });
    tune.code = code;
  }
  function closeTune() {
    if (!tune) return;
    const t = tune; tune = null;
    t.destroy();
    if (root) renderList();
  }

  function onClick(e) {
    if (tune) return;
    const t = e.target.closest("button, [data-code]");
    if (!t || !root.contains(t)) return;
    if (t.matches("[data-filter]")) { filter = t.dataset.filter; renderList(); return; }
    const act = t.dataset.act;
    if (act === "retry") return api.retry();
    if (act === "clear") return api.clearQuery();
    const cardEl = t.closest("[data-code]");
    if (!cardEl) return;
    const code = cardEl.dataset.code;
    if (act === "fav") { api.favorite(code); return; }
    if (act === "tune") { if (t.getAttribute("aria-disabled") !== "true") openTune(code); return; }
    if (act === "play") { if (!state.paused) api.play(code); return; }
    if (code !== state.selected) api.select(code);
  }
  function onKey(e) {
    if (tune || !root?.isConnected) return;
    if (e.key !== "Enter" || e.repeat || state.paused) return;
    const t = e.target, free = t === document.body || (t.closest?.(".tw-item") && root.contains(t));
    const code = root.querySelector(".tw-hero[data-code]")?.dataset.code;
    if (free && code && root.offsetParent !== null) { e.preventDefault(); api.play(code); }
  }

  // ---- lifecycle ----------------------------------------------------------------------------
  function mount(el, a) {
    if (a) api = a;
    if (!el) { unmount(); return; }
    if (el === root) return;
    unmount();
    injectCss();
    root = el;
    root.addEventListener("click", onClick);
    window.addEventListener("keydown", onKey, true);
    resizeObs = new ResizeObserver(() => queueDraw());
    resizeObs.observe(root);
    update(api.state());
  }
  function unmount() {
    if (!root) return;
    if (tune) { const t = tune; tune = null; t.destroy(); }
    resizeObs?.disconnect(); resizeObs = null;
    window.removeEventListener("keydown", onKey, true);
    root.removeEventListener("click", onClick);
    root = null;
  }
  function update(s) {
    state = s;
    if (!root || !api) return;
    for (const it of s.items) if (!requested.has(it.shareCode)) { requested.add(it.shareCode); api.ensure(it.shareCode); }
    if (tune) {
      if (!s.items.some((it) => it.shareCode === tune.code)) closeTune();
      else tune.redraw();
      return;
    }
    renderList();
  }

  // ---- in-round Parameters window (the game's TunablesDialog, marker aim-tw-dialog) ----------
  // ctx = { props (rows, values, doc, mode "pause"|"start", localProgress, title, ballColor),
  //         emit(name, payload), helpers {project, draw, clamp, format, label, colors, getBackdrop, setBackdrop} }
  function dialog(el, ctx) {
    injectCss();
    const P = ctx.props, mode = P.mode;
    const same = (a, b) => {
      for (const x of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
        const p = a?.[x], q = b?.[x];
        if (p == null && q == null) continue;
        if (p == null || q == null || Math.abs(p - q) > 1e-9) return false;
      }
      return true;
    };
    const wrap = document.createElement("div");
    wrap.className = "tw-modal";
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.dataset.role = "tunables-dialog"; wrap.dataset.mode = mode;
    el.appendChild(wrap);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) ctx.emit("close"); });
    const ranked = !!P.localProgress;
    const c = createTune(wrap, {
      title: P.title, tag: "", rows: P.rows, values: P.values || {}, h: ctx.helpers,
      ballColor: () => ctx.props.ballColor ?? null,
      setBallColor: (col) => {
        // Saved colour (used when a drill loads) + the round's display setting (live). Worker Test's
        // game thread only sees the display setting through a forwarded storage event.
        ctx.helpers.setColor?.(col);
        ctx.emit("update:ballColor", col);
        setTimeout(() => window.__aimWorkerStorageEvent?.("al-display-settings-v1"), 30);
      },
      live: mode === "pause" ? null : (v) => ctx.emit("update", v),
      help: mode === "pause" ? "Changes apply when the drill restarts." : ranked ? "Runs with changed settings still go into Training History." : "",
      note: (v, n) => {
        if (mode === "pause") return same(v, ctx.props.values) ? { text: "Same as this run" } : { text: ranked ? "Restart to use the new settings" : "After restarting with these, the run is unranked", warn: !ranked && n > 0 };
        if (!ranked && n > 0) return { text: `${n} changed: this run is unranked`, warn: true };
        return null;
      },
      primary: mode === "pause"
        ? { label: "Restart with new settings", ready: (v) => !same(v, ctx.props.values), run: (v) => ctx.emit("apply", v) }
        : mode === "start" ? { label: "Start training", run: () => ctx.emit("start") }
        : { label: "Done", run: () => ctx.emit("close") },
      back: null,
      close: () => ctx.emit("close"),
    });
    return {
      refresh() { c.refreshLook(); },
      destroy() { c.destroy(); wrap.remove(); },
    };
  }

  window.__aimTargetWorkshop = { mount, update, dialog };
  // The lobby may have mounted the tab before this script ran.
  const late = document.querySelector(".tw-root");
  if (late && window.__aimTWApi) mount(late, window.__aimTWApi);
})();
