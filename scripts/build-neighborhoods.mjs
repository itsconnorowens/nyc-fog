#!/usr/bin/env node
/**
 * Build the neighborhood geometry the fog is painted from.
 *
 * RUN POLICY: run this BY HAND and commit the output. It is deliberately NOT wired into
 * `next build`. Three reasons: the Pages deploy must not depend on data.cityofnewyork.us
 * being up; the output is small enough (~360 KB) to give a reviewable diff when DCP
 * republishes; and `output: "export"` builds stay hermetic.
 *
 *   npm run data:neighborhoods
 *
 * SOURCE: NYC DCP "2020 Neighborhood Tabulation Areas", Socrata id 9nt8-h7nd. No key.
 * 262 features covering the whole city with water already excluded.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE =
  "https://data.cityofnewyork.us/api/geospatial/9nt8-h7nd?method=export&format=GeoJSON";
const RAW = join(ROOT, ".cache", "nta2020.raw.geojson");
const OUT = join(ROOT, "public", "data", "nta2020.geojson");

/** DCP republishes ~quarterly and has changed codes between versions. Assert, don't hope. */
const EXPECTED_FEATURES = 262;
const BOROUGHS = new Set(["Manhattan", "Bronx", "Brooklyn", "Queens", "Staten Island"]);
const NTA_TYPES = new Set(["0", "5", "6", "7", "8", "9"]);

