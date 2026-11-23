"use client";
/* eslint-disable @next/next/no-img-element -- photos are pre-optimised WebP from the build script */

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Photo = { src: string; small: string; width: number; height: number; blur: string };

/** Pinned horizontal film strip on wide screens; a plain grid on phones and for reduced motion. */
export default function Gallery({ photos }: { photos: Photo[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      const t = track.current!;
      const dist = () => t.scrollWidth - innerWidth + 48;
      const tween = gsap.to(t, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: { trigger: wrap.current, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
      });
      t.querySelectorAll<HTMLElement>(".shot").forEach((s, i) => {
        gsap.fromTo(s, { rotate: i % 2 ? 2.5 : -2.5 }, { rotate: i % 2 ? -1.5 : 1.5, ease: "none", scrollTrigger: { trigger: s, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <div className="gallery" ref={wrap}>
      <div className="gallery-track" ref={track}>
        {photos.map((p, i) => (
          <figure key={p.src} className="shot" style={{ aspectRatio: `${p.width} / ${p.height}`, backgroundImage: `url(${p.blur})` }}>
            <img src={p.src} srcSet={`${p.small} 640w, ${p.src} ${p.width}w`} sizes="(min-width: 900px) 40vh, 50vw" width={p.width} height={p.height} alt={`Photo by Finn, ${i + 1} of ${photos.length}`} loading="lazy" decoding="async" />
          </figure>
        ))}
      </div>
    </div>
  );
}
