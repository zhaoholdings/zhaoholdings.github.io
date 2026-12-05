// Renders public/og.png (1200×630), the image shown when the link is shared:
// the name in Newsreader, bottom-left, on ink. Uses the site's own font file.
// Needs Playwright with Chromium: run as NODE_PATH="$(npm root -g)" npm run og
// if Playwright is installed globally.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import sharp from "sharp";

// CommonJS resolution, so a globally installed Playwright works via NODE_PATH.
const { chromium } = createRequire(import.meta.url)("playwright");

const font = (await readFile("public/fonts/newsreader.woff2")).toString("base64");
const html = `<!doctype html><html><head><style>
@font-face { font-family: N; src: url(data:font/woff2;base64,${font}) format("woff2"); font-weight: 300 400; }
html, body { margin: 0; width: 1200px; height: 630px; background: #090909; }
h1 { position: absolute; left: 80px; bottom: 76px; margin: 0; color: #eae8e2;
     font: 300 168px/1 N; font-variation-settings: "opsz" 72; letter-spacing: -0.035em; }
</style></head><body><h1>darren zhao</h1></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const shot = await page.screenshot({ type: "png" });
await browser.close();

// Re-encode through sharp: strips anything Chromium embeds.
await sharp(shot).png({ compressionLevel: 9 }).toFile("public/og.png");
console.log("wrote public/og.png");
