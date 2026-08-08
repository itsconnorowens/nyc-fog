/**
 * Build a URL for a file in `public/`.
 *
 * GitHub Pages serves this project from `/nyc-fog/`, so every static asset lives behind a
 * basePath. `next/link` handles that automatically; **raw asset references do not**. A
 * literal `<Image src="/map.svg">` requests `/map.svg` and 404s, while the file is actually
 * served at `/nyc-fog/map.svg`.
 *
 * This bit on the very first deploy: the create-next-app template's own logos 404'd on the
 * live site while the build, the CI run and the HTTP status were all green. Nothing catches
 * it except loading the page — which is why `src/lib/__tests__/asset-paths.test.ts` exists.
 *
 * @example
 *   <img src={asset("/data/nta.svg")} />
 */
export function asset(path: string): string {
  if (!path.startsWith("/")) {
    throw new Error(`asset() expects a root-relative path starting with "/", got: ${path}`);
  }
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
