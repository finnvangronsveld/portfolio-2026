"use client";

import { useEffect, type RefObject } from "react";

/** Moves every [data-depth] layer inside `root` a little with the pointer. Skipped for reduced motion and touch. */
export function useParallax(root: RefObject<HTMLElement | null>, strength = 18) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || matchMedia("(hover: none)").matches) return;
    let raf = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    const layers = () => el.querySelectorAll<SVGGElement>("[data-depth]");
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const tick = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      layers().forEach((l) => {
        const d = Number(l.dataset.depth || 0);
        l.style.transform = `translate(${(-x * d * strength).toFixed(2)}px, ${(-y * d * strength * 0.6).toFixed(2)}px)`;
      });
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    addEventListener("pointermove", onMove);
    return () => {
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [root, strength]);
}
