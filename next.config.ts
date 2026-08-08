import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root. Without this Turbopack walks UP looking for a lockfile and
  // infers `/Users/<you>` as the root (there is a stray package-lock.json in the home
  // directory on this machine), which silently changes module resolution and file
  // tracing. An inferred root outside the repo is never what we want.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
