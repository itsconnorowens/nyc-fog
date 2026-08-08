/**
 * Wave 0 holding page — deliberately undesigned.
 *
 * This exists to replace the create-next-app template (whose logos 404'd under basePath,
 * and whose Vercel branding is wrong for a Pages-hosted project). It is NOT a design
 * decision and should not be treated as a precedent: the real landing surface is a Wave 1
 * question, and building it means grounding it first — see docs/design/pattern-library.md.
 */
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-6 text-neutral-100">
      <div className="max-w-md">
        <h1 className="text-2xl font-semibold tracking-tight">nyc-fog</h1>
        <p className="mt-3 text-neutral-400">
          A fog-of-war exploration game for New York City. The city opens dark; answering a
          place-based challenge burns the fog off that neighborhood permanently.
        </p>
        <p className="mt-6 text-sm text-neutral-500">
          Wave 0 — scaffolding and guardrails only. There is no map yet.
        </p>
      </div>
    </main>
  );
}
