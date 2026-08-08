#!/usr/bin/env node
/**
 * Explode a PMTiles archive into a plain XYZ pyramid under public/tiles/{z}/{x}/{y}.pbf.
 *
 * WHY NOT JUST SERVE THE .pmtiles FILE? Because it cannot work on GitHub Pages. PMTiles is
 * built entirely on HTTP range requests, and Pages compresses `application/octet-stream`
 * and then slices the COMPRESSED representation. Measured on this very site:
 *
 *   curl -r 100-199 ...                            -> content-range: bytes 100-199/14377
 *   curl -r 100-199 -H 'Accept-Encoding: gzip' ...  -> content-range: bytes 100-199/3680
 *                                                      content-encoding: gzip   <- gunzip fails
 *
 * The second form is what every browser sends. The byte window is taken from the gzip stream,
 * so the client receives 100 bytes of the middle of a deflate block labelled as gzip. Note
 * that a range request WITHOUT the header looks perfectly healthy — which makes a plain
 * `curl -r` test a FALSE GREEN, and is exactly how this nearly shipped. Upstream:
 * github.com/orgs/community/discussions/178318 (reported 2025-10-29, still unanswered).
 *
 * A static pyramid uses ordinary whole-file GETs, where Pages' gzip is transparent and
 * correct. It trades one 28 MB file for ~930 small ones and removes the entire bug class.
 *
 * THE OUTPUT IS COMMITTED. That is deliberate: build.protomaps.com keeps daily planet builds
 * for under 7 days with no stable alias, so a CI job that re-extracted at deploy time would
 * break within a week. Committed tiles make the deploy hermetic.
 *
 *   npm run data:basemap
 */
import { openSync, readSync, closeSync, mkdirSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PMTiles, Compression } from "pmtiles";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, ".cache", "nyc-z14.pmtiles");
const OUT_DIR = join(ROOT, "public", "tiles");

/** The pmtiles JS package ships browser sources (fetch/Blob); this is the Node equivalent. */
class NodeFileSource {
  constructor(path) {
    this.path = path;
    this.fd = openSync(path, "r");
  }
  getKey() {
    return this.path;
  }
  async getBytes(offset, length) {
    const buf = Buffer.alloc(length);
    readSync(this.fd, buf, 0, length, offset);
    return { data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
  }
  close() {
    closeSync(this.fd);
  }
}

async function decompress(buf, compression) {
  if (compression === Compression.None) return buf;
  if (compression === Compression.Gzip) return gunzipSync(Buffer.from(buf));
  throw new Error(`unsupported tile compression: ${compression}`);
}

const source = new NodeFileSource(ARCHIVE);
const archive = new PMTiles(source, undefined, decompress);
const header = await archive.getHeader();

console.log(`Exploding ${ARCHIVE.replace(ROOT + "/", "")}`);
console.log(`  zoom ${header.minZoom}-${header.maxZoom}, ${header.numAddressedTiles} tiles`);

let written = 0;
let bytes = 0;
let sawGzipMagic = false;

// Walk the z/x/y grid covering the archive's own bounds. NOT a scan over PMTiles tile ids:
// those are Hilbert-ordered across zoom levels, so counting up from 0 does not enumerate an
// archive's tiles in any usable way, and `numAddressedTiles` is a count, not a maximum id.
const lonToX = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z);
const latToY = (lat, z) => {
  const rad = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** z);
};

for (let z = header.minZoom; z <= header.maxZoom; z++) {
  const max = 2 ** z - 1;
  const clamp = (n) => Math.min(Math.max(n, 0), max);
  const x0 = clamp(lonToX(header.minLon, z));
  const x1 = clamp(lonToX(header.maxLon, z));
  // Latitude is inverted in Web Mercator tile space: maxLat gives the SMALLER y.
  const y0 = clamp(latToY(header.maxLat, z));
  const y1 = clamp(latToY(header.minLat, z));
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      const tile = await archive.getZxy(z, x, y);
      if (!tile?.data) continue;
      const data = Buffer.from(tile.data);
  // A decompressed MVT is protobuf and must NOT start with the gzip magic 1f 8b. If it does,
  // Pages would gzip it a second time and MapLibre would receive gzip where it expects pbf.
      if (data.length > 1 && data[0] === 0x1f && data[1] === 0x8b) sawGzipMagic = true;
      const dir = join(OUT_DIR, String(z), String(x));
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, `${y}.pbf`), data);
      written += 1;
      bytes += data.length;
    }
  }
}

source.close();

if (sawGzipMagic) {
  console.error("\n✗ tiles are still gzip-compressed after decompression — they would be");
  console.error("  double-encoded by GitHub Pages. Check the decompress() handler.\n");
  process.exit(1);
}

const manifest = {
  minzoom: header.minZoom,
  maxzoom: header.maxZoom,
  bounds: [header.minLon, header.minLat, header.maxLon, header.maxLat],
  center: [header.centerLon, header.centerLat, header.centerZoom],
  tiles: written,
};
writeFileSync(join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2));

console.log(`\n✓ ${written} tiles, ${(bytes / 1e6).toFixed(1)} MB -> public/tiles/`);
console.log(`  bounds ${manifest.bounds.map((n) => n.toFixed(3)).join(", ")}`);
console.log(`  manifest written`);
