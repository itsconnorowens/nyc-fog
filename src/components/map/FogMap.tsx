"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { DataDrivenPropertyValueSpecification } from "maplibre-gl";
import { asset } from "@/lib/asset";
import { KIND_BY_NTA_TYPE, type Neighborhood } from "@/lib/game/types";

/** The single saturated hue on the whole surface. Everything else is a value of near-black. */
const ACCENT = "#ffb545";

/**
 * The fog is NOT one flat black. A single value reads as a rendering failure; slight internal
 * variation reads as night. Varying it by borough means the variation is also information -
 * the five boroughs are faintly legible as masses before anything is revealed.
 */
// Written as a literal rather than built by spreading a table: MapLibre types `match` as a
// fixed-arity tuple, and a spread of `string[]` cannot satisfy it.
const FOG_FILL_COLOR: DataDrivenPropertyValueSpecification<string> = [
  "match",
  ["get", "boroname"],
  "Manhattan",
  "#141d2b",
  "Brooklyn",
  "#101827",
  "Queens",
  "#121a29",
  "Bronx",
  "#0e1523",
  "Staten Island",
  "#0f1725",
  "#101827",
];

/**
 * Fog opacity is the most important number in this file, and 0.94 was wrong.
 *
 * At 0.94 nothing of the city survives, so a bright legible surround wraps a flat black
 * shape and the eye reads MISSING DATA, not weather. The fix is not a different colour, it
 * is letting the city ghost through: around 0.86 the white street grid and the green of the
 * parks come through as faint texture, and texture is what says "something is under there".
 */
const FOG_OPACITY = 0.86;
const FOG_OPACITY_HOVER = 0.66;

/** How long one neighborhood takes to burn off, in ms. */
const REVEAL_MS = 750;

/**
 * The fog's opacity for one feature. Reads a numeric `fog` feature-state when present so the
 * reveal can be ANIMATED, and otherwise falls back to the hover/base constants.
 *
 * Hand-animated because MapLibre refuses to transition data-driven paint values (see
 * `TransitioningPropertyValue.possiblyEvaluate`: it snaps to the data-driven value so layout
 * can build vertex buffers). `fill-opacity-transition` is therefore INERT on an expression
 * like this one and the reveal is a hard cut. Driving a numeric feature-state from
 * requestAnimationFrame restores the burn-off, and unlike the two-layer alternative it
 * handles several neighborhoods animating at once.
 */
const fogOpacity = (base: number, hover: number) =>
  [
    "coalesce",
    ["feature-state", "fog"],
    ["case", ["boolean", ["feature-state", "hover"], false], hover, base],
  ] as unknown as DataDrivenPropertyValueSpecification<number>;

export interface FogMapProps {
  onNeighborhoodsLoaded: (neighborhoods: Neighborhood[]) => void;
  onReveal: (id: string) => void;
  onHover: (neighborhood: Neighborhood | null) => void;
  revealed: ReadonlySet<string>;
}

