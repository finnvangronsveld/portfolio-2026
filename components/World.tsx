"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { characters, site, type CharacterId } from "@/content";
import { Scene } from "./Scenes";
import { useTransition } from "./TransitionProvider";
import { useParallax } from "./useParallax";

gsap.registerPlugin(ScrollTrigger);

export default function World({
  character,
  script,
  lead,
  chapters,
  children,
}: {
  character: CharacterId;
  script: string;
  lead: string;
  chapters: { id: string; label: string }[];
  children: React.ReactNode;
}) {
  const c = characters.find((x) => x.id === character)!;
  const others = characters.filter((x) => x.id !== character);
  const { go, setWheelOpen } = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useParallax(root);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // hero entrance (runs again after a switch transition lifts)
        const intro = () =>
          gsap
            .timeline({ defaults: { ease: "power4.out" } })
            .fromTo(".hero-scene", { scale: 1.18 }, { scale: 1.05, duration: 2.2, ease: "power2.out" }, 0)
            .fromTo(".hero-name .ch", { yPercent: 115, skewY: 10 }, { yPercent: 0, skewY: 0, duration: 1, stagger: 0.04 }, 0.1)
            .fromTo(".hero-script", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.8 }, 0.45)
            .fromTo(".hero-lead, .hero-index li", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06 }, 0.55);
        intro();
        window.addEventListener("world:enter", intro);

        // hero scene drifts and darkens as you scroll away
        gsap.to(".hero-scene", { yPercent: 18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
        gsap.to(".hero-veil", { opacity: 1, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

        // chapter titles: big words slide up from a mask
        gsap.utils.toArray<HTMLElement>(".ch-title").forEach((el) => {
          gsap.from(el.querySelectorAll(".w"), { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.05, scrollTrigger: { trigger: el, start: "top 85%" } });
        });
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
          gsap.from(el, { opacity: 0, y: 40, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
        });
        gsap.utils.toArray<HTMLElement>("[data-stagger]").forEach((el) => {
          gsap.from(el.children, { opacity: 0, y: 30, duration: 0.7, ease: "power3.out", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 85%" } });
        });
        return () => window.removeEventListener("world:enter", intro);
      });
      // progress bar is fine for everyone
      gsap.to(bar.current, { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });
    }, root);
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      clearTimeout(t);
      ctx.revert();
    };
  }, []);

  return (
    <div className={`world w-${character}`} ref={root} style={{ ["--acc" as string]: c.accent }}>
      <div className="progress" ref={bar} />
      <header className="hud">
        <Link href="/" className="hud-brand" aria-label="Back to character select">
          <span className="hud-badge">FV</span>
          <span className="hud-who">
            <b>{site.name}</b>
            <span className="mono">Playing as {c.name}</span>
          </span>
        </Link>
        <button className="hud-switch" onClick={() => setWheelOpen(true)}>
          <span className="hud-dots" aria-hidden="true">
            {characters.map((x) => <i key={x.id} style={{ background: x.accent }} />)}
          </span>
          Switch character <kbd>C</kbd>
        </button>
      </header>

      <section className="hero">
        <div className="hero-scene"><Scene character={character} id={`hero-${character}`} /></div>
        <div className="hero-veil" />
        <div className="hero-inner">
          <span className="hero-script script">{script}</span>
          <h1 className="hero-name" aria-label={c.name} style={{ ["--n" as string]: c.name.length }}>
            {c.name.split("").map((ch, i) => <span key={i} className="mask"><span className="ch" aria-hidden="true">{ch}</span></span>)}
          </h1>
          <p className="hero-lead">{lead}</p>
          <ol className="hero-index">
            {chapters.map((ch, i) => (
              <li key={ch.id}><a href={`#${ch.id}`}><span className="mono">0{i + 1}</span>{ch.label}</a></li>
            ))}
          </ol>
        </div>
        <div className="scroll-cue mono" aria-hidden="true">Scroll</div>
      </section>

      <div className="chapters">{children}</div>

      <section className="outro">
        <div className="outro-switch">
          <h2 className="ch-title"><span className="mask"><span className="w">Switch</span></span> <span className="mask"><span className="w">character</span></span></h2>
          <div className="outro-cards">
            {others.map((o) => (
              <button key={o.id} className="mini-card" style={{ ["--acc" as string]: o.accent }} onClick={(e) => go(`/${o.id}`, { color: o.accent, label: o.name, x: e.clientX, y: e.clientY })}>
                <Scene character={o.id} id={`mini-${o.id}`} />
                <span className="mini-shade" />
                <span className="mini-body"><span className="mono">{o.tag}</span><b>{o.name}</b></span>
              </button>
            ))}
          </div>
        </div>
        <div className="outro-contact" data-reveal>
          <span className="script">say hi</span>
          <a className="big-mail" href={`mailto:${site.email}`}>{site.email}</a>
          <div className="pills">
            {site.socials.map((s) => <a key={s.href} className="pill" href={s.href} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>)}
          </div>
          <p className="mono dim">{site.place} · {site.coordinates}</p>
        </div>
      </section>
    </div>
  );
}
