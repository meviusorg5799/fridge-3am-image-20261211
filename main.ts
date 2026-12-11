// One Image: The Fridge at 3 A.M.
// Copies the pre-rendered entry image to the output directory, enforcing the
// competition gate (whole PNG, <= 1,048,576 bytes, <= 1024x1024 pixels).
// Node 22 stdlib only, deterministic, offline.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_DIMENSION = 1024;

const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, "entry.png");

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, "entry.png");

if (!existsSync(sourcePath)) {
  console.error(`error: source image not found: ${sourcePath}`);
  process.exit(1);
}

const size = statSync(sourcePath).size;
if (size > MAX_BYTES) {
  console.error(`error: entry.png is ${size} bytes, over the 1,048,576 byte limit`);
  process.exit(1);
}

const header = readFileSync(sourcePath);
// PNG signature (8 bytes) + IHDR chunk: width at offset 16, height at offset 20.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (header.length < 24 || !header.subarray(0, 8).equals(PNG_SIGNATURE)) {
  console.error("error: entry.png is not a valid PNG file");
  process.exit(1);
}
const width = header.readUInt32BE(16);
const height = header.readUInt32BE(20);
// The 4 bytes at offset 12 must name the IHDR chunk; anything else is not a
// well-formed PNG even if the signature matches.
if (header.toString("ascii", 12, 16) !== "IHDR") {
  console.error("error: entry.png has no IHDR chunk");
  process.exit(1);
}
if (width === 0 || height === 0) {
  console.error("error: entry.png has zero width or height");
  process.exit(1);
}
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  console.error(`error: entry.png is ${width}x${height}, over the 1024x1024 limit`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(sourcePath, outPath);
console.log(`wrote ${outPath} (${width}x${height}, ${size} bytes)`);
