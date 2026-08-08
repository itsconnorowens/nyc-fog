"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { FirstRunCard } from "@/components/map/FirstRunCard";
import { HoverLabel } from "@/components/map/HoverLabel";
import { ProgressChip } from "@/components/map/ProgressChip";
import { percentRevealed } from "@/lib/game/progress";
import type { Neighborhood } from "@/lib/game/types";

// maplibre-gl touches `window` at import time, and `output: "export"` prerenders every page
// to HTML at build time. Without ssr:false the export build fails outright.
const FogMap = dynamic(() => import("@/components/map/FogMap"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#0b1017]" />,
});

export default function Home() {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(() => new Set());
  const [hovered, setHovered] = useState<Neighborhood | null>(null);

  const reveal = useCallback((id: string) => {
    setRevealed((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  // ONE computation feeding both the number and the map. The chip can never disagree with
  // the holes in the fog because there is nothing for it to disagree with.
  const fraction = useMemo(
    () => percentRevealed(neighborhoods, revealed),
    [neighborhoods, revealed],
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b1017]">
      <FogMap
        onNeighborhoodsLoaded={setNeighborhoods}
        onReveal={reveal}
        onHover={setHovered}
        revealed={revealed}
      />
      <HoverLabel neighborhood={hovered} />
      {revealed.size === 0 && <FirstRunCard />}
      <ProgressChip fraction={fraction} />
    </main>
  );
}
