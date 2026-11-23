"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { characters } from "@/content";
import { Scene } from "./Scenes";
import { useTransition } from "./TransitionProvider";

const R1 = 78, R2 = 196;
const rad = (d: number) => (d * Math.PI) / 180;
function wedge(i: number, gap = 2.2) {
  const a0 = -90 - 60 + i * 120 + gap, a1 = a0 + 120 - gap * 2;
  const p = (r: number, a: number) => `${(Math.cos(rad(a)) * r).toFixed(2)} ${(Math.sin(rad(a)) * r).toFixed(2)}`;
  return `M${p(R1, a0)} L${p(R2, a0)} A${R2} ${R2} 0 0 1 ${p(R2, a1)} L${p(R1, a1)} A${R1} ${R1} 0 0 0 ${p(R1, a0)} Z`;
}
const mid = (i: number) => -90 + i * 120;

/** Hold-free character wheel: press C (or the Switch button) anywhere inside a world. */
export default function CharacterWheel() {
  const { wheelOpen, setWheelOpen, go } = useTransition();
  const pathname = usePathname();
  const current = characters.findIndex((c) => `/${c.id}` === pathname);
  const [hover, setHover] = useState(current < 0 ? 0 : current);
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const inWorld = current >= 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!inWorld) return;
      if (e.target instanceof HTMLElement && e.target.closest("input,textarea")) return;
      if ((e.key === "c" || e.key === "C") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!wheelOpen) setHover(current);
        setWheelOpen(!wheelOpen);
      }
      if (!wheelOpen) return;
      if (e.key === "Escape") setWheelOpen(false);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") setHover((h) => (h + 1) % 3);
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") setHover((h) => (h + 2) % 3);
      if (["1", "2", "3"].includes(e.key)) setHover(+e.key - 1);
      if (e.key === "Enter") {
        e.preventDefault();
        const c = characters[hover];
        go(`/${c.id}`, { color: c.accent, label: c.name });
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (wheelOpen) {
      gsap.set(el, { display: "grid" });
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      gsap.fromTo(".wheel-ring", { scale: 0.6, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.55, ease: "back.out(1.6)" });
      document.documentElement.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = "";
      gsap.to(el, { opacity: 0, duration: 0.18, onComplete: () => { gsap.set(el, { display: "none" }); } });
    }
  }, [wheelOpen, current]);

  if (!inWorld) return null;

  const onMove = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < (r.width / 400) * 40) return;
    const a = (Math.atan2(dy, dx) * 180) / Math.PI + 90 + 60; // 0 at start of wedge 0
    setHover(Math.floor((((a % 360) + 360) % 360) / 120));
  };
  const c = characters[hover];

  return (
    <div ref={root} className="wheel" role="dialog" aria-modal="true" aria-label="Switch character" onPointerMove={onMove} onClick={(e) => { if (e.target === e.currentTarget) setWheelOpen(false); }}>
      <div className="wheel-ring" style={{ ["--acc" as string]: c.accent }}>
        <svg ref={svg} viewBox="-200 -200 400 400" className="wheel-svg">
          <defs>
            {characters.map((_, i) => (
              <clipPath key={i} id={`wedge-${i}`}><path d={wedge(i)} /></clipPath>
            ))}
          </defs>
          {characters.map((ch, i) => (
            <g key={ch.id} className={`wedge${hover === i ? " on" : ""}${current === i ? " cur" : ""}`} style={{ ["--acc" as string]: ch.accent }}>
              <g clipPath={`url(#wedge-${i})`}>
                <g transform="translate(-200 -200)"><Scene character={ch.id} id={`wh-${ch.id}`} /></g>
                <path d={wedge(i)} className="wedge-dim" />
              </g>
              <path d={wedge(i)} className="wedge-edge" />
              <text
                className="wedge-label"
                x={(Math.cos(rad(mid(i))) * 140).toFixed(1)}
                y={(Math.sin(rad(mid(i))) * 140 + 8).toFixed(1)}
                textAnchor="middle"
              >
                {ch.name.toUpperCase()}
              </text>
            </g>
          ))}
          <circle r={R1 - 6} className="wheel-hub" />
        </svg>
        <div className="wheel-center">
          <span className="mono" style={{ color: c.accent }}>{current === hover ? "Current" : `0${hover + 1}`}</span>
          <b>{c.name}</b>
        </div>
        {/* accessible buttons, laid over the wedges */}
        {characters.map((ch, i) => (
          <button
            key={ch.id}
            className={`wheel-seg seg-${i}`}
            onFocus={() => setHover(i)}
            onMouseEnter={() => setHover(i)}
            onClick={(e) => go(`/${ch.id}`, { color: ch.accent, label: ch.name, x: e.clientX, y: e.clientY })}
            aria-label={`Switch to ${ch.name}`}
          />
        ))}
      </div>
      <p className="wheel-hint mono">{c.line} · <kbd>Enter</kbd> switch · <kbd>Esc</kbd> close</p>
    </div>
  );
}
