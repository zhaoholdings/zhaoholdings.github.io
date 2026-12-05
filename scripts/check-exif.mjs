// Fails the build if any image that will be published carries EXIF, GPS,
// XMP or IPTC metadata. Runs on every build, locally and in CI.
import { readdir } from "node:fs/promises";
import { join, extname } from "node:path";
import sharp from "sharp";

const IMAGE = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".tif", ".tiff", ".heic"]);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (IMAGE.has(extname(entry.name).toLowerCase())) yield p;
  }
}

const bad = [];
let count = 0;
for (const dir of ["public", "dist"]) {
  for await (const file of walk(dir)) {
    count++;
    const meta = await sharp(file).metadata();
    const found = ["exif", "xmp", "iptc"].filter((k) => meta[k]);
    if (found.length) bad.push(`${file} (${found.join(", ")})`);
  }
}

if (bad.length) {
  console.error("Images with metadata — run `npm run images` or strip them:\n  " + bad.join("\n  "));
  process.exit(1);
}
console.log(`checked ${count} images: no EXIF, GPS, XMP or IPTC metadata`);
