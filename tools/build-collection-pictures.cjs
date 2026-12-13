// collection-framed-pictures-v1 (13 Dec 2026): one picture per Collection skin, all framed the same way and as sharp as
//   we have. For each skin, the source with the most pixels across the gun wins: our render (/aim-ui/collection/
//   <gun>--<skin>.webp|png) or the official one (info.json, tools/import-skin-info.cjs). It is cropped to the gun with
//   the same margin on every side, never resized (no blur), and saved as
//   app/site/aim-ui/collection/framed/<gun>--<skin>.webp + framed.json (path and width, read by app/collection.js).
//   Runs in Electron (Chromium decodes and encodes WebP; no image library needed):
//   cd app && npx electron ../tools/build-collection-pictures.cjs
// collection-framed-pictures-v2 (13 Dec 2026): a third source, the official picture upscaled by Real-ESRGAN
//   (realesrgan-x4plus, x4 then brought back to 1024 px wide). The tool is not part of the project: download
//   realesrgan-ncnn-vulkan-20220424-windows.zip (xinntao/Real-ESRGAN, release v0.2.5.0, with its models folder), then
//   cd app && npx electron ../tools/build-collection-pictures.cjs --esrgan=C:/path/to/realesrgan-ncnn-vulkan.exe
// collection-framed-pictures-v3 (13 Dec 2026): when the upscaled official picture exists it is the only source, so every
//   skin looks the same way; our render or the plain official picture only for skins without one (Half Life Crowbar).
//   Without --esrgan the pictures are built from the two other sources only (and lose the upscaled ones).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app/site/aim-ui/collection');
const MARGIN = 0.04; // of the gun's width, on every side
const AI_WIDTH = 1024;
const ESRGAN = process.argv.find(a => a.startsWith('--esrgan='))?.slice(9);
const temp = [];

// every official picture upscaled x4 in one run of Real-ESRGAN (GPU), in a temp folder: uuid.png -> path
function upscaleOfficial(files) {
  const os = require('os'), { execFileSync } = require('child_process');
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'aim-esrgan-')), input = path.join(work, 'in'), output = path.join(work, 'out');
  temp.push(work); fs.mkdirSync(input); fs.mkdirSync(output);
  for (const f of files) fs.copyFileSync(f, path.join(input, path.basename(f)));
  execFileSync(ESRGAN, ['-i', input, '-o', output, '-n', 'realesrgan-x4plus', '-m', path.join(path.dirname(ESRGAN), 'models'), '-f', 'png'], { stdio: 'ignore' });
  return Object.fromEntries(files.map(f => [f, path.join(output, path.basename(f))]).filter(([, out]) => fs.existsSync(out)));
}

function collection() {
  const src = fs.readFileSync(path.join(ROOT, 'app/collection.js'), 'utf8');
  return new Function(src.slice(src.indexOf('const IMG ='), src.indexOf('const equipped =')) + ';return { IMG, WEAPONS }')();
}
const local = url => path.join(DIR, url.replace(/^\/aim-ui\/collection\//, ''));
const dataUrl = file => `data:image/${file.endsWith('.png') ? 'png' : 'webp'};base64,` + fs.readFileSync(file).toString('base64');

// in the page: gun box of each source, the widest one cropped with its margin, as WebP
const FRAME = `async (sources, margin) => {
  const box = async ({ url, width }) => {
    let image = await createImageBitmap(await (await fetch(url)).blob());
    const scale = width ? width / image.width : 1, w = Math.round(image.width * scale), h = Math.round(image.height * scale);
    const c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, w, h);
    if (scale !== 1) image = c;
    const d = g.getImageData(0, 0, w, h).data;
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { image, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  const boxes = []; for (const s of sources) boxes.push(await box(s));
  const best = boxes.reduce((a, b) => b.w > a.w ? b : a), pad = Math.round(best.w * margin);
  const out = new OffscreenCanvas(best.w + 2 * pad, best.h + 2 * pad);
  out.getContext('2d').drawImage(best.image, best.x0, best.y0, best.w, best.h, pad, pad, best.w, best.h);
  const bytes = new Uint8Array(await (await out.convertToBlob({ type: 'image/webp', quality: 0.92 })).arrayBuffer());
  let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { from: boxes.indexOf(best), width: out.width, height: out.height, webp: btoa(bin) };
}`;

async function main() {
  const { app, BrowserWindow } = require('electron');
  await app.whenReady();
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL('about:blank');
  const { IMG, WEAPONS } = collection();
  const info = JSON.parse(fs.readFileSync(path.join(DIR, 'info.json'), 'utf8'));
  fs.mkdirSync(path.join(DIR, 'framed'), { recursive: true });
  const manifest = {}, from = { render: 0, official: 0, 'official-ai': 0 };
  const officialFiles = [...new Set(Object.values(info.skins).map(s => s.image && local(s.image)).filter(f => f && fs.existsSync(f)))];
  const upscaled = ESRGAN ? upscaleOfficial(officialFiles) : {};
  if (ESRGAN) console.log(`Real-ESRGAN: ${Object.keys(upscaled).length}/${officialFiles.length} official pictures upscaled`);
  for (const w of WEAPONS) for (const s of w.skins) {
    const key = `${w.id}/${s.id}`, ours = local(IMG(w.id, s.id)), theirs = info.skins[key]?.image && local(info.skins[key].image);
    const sources = [
      { kind: 'render', file: ours }, { kind: 'official', file: theirs },
      { kind: 'official-ai', file: theirs && upscaled[theirs], width: AI_WIDTH },
    ].filter(x => x.file && fs.existsSync(x.file));
    // collection-framed-pictures-v3: one style for every skin, the upscaled official picture; the others only without it
    const ai = sources.find(x => x.kind === 'official-ai'); if (ai) sources.splice(0, sources.length, ai);
    if (!sources.length) throw new Error(`${key}: no picture`);
    const r = await win.webContents.executeJavaScript(`(${FRAME})(${JSON.stringify(sources.map(x => ({ url: dataUrl(x.file), width: x.width })))}, ${MARGIN})`);
    const name = `framed/${w.id}--${s.id}.webp`;
    fs.writeFileSync(path.join(DIR, name), Buffer.from(r.webp, 'base64'));
    manifest[key] = { src: `/aim-ui/collection/${name}`, width: r.width, height: r.height, from: sources[r.from].kind };
    from[sources[r.from].kind]++;
  }
  fs.writeFileSync(path.join(DIR, 'framed.json'), JSON.stringify(manifest, null, 1) + '\n');
  const widths = Object.values(manifest).map(m => m.width).sort((a, b) => a - b);
  console.log(`${widths.length} pictures (${Object.entries(from).map(([k, n]) => k + ' ' + n).join(', ')}); width ${widths[0]}..${widths.at(-1)} px, median ${widths[widths.length >> 1]}`);
  for (const t of temp) fs.rmSync(t, { recursive: true, force: true });
  app.exit(0);
}
main().catch(e => { console.error(e); require('electron').app.exit(1); });
