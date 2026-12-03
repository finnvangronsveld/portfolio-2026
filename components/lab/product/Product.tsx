"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { createProductScene, PROJECT_COUNT } from "./scene";
import s from "./product.module.css";

const FONTS = ["zodiak@400,401", "satoshi@400,500"].map((f) => `https://api.fontshare.com/v2/css?f[]=${f}&display=swap`);

function Words({ text, accent }: { text: string; accent?: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className={s.word} data-accent={w === accent ? "" : undefined}>
          <span className={s.rise} data-word>
            {w}
          </span>{" "}
        </span>
      ))}
    </>
  );
}

/** The projects, in the order of the screenshots in scene.ts. Wording follows what Finn said about each. */
const PROJECT_INFO = [
  { name: "DriverDash", meta: "A pay tracker for chauffeurs. Built for myself, now used by other drivers too.", host: "driverdash.be" },
  { name: "FlipForward", meta: "My own web agency. Founder.", host: "flipforward.be" },
  { name: "Skolio", meta: "Co-founder, with three classmates. Work in progress.", host: "skolio.be" },
  { name: "FlavorChef", meta: "A school project about AI.", host: "flavorchef.finnvangronsveld.be" },
  { name: "Ground Field", meta: "One of my first FlipForward clients. Website and logo.", host: "groundfield.flipforward.be" },
];

const TIMELINE: [string, string][] = [
  ["2017 – 2024", "Sint-Clara College, Arendonk. ASO STEM"],
  ["Feb 2023", "First client website"],
  ["Summer 2023", "Morocco, then the World Scout Jamboree in South Korea"],
  ["Sep 2023", "Started as a DJ"],
  ["2024", "Applied Computer Science, Thomas More Geel"],
  ["Jul 2024", "Bali and Java"],
  ["Nov 2025", "Private chauffeur at Get Driven"],
  ["Feb 2026", "Founded ATLAZ Records, my one-person business"],
  ["Jul 2026", "South Africa"],
  ["Oct 2026", "FlipForward, my web agency, joins the business"],
  ["Mar 2027", "Internship at VanRoey, Turnhout (planned)"],
  ["2027", "Graduation (planned)"],
];

function Mark() {
  return (
    <svg className={s.mark} viewBox="999 999 8002 8002" role="img" aria-label="Finn Vangronsveld">
      <rect x="999.41" y="999.68" width="1498.58" height="7995.66" />
      <rect x="999.41" y="999.68" width="8000.54" height="1493.69" />
      <rect x="3493.78" y="5993.31" width="1506.72" height="3002.03" />
      <rect x="3493.78" y="3496.5" width="5506.17" height="1501.02" />
      <circle cx="7506.25" cy="7494.33" r="1501.02" />
    </svg>
  );
}

