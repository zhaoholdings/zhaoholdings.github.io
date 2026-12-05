// Renders public/poster.avif and poster.webp: the opening frame of the 3D
// object, used before the live scene loads and as its fallback. Renders the
// real scene, so re-run this after changing anything in src/three/.
//
//   npm run build && npm run preview   (in another terminal)
//   NODE_PATH="$(npm root -g)" npm run poster
import { createRequire } from "node:module";
import sharp from "sharp";

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
await page.goto("http://localhost:4173/?poster", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.posterReady === true, null, { timeout: 60000 });
await page.waitForTimeout(500);
const png = await page.screenshot({ omitBackground: true });
await browser.close();

await sharp(png).avif({ quality: 60, effort: 6 }).toFile("public/poster.avif");
await sharp(png).webp({ quality: 82, alphaQuality: 90 }).toFile("public/poster.webp");
console.log("wrote public/poster.avif and public/poster.webp");