export default function FogMap({
  onNeighborhoodsLoaded,
  onReveal,
  onHover,
  revealed,
}: FogMapProps) {
  const container = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- maplibre types load async
  const mapRef = useRef<any>(null);
  const hovered = useRef<string | null>(null);
  /** Ids mid-burn-off, so the revealed-state effect does not snap them to 0 underneath. */
  const animating = useRef<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  // Keep the newest callbacks reachable from handlers that are registered on the map exactly
  // once. Synced in an effect, not during render - a ref write during render is not safe
  // under concurrent rendering, where a render can be thrown away.
  const handlers = useRef({ onNeighborhoodsLoaded, onReveal, onHover });
  useEffect(() => {
    handlers.current = { onNeighborhoodsLoaded, onReveal, onHover };
  }, [onNeighborhoodsLoaded, onReveal, onHover]);

  useEffect(() => {
    let disposed = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let map: any = null;
    const cleanups: Array<() => void> = [];

    (async () => {
      // PINNED TO maplibre-gl v5 DELIBERATELY - do not "upgrade" this to v6 without testing
      // the map actually renders. v6 is ESM-only and spawns its worker as
      // `new Worker(new URL(..., import.meta.url), { type: "module" })`, which Turbopack does
      // not emit as a chunk. The failure is silent and total: every JS chunk 200s, the canvas
      // mounts, no error event fires, and NO style ever finishes loading - even a bare
      // background-only style times out. Vendoring the worker + its shared chunk to
      // public/ got it to boot but it still never completed a handshake. v5 bundles its
      // worker as an inline blob, so there is nothing for a bundler to get wrong.
      const maplibregl = (await import("maplibre-gl")).default;
      const { layers, namedFlavor } = await import("@protomaps/basemaps");
      if (disposed || !container.current) return;

      // The basemap is rendered in FULL COLOUR, permanently. The fog goes on TOP. Doing it the
      // other way round - a dark basemap that gets "brightened" on reveal - fights the
      // renderer and caps how good the revealed state can look.
      const basemap = layers("basemap", namedFlavor("light"), { lang: "en" });

      map = new maplibregl.Map({
        container: container.current,
        style: {
          version: 8,
          glyphs:
            "https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf",
          sprite: "https://protomaps.github.io/basemaps-assets/sprites/v4/light",
          sources: {
            basemap: {
              type: "vector",
              // ABSOLUTE, and built by concatenation rather than `new URL()`. Both halves of
              // that matter and each one silently yields zero tiles with no error:
              //   - `new URL(...)` percent-encodes the braces to %7Bz%7D, so MapLibre never
              //     recognises the placeholders.
              //   - a root-relative "/tiles/..." is resolved INSIDE the web worker, whose own
              //     base URL is a `blob:` URL with no path to resolve against.
              // In both cases the source still reports itself loaded.
              tiles: [`${location.origin}${asset("/tiles/{z}/{x}/{y}.pbf")}`],
              minzoom: 0,
              maxzoom: 14,
              // Without bounds MapLibre requests tiles across the whole world at low zoom and
              // every one outside the five-borough pyramid 404s - four of them on first paint.
              // Matches the extract's bbox (see public/tiles/manifest.json).
              bounds: [-74.2591, 40.4774, -73.7002, 40.9176],
              attribution:
                '<a href="https://protomaps.com">Protomaps</a> &copy; <a href="https://openstreetmap.org">OpenStreetMap</a> &middot; Neighborhoods: <a href="https://www.nyc.gov/planning">NYC DCP</a>',
            },
            outline: {
              type: "geojson",
              data: asset("/data/nyc-outline.geojson"),
            },
            nta: {
              type: "geojson",
              data: asset("/data/nta2020.geojson"),
              // The NYC file has no top-level feature `id`, so without promoteId every
              // setFeatureState call silently no-ops - no error, nothing reveals. The field
              // name is lowercase `nta2020`; there is no `nta_id`.
              promoteId: "nta2020",
            },
          },
          layers: [
            ...basemap,
            // ---- everything below is ABOVE every basemap layer, including its labels. ----
            // This ordering is load-bearing: put the fog under the symbol layers and every
            // street and place name renders on top of it, so the city is readable through the
            // fog and the game is trivially solvable.
            {
              id: "fog",
              type: "fill",
              source: "nta",
              paint: {
                "fill-color": FOG_FILL_COLOR,
                "fill-opacity": fogOpacity(FOG_OPACITY, FOG_OPACITY_HOVER),
                // Adjacent fills share an edge; antialiasing each one separately leaves a
                // visible hairline seam grid across the whole city.
                "fill-antialias": false,
              },
            },
            {
              // Faint internal structure so the fog reads as a city rather than a blanket.
              id: "fog-edges",
              type: "line",
              source: "nta",
              paint: {
                "line-color": "#8fa4c0",
                "line-width": 0.5,
                // Same feature-state as the fill, so a boundary fades out in step with the
                // fog it belongs to rather than snapping off at the end of the animation.
                "line-opacity": fogOpacity(0.18, 0.3),
              },
            },
            // ---- the lit rim ----
            // A dark mass with a hard edge against a bright surround reads as a hole in the
            // map. A lit edge is what separates a dark SUBJECT from its surround, and it does
            // more than anything else here to make the city read as a silhouette under fog
            // rather than as missing data. Two layers: a wide blurred halo suggesting light
            // scattering off the water, and a thin bright shoreline on top.
            //
            // Deliberately a light VALUE (pale blue-white), not a hue - the surface spends its
            // one saturated colour on the chip and the hover stroke, and a second accent here
            // would break that.
            {
              id: "rim-glow",
              type: "line",
              source: "outline",
              paint: {
                "line-color": "#7fb0e8",
                "line-width": ["interpolate", ["linear"], ["zoom"], 9, 6, 13, 14],
                "line-blur": ["interpolate", ["linear"], ["zoom"], 9, 6, 13, 16],
                "line-opacity": 0.32,
              },
            },
            {
              id: "rim",
              type: "line",
              source: "outline",
              paint: {
                "line-color": "#dce9fb",
                "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.8, 13, 1.6],
                "line-opacity": 0.75,
              },
            },
            {
              id: "fog-hover",
              type: "line",
              source: "nta",
              paint: {
                "line-color": ACCENT,
                "line-width": 1.5,
                "line-opacity": [
                  "case",
                  ["boolean", ["feature-state", "hover"], false],
                  1,
                  0,
                ],
              },
            },
          ],
        },
        center: [-73.96, 40.705],
        zoom: 10.1,
        maxZoom: 16,
        minZoom: 9,
        attributionControl: { compact: true },
      });

      mapRef.current = map;
      // NO NavigationControl. Its default skin is a white #fff rounded group sitting 10px
      // off the bottom edge, which on a near-black canvas makes it the single brightest
      // object on screen - louder than the accent chip that is supposed to be the one focal
      // point - and puts it on a different baseline from our own chrome at 24px. Scroll and
      // pinch already zoom; the bespoke recentre button is the deliberate replacement.

      // MapLibre measures its container once at construction and then only listens to WINDOW
      // resize - it does not observe the container itself. This component mounts via a
      // dynamic import, so at construction time the container is still mid-layout and the
      // canvas gets frozen at that transient size (observed: a 400x300 canvas inside a
      // 1280x720 container, with the map painting into one corner). Observe the element.
      const observer = new ResizeObserver(() => map?.resize());
      observer.observe(container.current);
      cleanups.push(() => observer.disconnect());

      if (process.env.NODE_ENV !== "production") {
        // A blank map is the failure mode here, and a blank map reports nothing. Having the
        // instance reachable from the console is the difference between diagnosing it and
        // guessing at it.
        (window as unknown as { __map?: unknown }).__map = map;
      }

      map.on("error", (e: { error?: { message?: string } }) => {
        if (e?.error?.message) setError(e.error.message);
      });

      map.on("load", () => {
        const features = map.querySourceFeatures("nta");
        // setFeatureState fails SILENTLY when features carry no id. Rather than discover that
        // through "clicking does nothing", assert it once, loudly, at load.
        if (features.length > 0 && features[0].id == null) {
          setError("neighborhood features have no id - promoteId is not resolving");
          return;
        }
      });

      // querySourceFeatures only returns what is currently tiled, so it is unreliable for
      // building the full list. Fetch the source data once for the authoritative set.
      const res = await fetch(asset("/data/nta2020.geojson"));
      if (disposed) return;
      const fc = await res.json();
      const neighborhoods: Neighborhood[] = fc.features.map(
        (f: { properties: Record<string, string | number> }) => ({
          id: String(f.properties.nta2020),
          name: String(f.properties.ntaname),
          borough: String(f.properties.boroname),
          kind: KIND_BY_NTA_TYPE[String(f.properties.ntatype)] ?? "residential",
          area: Number(f.properties.area),
        }),
      );
      handlers.current.onNeighborhoodsLoaded(neighborhoods);
      const byId = new Map(neighborhoods.map((n) => [n.id, n]));

      const setHover = (id: string | null) => {
        if (hovered.current === id) return;
        if (hovered.current) {
          map.setFeatureState({ source: "nta", id: hovered.current }, { hover: false });
        }
        hovered.current = id;
        if (id) map.setFeatureState({ source: "nta", id }, { hover: true });
        handlers.current.onHover(id ? (byId.get(id) ?? null) : null);
      };

      map.on("mousemove", "fog", (e: { features?: Array<{ id?: string | number }> }) => {
        const id = e.features?.[0]?.id;
        setHover(id == null ? null : String(id));
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "fog", () => {
        setHover(null);
        map.getCanvas().style.cursor = "";
      });
      /**
       * Burn the fog off one neighborhood over REVEAL_MS, eased out so it clears quickly and
       * then settles - which reads as burning off rather than as a linear dissolve.
       */
      const burnOff = (id: string) => {
        if (animating.current.has(id)) return;
        animating.current.add(id);
        const from = hovered.current === id ? FOG_OPACITY_HOVER : FOG_OPACITY;
        const start = performance.now();
        const step = (now: number) => {
          if (disposed) return;
          const t = Math.min((now - start) / REVEAL_MS, 1);
          map.setFeatureState({ source: "nta", id }, { fog: from * (1 - (1 - Math.pow(1 - t, 3))) });
          if (t < 1) requestAnimationFrame(step);
          else animating.current.delete(id);
        };
        requestAnimationFrame(step);
      };

      map.on("click", "fog", (e: { features?: Array<{ id?: string | number }> }) => {
        const id = e.features?.[0]?.id;
        if (id == null) return;
        const key = String(id);
        // Animate here rather than in the revealed-state effect: that effect also runs for
        // reveals restored from a save, which must appear instantly rather than replaying
        // every burn-off at once.
        burnOff(key);
        handlers.current.onReveal(key);
      });
    })().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : String(e));
    });

    return () => {
      disposed = true;
      for (const fn of cleanups) fn();
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  // Push revealed state into the map. Idempotent, and safe to run before the source loads
  // because MapLibre keeps feature state keyed by id independently of tile availability.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      for (const id of revealed) {
        // Skip anything mid-burn-off - writing fog:0 here would cut the animation short.
        if (animating.current.has(id)) continue;
        map.setFeatureState({ source: "nta", id }, { fog: 0 });
      }
    };
    if (map.isStyleLoaded()) apply();
    else map.once("idle", apply);
  }, [revealed]);

  const recenter = useCallback(() => {
    mapRef.current?.easeTo({ center: [-73.96, 40.705], zoom: 10.1, duration: 700 });
  }, []);

  return (
    <>
      {/*
        Sized with h-full/w-full, NOT `absolute inset-0`. MapLibre adds its own
        `.maplibregl-map { position: relative }` rule, and maplibre-gl.css is imported after
        Tailwind, so at equal specificity it wins and the element stops being absolute. Its
        insets then do nothing and it collapses to ZERO height - at which point MapLibre
        needs no tiles for a 0px viewport and requests none, so the map reports a fully
        loaded style with sources and features while painting nothing at all.
      */}
      <div ref={container} className="h-full w-full" />
      {error && (
        <div className="pointer-events-none absolute left-1/2 top-6 z-20 -translate-x-1/2 rounded-lg border border-red-400/40 bg-red-950/90 px-4 py-2 text-sm text-red-200">
          Map error: {error}
        </div>
      )}
      <button
        type="button"
        onClick={recenter}
        aria-label="Recentre on New York City"
        className="absolute bottom-6 left-6 z-10 grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-neutral-900/85 text-neutral-300 transition hover:text-white"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
    </>
  );
}