export default function Product() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const scene = createProductScene(canvas.current!, { reducedMotion: reduced });
    const prevBg = document.body.style.background;

    gsap.registerPlugin(Observer);

    // the laptop leans a little towards the pointer; scrolling stays in charge
    const onMove = (e: PointerEvent) => scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    if (fine && !reduced) window.addEventListener("pointermove", onMove);

    const CHAPTERS = ["landing", "meet", "about", "features", "projects", "timeline"];
    let onKey: ((e: KeyboardEvent) => void) | undefined;

    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(el);
      const blur = (px: number) => (reduced ? "none" : `blur(${px}px)`);
      const words = (i: number) => q(`[data-chapter='${CHAPTERS[i]}'] [data-word]`);
      const extras = (i: number) => q(`[data-chapter='${CHAPTERS[i]}'] [data-rule], [data-chapter='${CHAPTERS[i]}'] [data-fade]`);

      // every word comes into focus on its own, one after the other; leaving, they all soften away together
      const show = (i: number, delay = 0) => {
        const w = words(i);
        // short lines take their time; a long block still lands within a couple of seconds
        gsap.fromTo(w, { opacity: 0, filter: blur(18), y: reduced ? 0 : 14 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 1.1, ease: "power2.out", stagger: Math.min(0.14, 2 / w.length), delay, overwrite: true });
        gsap.to(extras(i), { opacity: 1, scaleX: 1, duration: 1.4, ease: "sine.out", delay: delay + 0.5, overwrite: true });
      };
      const hide = (i: number) => {
        gsap.to(words(i), { opacity: 0, filter: blur(18), y: reduced ? 0 : -10, duration: 0.45, ease: "sine.in", stagger: 0.01, overwrite: true });
        gsap.to(extras(i), { opacity: 0, duration: 0.5, overwrite: true });
      };
      CHAPTERS.forEach((_, i) => {
        gsap.set(words(i), { opacity: 0 });
        gsap.set(extras(i), { opacity: 0 });
      });
      gsap.set(q("[data-rule]"), { scaleX: 0 });
      document.body.style.background = "#0b0908";

      const inkAt = gsap.utils.interpolate("#fbf6ec", "#17171a");
      const story = { p: 0 };
      const apply = () => {
        scene.setProgress(story.p);
        // the landscape gives way to a pale room, and the words turn from cream to ink with it
        const light = gsap.utils.clamp(0, 1, (story.p - 0.2) / 0.7);
        el.style.setProperty("--light", String(light));
        el.style.setProperty("--ink", inkAt(light));
        el.style.setProperty("--progress", String(story.p / (CHAPTERS.length - 1)));
      };
      apply();

      // one scroll, swipe or key press = one step: the story glides to the next keyframe by itself.
      // Inside the projects chapter a step first walks through the projects, then moves on.
      let index = 0;
      let project = 0;
      let busy = true;
      const nav = q("[data-nav]");
      const goTo = (target: number) => {
        const next = gsap.utils.clamp(0, CHAPTERS.length - 1, target);
        if (busy || next === index) return;
        busy = true;
        hide(index);
        gsap.to(q("[data-cue]"), { opacity: next === 0 ? 1 : 0, duration: 0.6 });
        gsap.to(nav, { autoAlpha: next === 0 ? 0 : 1, y: next === 0 ? -12 : 0, duration: 0.8, ease: "sine.out" });
        gsap.to(q("[data-bar]"), { opacity: next === 0 ? 1 : 0, duration: 0.5 });
        q("[data-go]").forEach((b, i) => b.toggleAttribute("data-active", i === next));
        q("[data-chapter]").forEach((c, i) => c.toggleAttribute("data-current", i === next));
        el.toggleAttribute("data-past", next !== 0);
        const distance = Math.abs(next - index);
        index = next;
        const counter = q("[data-counter]")[0];
        if (counter) counter.textContent = `0${index + 1}`;
        // one ease only: the camera path already eases itself, so the clock runs almost evenly
        const travel = reduced ? 0.01 : Math.min(3.2, 1.5 + distance * 0.5);
        gsap.to(story, { p: index, duration: travel, ease: "power1.inOut", onUpdate: apply, onComplete: () => { busy = false; } });
        show(index, travel * 0.5);
      };
      const flipTo = (next: number) => {
        project = next;
        scene.setProject(project);
        busy = true;
        const info = q("[data-project]");
        gsap.to(info, { opacity: 0, filter: blur(10), y: reduced ? 0 : -8, duration: 0.3, onComplete: () => {
          q("[data-project-n]").forEach((n) => (n.textContent = `0${project + 1}`));
          const now = PROJECT_INFO[project];
          q("[data-project-name]")[0].textContent = now.name;
          q("[data-project-meta]")[0].textContent = now.meta;
          const link = q("[data-project-link]")[0] as HTMLAnchorElement;
          link.textContent = now.host;
          link.href = `https://${now.host}`;
          gsap.fromTo(info, { y: reduced ? 0 : 8 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.7, ease: "sine.out", stagger: 0.08 });
        } });
        gsap.delayedCall(reduced ? 0.05 : 0.9, () => { busy = false; });
      };
      const step = (dir: number) => {
        if (busy) return;
        if (CHAPTERS[index] === "projects") {
          const next = project + dir;
          if (next >= 0 && next < PROJECT_COUNT) return flipTo(next);
        }
        goTo(index + dir);
      };
      q("[data-go]").forEach((b, i) => b.addEventListener("click", () => goTo(i)));
      Observer.create({ target: window, type: "wheel,touch", wheelSpeed: -1, tolerance: 14, preventDefault: true, lockAxis: true, onDown: () => step(-1), onUp: () => step(1), onLeft: () => step(1), onRight: () => step(-1) });
      onKey = (e) => {
        if (["ArrowDown", "PageDown", " ", "ArrowRight"].includes(e.key)) step(1);
        else if (["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key)) step(-1);
      };
      window.addEventListener("keydown", onKey);

      // intro: out of the dark onto a close-up of the mark, then the camera pulls back and sinks until
      // you see what the mark is on and where it stands; the words come last
      if (!reduced) {
        const intro = { v: 0 };
        const play = gsap.timeline({ paused: true, onComplete: () => { busy = false; } });
        scene.ready.then(() => play.play(), (e) => console.error(e));
        play
          .fromTo(q("[data-veil]"), { opacity: 1 }, { opacity: 0, duration: 2.8, ease: "sine.inOut" }, 0)
          .to(intro, { v: 1, duration: 6.4, ease: "sine.inOut", onUpdate: () => scene.setIntro(intro.v) }, 0.3)
          .fromTo(q("[data-ui]"), { opacity: 0 }, { opacity: 1, duration: 2, ease: "sine.out", stagger: 0.15 }, 4.6)
          .call(() => show(0), [], 4.4)
          .fromTo(q("[data-cue]"), { opacity: 0 }, { opacity: 1, duration: 1.8, ease: "sine.out" }, 6.2);
      } else {
        gsap.set(q("[data-veil]"), { opacity: 0 });
        gsap.set(q("[data-ui], [data-cue]"), { opacity: 1 });
        show(0);
        busy = false;
      }
    }, el);

    return () => {
      window.removeEventListener("pointermove", onMove);
      if (onKey) window.removeEventListener("keydown", onKey);
      ctx.revert();
      scene.dispose();
      document.body.style.background = prevBg;
    };
  }, []);

  return (
    <div ref={root} className={s.root}>
      {FONTS.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}

      <header className={s.header}>
        <div data-ui>
          <Mark />
        </div>
        <div className={s.bar} data-ui data-bar aria-hidden="true" />
        <span />
      </header>

      <div className={s.track} data-track>
        <div className={s.stage}>
          <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
          <div className={s.scrim} aria-hidden="true" />
          <div className={s.veil} data-veil aria-hidden="true" />

          <section className={s.chapter} data-chapter="landing">
            <h1 className={s.title}>
              <Words text="Finn Vangronsveld" accent="Vangronsveld" />
            </h1>
            <p className={s.sub}>
              <Words text="Driven and curious." />
            </p>
          </section>

          <section className={s.chapter} data-chapter="meet">
            {/* the visible title is drawn inside the 3D scene, behind the laptop; this one is for screen readers */}
            <h2 className={s.srOnly}>
              <Words text="Meet Finn" accent="Finn" />
            </h2>
            <p className={s.sub}>
              <Words text="Applied Computer Science student and founder of FlipForward, a one-person web agency." />
            </p>
          </section>

          <section className={`${s.chapter} ${s.about}`} data-chapter="about">
            <div className={s.aboutText}>
              <p className={s.eyebrow} data-line>
                <Words text="About me" />
              </p>
              <h2 className={s.aboutTitle} data-line>
                <Words text="The bridge between the client and IT." />
              </h2>
              <i className={s.rule} data-rule />
              <ul className={s.facts}>
                <li data-line>
                  <Words text="Third year of Applied Computer Science at Thomas More Geel, graduating in 2027." />
                </li>
                <li data-line>
                  <Words text="Most drawn to project management and AI. Open to jobs and freelance work." />
                </li>
                <li data-line>
                  <Words text="Based in the Kempen, Belgium." />
                </li>
                <li data-line>
                  <Words text="A scout for fifteen years, a leader for four. Photography on the side." />
                </li>
              </ul>
            </div>
          </section>

          <section className={`${s.chapter} ${s.about} ${s.features}`} data-chapter="features">
            <div className={s.aboutText}>
              <p className={s.eyebrow}>
                <Words text="Features" />
              </p>
              <h2 className={s.aboutTitle}>
                <Words text="What I bring." />
              </h2>
              <i className={s.rule} data-rule />
              <ul className={s.facts}>
                <li>
                  <Words text="Bridge between client and IT. Social, and the project manager in every school project." />
                </li>
                <li>
                  <Words text="Ideas first, AI to build. I like inventing projects and let AI do much of the building." />
                </li>
                <li>
                  <Words text="A creative eye. Photography, content creation and DJ sets." />
                </li>
                <li className={s.skills}>
                  <Words text="Java · C# · .NET · PHP · Python · React · SQL" />
                </li>
              </ul>
            </div>
          </section>

          <section className={`${s.chapter} ${s.projects}`} data-chapter="projects">
            <div className={s.projectInfo}>
              <p className={s.eyebrow}>
                <Words text="Projects" />
              </p>
              <h2 className={`${s.aboutTitle} ${s.projectTitle}`} data-project>
                <span data-word data-project-name>
                  {PROJECT_INFO[0].name}
                </span>
              </h2>
              <p className={`${s.projectMeta} ${s.todo}`} data-project>
                <span data-word data-project-meta>
                  {PROJECT_INFO[0].meta}
                </span>
              </p>
              <p className={s.projectMeta} data-project>
                <span data-word>
                  <a className={s.projectLink} data-project-link href={`https://${PROJECT_INFO[0].host}`} target="_blank" rel="noopener noreferrer">
                    {PROJECT_INFO[0].host}
                  </a>
                </span>
              </p>
              <p className={s.projectCount} data-fade>
                <span data-project-n>01</span> / 0{PROJECT_COUNT}
              </p>
            </div>
          </section>

          <section className={`${s.chapter} ${s.about} ${s.features} ${s.timeline}`} data-chapter="timeline">
            <div className={s.aboutText}>
              <p className={s.eyebrow}>
                <Words text="Timeline" />
              </p>
              <h2 className={s.aboutTitle}>
                <Words text="So far." />
              </h2>
              <i className={s.rule} data-rule />
              <ol className={s.steps}>
                {TIMELINE.map(([when, what]) => (
                  <li key={when + what}>
                    <span className={s.when}>
                      <Words text={when} />
                    </span>
                    <span>
                      <Words text={what} />
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <nav className={s.nav} data-nav aria-label="Chapters">
            {["Home", "Meet", "About", "Features", "Projects", "Timeline"].map((label) => (
              <button key={label} type="button" data-go>
                {label}
              </button>
            ))}
          </nav>
          <svg className={s.defs} aria-hidden="true">
            <filter id="product-glass" x="-10%" y="-40%" width="120%" height="180%">
              <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="7" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>

          <p className={s.counter} data-ui aria-hidden="true">
            <span data-counter>01</span>
            <i />
            <span>06</span>
          </p>

          <p className={s.credit}>
            Laptop model: &ldquo;Laptop (Dell XPS)&rdquo; by LagzDesign, CC BY 4.0, adapted. Light: Poly Haven, CC0
          </p>

          <div className={s.cue} data-cue aria-hidden="true">
            <span>Scroll</span>
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
