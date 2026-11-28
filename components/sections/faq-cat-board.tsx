"use client";

import { useEffect, useRef } from "react";
import { faqSvgMarkup } from "@/components/sections/faq-art";
import { installFaqCatAnimation } from "@/components/sections/faq-cat-animation";

export default function FaqCatBoard() {
  const svgHost = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const svg = svgHost.current?.querySelector("svg");
    if (!svg) return;
    const removeCats = installFaqCatAnimation(svg);

    // Easter egg: tap the floor cat three times and koi swim out from under it.
    const floorCat = svg.querySelector<SVGElement>("#floor-cat-hitbox");
    let taps: number[] = [];
    const onFloorCatTap = () => {
      const now = performance.now();
      taps = taps.filter((at) => now - at < 1600);
      taps.push(now);
      if (taps.length < 3 || !floorCat) return;
      taps = [];
      const box = floorCat.getBoundingClientRect();
      const origin = { x: box.left + box.width * 0.4, y: box.top + box.height * 0.55 };
      void import("@/components/ui/koi-pond").then((m) => m.triggerKoiPond("cat", origin)).catch(() => {});
    };
    floorCat?.addEventListener("click", onFloorCatTap);

    return () => {
      removeCats();
      floorCat?.removeEventListener("click", onFloorCatTap);
    };
  }, []);

  return (
    <aside className="dc-faq-visual-col" aria-label="Illustrated FAQ board with two playful cats">
      <div ref={svgHost} className="dc-faq-svg-host" dangerouslySetInnerHTML={{ __html: faqSvgMarkup }} />
    </aside>
  );
}