function fail(message) {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

async function fetchRaw() {
  mkdirSync(dirname(RAW), { recursive: true });
  if (existsSync(RAW)) {
    console.log(`  cached  ${RAW} (${(statSync(RAW).size / 1e6).toFixed(2)} MB)`);
    return;
  }
  console.log(`  fetching ${SOURCE}`);
  const res = await fetch(SOURCE);
  if (!res.ok) fail(`source returned HTTP ${res.status}`);
  const body = Buffer.from(await res.arrayBuffer());
  writeFileSync(RAW, body);
  console.log(`  saved    ${(body.length / 1e6).toFixed(2)} MB`);
}

/**
 * Validate the SOURCE, loudly, before spending time on geometry. Silent schema drift is the
 * realistic way this breaks: a republished dataset that renames or renumbers `nta2020`
 * orphans every player's saved progress, because that code is the persistence key.
 */
function validate(fc) {
  if (fc?.type !== "FeatureCollection") fail("source is not a FeatureCollection");
  const features = fc.features ?? [];
  if (features.length !== EXPECTED_FEATURES) {
    fail(
      `expected ${EXPECTED_FEATURES} features, got ${features.length}. DCP has republished — ` +
        `review the diff and treat this as a deliberate data migration, not a rebuild.`,
    );
  }
  const codes = new Set();
  for (const f of features) {
    const p = f.properties ?? {};
    for (const key of ["nta2020", "ntaname", "boroname", "ntatype", "shape_area"]) {
      if (!p[key]) fail(`feature missing '${key}': ${JSON.stringify(p).slice(0, 200)}`);
    }
    if (!BOROUGHS.has(p.boroname)) fail(`unexpected boroname '${p.boroname}'`);
    if (!NTA_TYPES.has(String(p.ntatype))) fail(`unexpected ntatype '${p.ntatype}'`);
    if (codes.has(p.nta2020)) fail(`duplicate nta2020 code '${p.nta2020}'`);
    codes.add(p.nta2020);
  }
  console.log(`  valid    ${features.length} features, ${codes.size} unique codes`);
  return features;
}

/**
 * Area comes from the SOURCE's `shape_area` (square feet, NY State Plane EPSG:2263), read
 * BEFORE simplification. Two reasons it must be pre-simplification and must not be computed
 * from the output geometry: simplifying changes polygon area slightly, and computing area
 * from WGS84 lat/lng is simply wrong at NYC's latitude without an equal-area projection.
 *
 * It travels as a property ON each feature rather than in a separate generated table, so the
 * percentage and the visible holes in the fog are computed from ONE artifact. The design
 * grounding was explicit that those must never be two computations that can drift apart.
 */
function areaByCode(features) {
  const areas = new Map();
  for (const f of features) {
    const sqft = Number(f.properties.shape_area);
    if (!Number.isFinite(sqft) || sqft <= 0) fail(`bad shape_area for ${f.properties.nta2020}`);
    areas.set(f.properties.nta2020, sqft);
  }
  return areas;
}

function simplify() {
  const bin = join(ROOT, "node_modules", ".bin", "mapshaper");
  mkdirSync(dirname(OUT), { recursive: true });
  // `snap` on import is the flag people skip and it is the one that matters here. The source
  // is only PARTIALLY node-matched (adjacent NTAs share a boundary geometrically but are
  // densified differently), so per-feature simplification — turf, a hand-rolled
  // Douglas-Peucker — moves the two sides of a shared border apart and tears visible slivers
  // of basemap through the fog. mapshaper builds shared arcs and simplifies each arc ONCE.
  // `keep-shapes` stops the 399 polygon parts (Jamaica Bay alone is 26) vanishing entirely.
  const args = [
    "-i", RAW, "snap",
    "-filter-fields", "nta2020,ntaname,ntaabbrev,boroname,ntatype",
    "-clean",
    "-simplify", "interval=10", "weighted", "keep-shapes",
    "-clean", "gap-fill-area=100m2",
    "-o", "precision=0.00001", "format=geojson", OUT,
  ];
  console.log(`  mapshaper ${args.slice(1).join(" ")}`);
  execFileSync(bin, args, { stdio: ["ignore", "inherit", "inherit"] });
}

/**
 * The dissolved city silhouette: all 262 polygons merged into one outline.
 *
 * This exists for the LIT RIM. Without it the fogged city reads as a hole punched in the
 * map rather than as a place under fog - a dark mass with a hard edge against a bright
 * surround looks like missing data. A thin bright stroke along the shoreline separates the
 * dark subject from the dark surround, which is what makes the eye read "silhouette"
 * instead of "void".
 */
function dissolveOutline() {
  const bin = join(ROOT, "node_modules", ".bin", "mapshaper");
  const out = join(ROOT, "public", "data", "nyc-outline.geojson");
  execFileSync(
    bin,
    ["-i", OUT, "-dissolve", "-o", "precision=0.00001", "format=geojson", out],
    { stdio: ["ignore", "inherit", "inherit"] },
  );
  // Dissolving drops every attribute, so mapshaper emits a bare GeometryCollection rather
  // than a FeatureCollection. Normalise it - MapLibre's geojson source wants Features.
  const raw = JSON.parse(readFileSync(out, "utf8"));
  if (raw.type === "GeometryCollection") {
    writeFileSync(
      out,
      JSON.stringify({
        type: "FeatureCollection",
        features: raw.geometries.map((geometry) => ({ type: "Feature", properties: {}, geometry })),
      }),
    );
  }
  const bytes = statSync(out).size;
  console.log(`✓ public/data/nyc-outline.geojson (${(bytes / 1024).toFixed(0)} KB)`);
}

function finalize(areas) {
  const fc = JSON.parse(readFileSync(OUT, "utf8"));
  if (fc.features.length !== EXPECTED_FEATURES) {
    fail(`simplification dropped features: ${fc.features.length} of ${EXPECTED_FEATURES}`);
  }
  for (const f of fc.features) {
    const code = f.properties.nta2020;
    const area = areas.get(code);
    if (!area) fail(`no pre-simplification area for ${code}`);
    // Square feet is an awkward unit to read in a debugger; square miles is the unit the
    // city is actually discussed in. Keep 4dp — the smallest NTA is ~0.02 sq mi.
    f.properties.area = Number((area / 27_878_400).toFixed(4));
    delete f.properties.shape_area;
  }
  writeFileSync(OUT, JSON.stringify(fc));

  const total = fc.features.reduce((sum, f) => sum + f.properties.area, 0);
  const bytes = statSync(OUT).size;
  console.log(`\n✓ ${OUT.replace(ROOT + "/", "")}`);
  console.log(`  ${fc.features.length} features, ${(bytes / 1024).toFixed(0)} KB on disk`);
  console.log(`  total area ${total.toFixed(1)} sq mi (expect ~302)`);
  if (total < 290 || total > 315) fail(`total area ${total} is outside the expected range`);
}

console.log("Building NYC neighborhood geometry\n");
await fetchRaw();
const areas = areaByCode(validate(JSON.parse(readFileSync(RAW, "utf8"))));
simplify();
finalize(areas);
dissolveOutline();
