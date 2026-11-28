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

    // Easter egg: tap the floor cat or its yarn ball three times and koi swim out of the yarn.
    const targets = ["#floor-cat-hitbox", "#yarn-hitbox"]
      .map((id) => svg.querySelector<SVGElement>(id))
      .filter((el): el is SVGElement => el !== null);
    const yarn = svg.querySelector<SVGElement>("#yarn-hitbox");
    let taps: number[] = [];
    const onTap = () => {
      const now = performance.now();
      taps = taps.filter((at) => now - at < 1600);
      taps.push(now);
      if (taps.length < 3 || !yarn) return;
      taps = [];
      const box = yarn.getBoundingClientRect();
      const origin = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      void import("@/components/ui/koi-pond").then((m) => m.triggerKoiPond("cat", origin)).catch(() => {});
    };
    targets.forEach((el) => el.addEventListener("click", onTap));

    return () => {
      removeCats();
      targets.forEach((el) => el.removeEventListener("click", onTap));
    };
  }, []);

  return (
    <aside className="dc-faq-visual-col" aria-label="Illustrated FAQ board with two playful cats">
      <div ref={svgHost} className="dc-faq-svg-host" dangerouslySetInnerHTML={{ __html: faqSvgMarkup }} />
    </aside>
  );
}
