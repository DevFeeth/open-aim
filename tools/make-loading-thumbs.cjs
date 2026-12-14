// Small copies of the loading pictures for the startup screen's narrow strips (startup-screen.js).
// app/site/local/loading/maps/*.cover.webp (1920x1080) -> thumbs/maps/: the centre 480x1080 (a strip shows ~410px of it)
// app/site/local/loading/agents/*.webp (1520x1380)     -> thumbs/agents/: 640px wide (a strip shows it ~430px wide)
// Chromium encodes the WebP (no image library needed). Run from app/: npx electron ../tools/make-loading-thumbs.cjs
const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "app", "site", "local", "loading");
const JOBS = [
  { dir: "maps", match: /\.cover\.webp$/, crop: { w: 480, h: 1080 } },
  { dir: "agents", match: /\.webp$/, width: 640 },
];

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, webPreferences: { webSecurity: false } });
  await win.loadURL("data:text/html,<p>");
  let count = 0, before = 0, after = 0;
  for (const job of JOBS) {
    const out = path.join(ROOT, "thumbs", job.dir);
    fs.mkdirSync(out, { recursive: true });
    for (const name of fs.readdirSync(path.join(ROOT, job.dir)).filter((n) => job.match.test(n))) {
      const src = path.join(ROOT, job.dir, name);
      const b64 = await win.webContents.executeJavaScript(`(async () => {
        const img = await createImageBitmap(await (await fetch(${JSON.stringify("file:///" + src.replace(/\\/g, "/"))})).blob());
        const job = ${JSON.stringify(job)};
        let sx = 0, sy = 0, sw = img.width, sh = img.height, w, h;
        if (job.crop) { w = Math.min(job.crop.w, img.width); h = Math.min(job.crop.h, img.height); sx = (img.width - w) / 2; sy = (img.height - h) / 2; sw = w; sh = h; }
        else { w = Math.min(job.width, img.width); h = Math.round(img.height * w / img.width); }
        const c = new OffscreenCanvas(w, h), g = c.getContext("2d");
        g.imageSmoothingQuality = "high";
        g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        const blob = await c.convertToBlob({ type: "image/webp", quality: 0.82 });
        if (blob.type !== "image/webp") throw new Error("no WebP encoder");
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        return btoa(s);
      })()`);
      const buf = Buffer.from(b64, "base64");
      fs.writeFileSync(path.join(out, name), buf);
      count++; before += fs.statSync(src).size; after += buf.length;
    }
  }
  console.log(`${count} thumbs: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
  app.quit();
}).catch((e) => { console.error(e); process.exit(1); });
