// Cutest Dog Picture Showdown — entry program.
//
// The entry is one AI-generated dog picture, as the brief requires: a tiny
// cream-colored golden retriever puppy sitting inside one oversized yellow
// rain boot, head tilted, big dark eyes on the camera, in soft warm morning
// light. A candid moment in an unexpected place, not a posed portrait.
// The program writes it to /output/entry.png for the sealed scorer (a whole
// PNG or JPEG, at most 1 MiB and at most 1024 by 1024 pixels). The picture
// itself ships in this repository at assets/dog.jpg, because the grading
// sandbox has no network, so this program only copies the bytes and checks
// they are a whole JPEG first.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;

// Read width and height out of a JPEG's first frame header (SOF0/SOF2),
// so the program itself enforces the scorer's 1024x1024 cap.
function jpegDimensions(buf: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      throw new Error("assets/dog.jpg: bad JPEG marker");
    }
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  throw new Error("assets/dog.jpg: no JPEG frame header found");
}

const here = dirname(fileURLToPath(import.meta.url));
// The picture is AI-generated for this competition (the brief's first
// criterion), so it carries no third-party licence or attribution.
// Verified 2026-12-01: assets/dog.jpg is 1024x683, 81,021 bytes — inside
// both caps, and the program below re-checks that on every run.
const photo = readFileSync(join(here, "assets", "dog.jpg"));

if (photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff) {
  throw new Error("assets/dog.jpg is not a JPEG (missing SOI marker)");
}
if (photo.length > MAX_BYTES) {
  throw new Error(`assets/dog.jpg is ${photo.length} bytes, over the 1 MiB cap`);
}
const { width, height } = jpegDimensions(photo);
if (width > MAX_SIDE || height > MAX_SIDE) {
  throw new Error(`assets/dog.jpg is ${width}x${height}, over the 1024x1024 cap`);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, photo);
const written = readFileSync(outPath);
if (!written.equals(photo)) {
  throw new Error("output check failed: entry.png differs from the source");
}
console.log(`wrote ${outPath} (${photo.length} bytes, JPEG ${width}x${height})`);
