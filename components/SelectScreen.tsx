"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { characters, site } from "@/content";
import { Scene } from "./Scenes";
import { useTransition } from "./TransitionProvider";
import { useParallax } from "./useParallax";

export default function SelectScreen() {
  const { go } = useTransition();
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useParallax(root);

  // Entrance: title letters drop, cards rise one by one, chrome fades in.
  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power4.out" } })
          .from(".sel-title .ch", { yPercent: 120, rotate: 8, duration: 0.9, stagger: 0.025 })
          .from(".card", { yPercent: 40, opacity: 0, clipPath: "inset(100% 0 0 0)", duration: 1.1, stagger: 0.12 }, "-=0.6")
          .from(".sel-chrome", { opacity: 0, y: -10, duration: 0.6, stagger: 0.08 }, "-=0.7");
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const pick = (i: number, e?: { clientX: number; clientY: number }) => {
    const c = characters[i];
    go(`/${c.id}`, { color: c.accent, label: c.name, x: e?.clientX, y: e?.clientY });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input,textarea")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") setActive((a) => (a + 1) % 3);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") setActive((a) => (a + 2) % 3);
      else if (["1", "2", "3"].includes(e.key)) setActive(+e.key - 1);
      else if (e.key === "Enter" && !(document.activeElement instanceof HTMLButtonElement)) {
        const i = active;
        pick(i);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const title = "Choose your character";
  return (
    <main className="select" ref={root}>
      <header className="sel-top">
        <div className="sel-chrome brand">
          <span className="brand-name">{site.name}</span>
          <span className="mono dim">{site.coordinates} · {site.place}</span>
        </div>
        <div className="sel-chrome mono dim keys" aria-hidden="true">
          <kbd>←</kbd><kbd>→</kbd> browse <kbd>Enter</kbd> select
        </div>
      </header>

      <h1 className="sel-title" aria-label={title}>
        {title.split("").map((c, i) => (
          <span key={i} className="ch" aria-hidden="true">{c === " " ? " " : c}</span>
        ))}
      </h1>

      <div className="cards" role="list">
        {characters.map((c, i) => (
          <div role="listitem" key={c.id} className={`card${active === i ? " on" : ""}`} style={{ ["--acc" as string]: c.accent }}>
            <button
              className="card-hit"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={(e) => pick(i, e)}
              aria-label={`Play as ${c.name}: ${c.line}`}
            >
              <span className="card-frame">
                <Scene character={c.id} id={`sel-${c.id}`} />
                <span className="card-shade" />
                <span className="card-num mono">0{i + 1}</span>
                <span className="card-body">
                  <span className="card-tag mono">{c.tag}</span>
                  <span className="card-name">{c.name}</span>
                  <span className="card-line">{c.line}</span>
                  <span className="card-cta mono">Press Enter to play</span>
                </span>
              </span>
            </button>
          </div>
        ))}
      </div>

      <footer className="sel-chrome sel-foot mono dim">
        <span>Test build · test.finnvangronsveld.be</span>
        <a href={`mailto:${site.email}`}>{site.email}</a>
      </footer>
    </main>
  );
}
