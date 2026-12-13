// sound-levels-v1 (13 Dec 2026): every skin sound as loud as the base one of its kind. Measures each sound file of the
//   skin folders in app/site/media/ (loudness = the loudest 0.4 s, in dB) and writes app/site/aim-audio/levels.json:
//   the gain that brings it to the level of the reference below. app/sound-levels.js applies it when the sound is
//   decoded, so the files are not changed and every code path that plays them is covered.
//   References: fire = the base Vandal shot, killN = base kill N, equip/reload = base Vandal, melee = Tactical Knife,
//   inspect and finisher = the median of the skins (no base one). tailN follows fireN of its folder.
//   Gains are kept between -20 dB and +12 dB, and never push a sound's peak over 0.98 (no clipping).
//   Rerun after adding a skin sound (npm test fails until then):
//   cd app && npx electron ../tools/measure-sound-levels.cjs
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'app/site');
const OUT = path.join(SITE, 'aim-audio/levels.json');
// media folders that are not skins: other guns, the references themselves, hit sounds
const NOT_SKINS = new Set(['bandit', 'warden', 'headhunter', 'tour-de-force', 'bucky-alt', 'hit-sounds', 'sniper-scope',
  'silkleaf-fan', 'default-kills', 'default-vandal', 'default-phantom', 'default-operator', 'melee-tactical']);
const MELEE = folder => folder.startsWith('melee-') || folder === 'blackmarket-butterfly' || folder === 'prime-axe';
// kind of a file from its name; null = left as it is
function kindOf(folder, file) {
  const n = file.replace(/\.(wav|mp3|ogg)$/i, '');
  if (/^fire(-?\d)?$/.test(n)) return 'fire';
  if (/^kill[1-5]$/.test(n)) return n;
  if (/^tail[1-5]$/.test(n)) return 'tail';
  if (/^attack\d/.test(n)) return 'melee-attack';
  if (n === 'heavy') return 'melee-heavy';
  if (n === 'equip') return MELEE(folder) ? 'melee-equip' : 'equip';
  if (n === 'reload') return 'reload';
  if (n.startsWith('inspect')) return 'inspect';
  if (n === 'finisher') return 'finisher';
  return null;
}
const REFERENCES = {
  fire: '/aim-audio/default-weapons/vandal.ogg',
  ...Object.fromEntries([1, 2, 3, 4, 5].map(n => ['kill' + n, `/media/default-kills/kill${n}.mp3`])),
  equip: '/media/default-vandal/equip.wav', reload: '/media/default-vandal/reload.wav',
  'melee-attack': '/media/melee-tactical/attack1.wav', 'melee-heavy': '/media/melee-tactical/heavy.wav', 'melee-equip': '/media/melee-tactical/equip.wav',
};
const MIN_DB = -20, MAX_DB = 12, MAX_PEAK = 0.98;

function skinFiles() {
  const out = [];
  for (const folder of fs.readdirSync(path.join(SITE, 'media')).sort()) {
    const dir = path.join(SITE, 'media', folder);
    if (NOT_SKINS.has(folder) || !fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).sort()) {
      const kind = /\.(wav|mp3|ogg)$/i.test(file) && kindOf(folder, file);
      if (kind) out.push({ url: `/media/${folder}/${file}`, folder, kind });
    }
  }
  return out;
}
module.exports = { skinFiles, kindOf, NOT_SKINS };

// in the page: loudness (dB of the loudest 0.4 s, channels mixed) and peak of one file
const MEASURE = `async (b64) => {
  const ctx = new OfflineAudioContext(1, 48000, 48000);
  const buf = await ctx.decodeAudioData(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer);
  const len = buf.length, mono = new Float32Array(len);
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) mono[i] += d[i] / buf.numberOfChannels; }
  let peak = 0; const sq = new Float64Array(len + 1);
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i])); }
  for (let i = 0; i < len; i++) sq[i + 1] = sq[i] + mono[i] * mono[i];
  const win = Math.min(len, Math.round(buf.sampleRate * 0.4)); let best = 0;
  for (let i = 0; i + win <= len; i += 240) best = Math.max(best, (sq[i + win] - sq[i]) / win);
  return { db: 10 * Math.log10(best || 1e-12), peak };
}`;

if (process.versions.electron) { // run by Electron; plain node (the test) only reads skinFiles
  const { app, BrowserWindow } = require('electron');
  app.whenReady().then(async () => {
    const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
    await win.loadURL('about:blank');
    const measure = url => win.webContents.executeJavaScript(`(${MEASURE})(${JSON.stringify(fs.readFileSync(path.join(SITE, url)).toString('base64'))})`);
    const ref = {};
    for (const [kind, url] of Object.entries(REFERENCES)) ref[kind] = (await measure(url)).db;
    const files = skinFiles();
    for (const f of files) Object.assign(f, await measure(f.url));
    const median = kind => { const l = files.filter(f => f.kind === kind).map(f => f.db).sort((a, b) => a - b); return l[Math.floor(l.length / 2)]; };
    ref.inspect = median('inspect'); ref.finisher = median('finisher');
    const gainDb = f => Math.min(MAX_DB, Math.max(MIN_DB, ref[f.kind] - f.db), 20 * Math.log10(MAX_PEAK / (f.peak || 1)));
    for (const f of files) if (f.kind !== 'tail') f.gain = gainDb(f);
    // a tail (Holo Meridian) is part of its shot: same gain as fireN of the folder
    for (const f of files) if (f.kind === 'tail') f.gain = files.find(x => x.url === f.url.replace(/tail(\d)\.\w+$/, 'fire$1.wav'))?.gain ?? 0;
    const gain = Object.fromEntries(files.map(f => [f.url, Math.abs(f.gain) < 0.5 ? 1 : +Math.pow(10, f.gain / 20).toFixed(3)]));
    fs.writeFileSync(OUT, JSON.stringify({
      note: 'tools/measure-sound-levels.cjs: gain applied to each skin sound when decoded (app/sound-levels.js)',
      referenceDb: Object.fromEntries(Object.entries(ref).map(([k, v]) => [k, +v.toFixed(1)])), gain,
    }, null, 1) + '\n');
    const spread = l => l.length ? `${Math.min(...l).toFixed(1)}..${Math.max(...l).toFixed(1)} dB` : '-';
    console.log(`${files.length} skin sounds; gains ${spread(files.map(f => f.gain))}; written ${path.relative(process.cwd(), OUT)}`);
    app.exit(0);
  });
}
