// Converts originals in assets-src/ (gitignored, never committed) into
// metadata-free AVIF + WebP in public/images/, and prints the snippet to
// paste into content.ts with the right width and height.
//
//   npm run images            all files in assets-src/
//   npm run images -- 1600    cap the long edge (default 2000px)
import { readdir, mkdir } from "node:fs/promises";
import { join, parse } from "node:path";
import sharp from "sharp";

const SRC = "assets-src";
const OUT = "public/images";
const MAX = Number(process.argv[2]) || 2000;

await mkdir(OUT, { recursive: true });
const files = (await readdir(SRC).catch(() => [])).filter((f) => /\.(jpe?g|png|heic|tiff?|webp)$/i.test(f));
if (!files.length) console.log(`Put originals in ${SRC}/ first.`);

for (const file of files) {
  const { name } = parse(file);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  // .rotate() applies the camera's orientation before the metadata is dropped.
  // sharp writes no EXIF, GPS, XMP or ICC unless asked to, and we never ask.
  const base = sharp(join(SRC, file)).rotate().resize(MAX, MAX, { fit: "inside", withoutEnlargement: true });
  const avif = await base.clone().avif({ quality: 55, effort: 6 }).toFile(join(OUT, `${slug}.avif`));
  await base.clone().webp({ quality: 78 }).toFile(join(OUT, `${slug}.webp`));
  console.log(`image: { src: "/images/${slug}.webp", alt: "…", width: ${avif.width}, height: ${avif.height} },`);
}
