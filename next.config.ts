import type { NextConfig } from "next";

// GitHub Pages serves a project site from /<repo>/, so the app needs a basePath THERE and
// none locally. Gate on an env var the Pages workflow sets rather than NODE_ENV, so a local
// `npm run build` stays servable at `/`.
const basePath = process.env.GITHUB_PAGES === "true" ? "/nyc-fog" : undefined;

const nextConfig: NextConfig = {
  // Static export. This game is entirely client-side — no database, no API routes, no server
  // actions — so it ships as plain files. That is what keeps hosting free and structurally
  // incapable of touching the sibling repo's billing envelope.
  //
  // ANYTHING SERVER-SIDE BREAKS THIS. A route handler, a server action, or `dynamic =
  // "force-dynamic"` will fail the export build rather than silently degrade — which is the
  // behaviour we want. If one is ever genuinely needed, that is a hosting decision, not an
  // implementation detail.
  output: "export",

  // No image optimisation server exists in an export, so next/image must not try to use one.
  images: { unoptimized: true },

  basePath,

  // Pin the workspace root. Without this Turbopack walks UP looking for a lockfile and
  // infers `/Users/<you>` as the root (there is a stray package-lock.json in the home
  // directory on this machine), which silently changes module resolution and file tracing.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
