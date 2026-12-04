"use client";

import { useEffect, useRef } from "react";
import type React from "react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { createProductScene, PROJECT_COUNT } from "./scene";
import s from "./product.module.css";

const FONTS = ["zodiak@400,401", "satoshi@400,500"].map((f) => `https://api.fontshare.com/v2/css?f[]=${f}&display=swap`);

/** The personal side story, reached from About. Text in [brackets] is still to come from Finn. */
const SIDE = [
  {
    id: "personal",
    nav: "Personal",
    eyebrow: "More about me",
    title: "Meet Finn, for real.",
    facts: [
      "A scout my whole life: I learned to walk at camp, where my parents were the cooks.",
      "Fifteen years in by now, four of them as a leader.",
      "World Scout Jamboree 2023, South Korea.",
      "[More about you outside school and work?]",
    ],
  },
  {
    id: "interests",
    nav: "Interests",
    eyebrow: "Interests",
    title: "What keeps me busy.",
    facts: ["Cars. [Which ones, and why?]", "Gaming. [What do you play?]", "Hardstyle. [Favourite artists or festivals?]"],
  },
  {
    id: "photography",
    nav: "Photography",
    eyebrow: "Photography and travel",
    title: "Shot on a Sony a7 III.",
    facts: ["Morocco, 2023.", "South Korea, 2023, for the World Scout Jamboree.", "Bali and Java, 2024.", "South Africa, 2026.", "[What do you like to photograph?]"],
  },
  {
    id: "music",
    nav: "Music",
    eyebrow: "Music",
    title: "Behind the decks.",
    facts: ["DJ since September 2023.", "ATLAZ Records, my own business since February 2026.", "[What do you play, and where?]"],
  },
];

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

type Kind = "education" | "professional" | "personal";
const KINDS: { id: Kind; label: string }[] = [
  { id: "education", label: "Education" },
  { id: "professional", label: "Professional" },
  { id: "personal", label: "Personal" },
];
const TIMELINE: { when: string; what: string; kind: Kind }[] = [
  { when: "Since childhood", what: "Scout. Now in my 15th year, the 4th as a leader", kind: "personal" },
  { when: "2017 – 2024", what: "Sint-Clara College, Arendonk. ASO STEM", kind: "education" },
  { when: "Feb 2023", what: "First client website", kind: "professional" },
  { when: "Summer 2023", what: "Morocco, then the World Scout Jamboree in South Korea", kind: "personal" },
  { when: "Sep 2023", what: "Started as a DJ", kind: "professional" },
  { when: "2024", what: "Applied Computer Science, Thomas More Geel", kind: "education" },
  { when: "Jul 2024", what: "Bali and Java", kind: "personal" },
  { when: "Nov 2025", what: "Private chauffeur at Get Driven", kind: "professional" },
  { when: "Feb 2026", what: "Founded ATLAZ Records, my one-person business", kind: "professional" },
  { when: "Jul 2026", what: "South Africa", kind: "personal" },
  { when: "Oct 2026", what: "FlipForward, my web agency, joins the business", kind: "professional" },
  { when: "Mar 2027", what: "Internship at VanRoey, Turnhout (planned)", kind: "professional" },
  { when: "2027", what: "Graduation (planned)", kind: "education" },
];

function KindIcon({ kind }: { kind: Kind }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {kind === "education" && <path d="M2 9l10-5 10 5-10 5z M6 11.5v4c0 1.6 2.7 3 6 3s6-1.4 6-3v-4" />}
      {kind === "professional" && <path d="M5 7h14a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2z M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2 M3 13h18" />}
      {kind === "personal" && <path d="M12 3a9 9 0 100 18 9 9 0 000-18z M15.5 8.5l-2 5-5 2 2-5z" />}
    </svg>
  );
}

/** The five parts of the mark as outlines, so a line can be drawn along each. */
const MARK_PATHS = [
  "M999.41 999.68h8000.54v1493.69H999.41z",
  "M999.41 999.68h1498.58v7995.66H999.41z",
  "M3493.78 3496.5h5506.17v1501.02H3493.78z",
  "M3493.78 5993.31h1506.72v3002.03H3493.78z",
  "M7506.25 5993.31a1501.02 1501.02 0 110 3002.04a1501.02 1501.02 0 110-3002.04z",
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
    // The mark appears first, in plain CSS. Only then does the heavy part start (the 3D scene, its model and
    // textures), so nothing competes with that first second; the camera move begins once all of it is ready.
    const start = () => {
    const el = root.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    // set once the page's own animation helpers exist; the scene calls it when the laptop is opened to play
    let onPlay: (on: boolean) => void = () => {};
    // the visitor's own choice wins and is remembered; without one the scene watches its frame rate and decides
    const saved = (() => {
      try {
        return window.localStorage.getItem("product-graphics");
      } catch {
        return null;
      }
    })();
    const lowButton = el.querySelector<HTMLButtonElement>("[data-low]");
    const scene = createProductScene(canvas.current!, {
      reducedMotion: reduced,
      quality: saved === "low" || saved === "high" ? saved : "auto",
      onQuality: (low) => {
        // in the plain mode the glass bar and the blend with the page go too: both are costly on weak graphics chips
        el.toggleAttribute("data-lite", low);
        lowButton?.setAttribute("aria-pressed", String(low));
      },
      onPlay: (on) => onPlay(on),
      // the line under the mark fills as the model and the light arrive
      onProgress: (done) => el.querySelector<HTMLElement>("[data-load] b")?.style.setProperty("transform", `scaleX(${done})`),
      // what the pointer is over in the side story: a small label next to the cursor
      onProp: (label) => {
        const tip = el.querySelector<HTMLElement>("[data-tip]");
        if (!tip) return;
        if (label) tip.textContent = label;
        tip.toggleAttribute("data-on", !!label);
      },
    });
    // the side story is still being filled in: its door only shows with ?personal in the address
    if (new URLSearchParams(window.location.search).has("personal")) el.setAttribute("data-personal", "");
    const prevBg = document.body.style.background;
    const onLow = () => {
      const next = lowButton?.getAttribute("aria-pressed") === "true" ? "high" : "low";
      try {
        window.localStorage.setItem("product-graphics", next);
      } catch {}
      scene.setQuality(next);
    };
    lowButton?.addEventListener("click", onLow);

    gsap.registerPlugin(Observer);

    // the laptop leans a little towards the pointer; scrolling stays in charge
    const onTip = (e: PointerEvent) => {
      el.style.setProperty("--tip-x", `${e.clientX}px`);
      el.style.setProperty("--tip-y", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", onTip);
    const onMove = (e: PointerEvent) => scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    if (fine && !reduced) window.addEventListener("pointermove", onMove);

    const CHAPTERS = ["landing", "meet", "about", "features", "projects", "timeline", "end"];
    let onKey: ((e: KeyboardEvent) => void) | undefined;
    let unwatch: (() => void) | undefined;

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
      document.body.style.background = "#cfcecb";

      const inkAt = gsap.utils.interpolate("#fbf6ec", "#17171a");
      const story = { p: 0 };
      // the landscape gives way to a pale room, and the words turn from cream to ink with it
      const lightAt = (p: number) => gsap.utils.clamp(0, 1, (p - 0.2) / 0.7);
      const look = (light: number, p: number) => {
        el.style.setProperty("--light", String(light));
        el.style.setProperty("--ink", inkAt(light));
        el.style.setProperty("--progress", String(p / (CHAPTERS.length - 1)));
      };
      const apply = () => {
        scene.setProgress(story.p);
        look(lightAt(story.p), story.p);
      };
      apply();

      // one scroll, swipe or key press = one step: the story glides to the next keyframe by itself.
      // Inside the projects chapter a step first walks through the projects, then moves on.
      let index = 0;
      let project = 0;
      let busy = true;
      const nav = q("[data-nav]");
      let skipIntro: (() => void) | undefined;
      const chrome = (next: number) => {
        gsap.to(q("[data-cue]"), { opacity: next === 0 ? 1 : 0, duration: 0.6 });
        gsap.to(nav, { autoAlpha: next === 0 ? 0 : 1, y: next === 0 ? -12 : 0, duration: 0.8, ease: "sine.out" });
        gsap.to(q("[data-bar]"), { opacity: next === 0 ? 1 : 0, duration: 0.5 });
        q("[data-go]").forEach((b, i) => b.toggleAttribute("data-active", i === next));
        q("[data-chapter]").forEach((c, i) => c.toggleAttribute("data-current", i === next));
        el.toggleAttribute("data-past", next !== 0);
        el.toggleAttribute("data-end", next >= CHAPTERS.length - 2);
        const counter = q("[data-counter]")[0];
        if (counter) counter.textContent = `0${next + 1}`;
      };
      const goTo = (target: number) => {
        const next = gsap.utils.clamp(0, CHAPTERS.length - 1, target);
        if (busy || next === index) return;
        busy = true;
        hide(index);
        chrome(next);
        const distance = Math.abs(next - index);
        index = next;
        // one ease only: the camera path already eases itself, so the clock runs almost evenly
        const travel = reduced ? 0.01 : Math.min(3.2, 1.5 + distance * 0.5);
        gsap.to(story, { p: index, duration: travel, ease: "power1.inOut", onUpdate: apply, onComplete: () => { busy = false; } });
        show(index, travel * 0.5);
      };
      // The navigation does not replay the journey: the laptop travels straight from where it is to the
      // chapter you picked, as if that chapter were simply the next one. `spin` is the restart from the end:
      // a full turn too many, with all the lights flying past.
      const fly = (target: number, spin = false) => {
        busy = true;
        hide(index);
        chrome(target);
        index = target;
        const from = story.p;
        const m = { t: 0 };
        const travel = spin ? 4.4 : 1.7;
        gsap.killTweensOf(story);
        gsap.to(m, {
          t: 1,
          duration: travel,
          ease: spin ? "power2.inOut" : "power1.inOut",
          onUpdate: () => {
            scene.setBlend(from, target, m.t, spin);
            look(gsap.utils.interpolate(lightAt(from), lightAt(target), m.t), gsap.utils.interpolate(from, target, m.t));
          },
          onComplete: () => { story.p = target; apply(); busy = false; },
        });
        show(index, travel * (spin ? 0.72 : 0.5));
      };
      const jumpTo = (target: number) => {
        if (skipIntro) return skipIntro();
        if (busy || target === index) return;
        if (reduced || Math.abs(target - index) === 1) return goTo(target);
        fly(target);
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
          link.href = `https://${now.host}`;
          link.setAttribute("aria-label", `Visit ${now.host}`);
          gsap.fromTo(info, { y: reduced ? 0 : 8 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.7, ease: "sine.out", stagger: 0.08 });
        } });
        gsap.delayedCall(reduced ? 0.05 : 0.9, () => { busy = false; });
      };
      // timeline: the list slides so the current moment sits in the middle of its window
      let moment = 0;
      const tlItems = q("[data-tl-item]") as HTMLElement[];
      const tlView = q("[data-tl-view]")[0] as HTMLElement;
      const tlTrack = q("[data-tl-track]")[0] as HTMLElement;
      const placeMoment = (i: number, instant = false) => {
        moment = i;
        tlItems.forEach((item, n) => {
          item.toggleAttribute("data-active", n === i);
          item.style.setProperty("--far", String(Math.min(3, Math.abs(n - i))));
        });
        const item = tlItems[i];
        const y = tlView.clientHeight / 2 - (item.offsetTop + item.offsetHeight / 2);
        gsap.to(tlTrack, { y, duration: instant || reduced ? 0 : 0.55, ease: "power3.out", overwrite: true });
      };
      placeMoment(0, true);
      q("[data-restart]")[0]?.addEventListener("click", () => {
        if (busy || CHAPTERS[index] !== "end") return;
        project = 0;
        scene.setProject(0);
        q("[data-project-n]").forEach((n) => (n.textContent = "01"));
        placeMoment(0, true);
        if (reduced) goTo(0);
        else fly(0, true);
      });
      tlItems.forEach((item, n) => item.addEventListener("click", () => placeMoment(n)));
      // the laptop opened up to play on (last page): the page's words step aside and the keys go to the laptop
      let playing = false;
      onPlay = (on) => {
        playing = on;
        gsap.to(q("[data-play-hint]"), { opacity: on ? 0.6 : 0, duration: 0.6, delay: on ? 0.8 : 0 });
        if (CHAPTERS[index] !== "end") return;
        if (on) hide(index);
        else show(index, 0.5);
      };
      // ── the personal side story ──────────────────────────────────────────────────────────────────
      // From About: the laptop shuts and leaves, the room turns to green dusk, the menu swaps to the side
      // story's own pages, and a Back button beside it leads to About again.
      let side = -1;
      const sideAt = { v: 0, page: 0 };
      const sideWords = (i: number) => q(`[data-side-page='${SIDE[i].id}'] [data-word]`);
      const sideExtras = (i: number) => q(`[data-side-page='${SIDE[i].id}'] [data-rule], [data-side-page='${SIDE[i].id}'] [data-fade]`);
      SIDE.forEach((_, i) => {
        gsap.set(sideWords(i), { opacity: 0 });
        gsap.set(sideExtras(i), { opacity: 0 });
      });
      const showSide = (i: number, delay = 0) => {
        const w = sideWords(i);
        gsap.fromTo(w, { opacity: 0, filter: blur(18), y: reduced ? 0 : 14 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 1.1, ease: "power2.out", stagger: Math.min(0.14, 2 / w.length), delay, overwrite: true });
        gsap.to(sideExtras(i), { opacity: 1, scaleX: 1, duration: 1.4, ease: "sine.out", delay: delay + 0.5, overwrite: true });
      };
      const hideSide = (i: number) => {
        gsap.to(sideWords(i), { opacity: 0, filter: blur(18), y: reduced ? 0 : -10, duration: 0.45, ease: "sine.in", stagger: 0.01, overwrite: true });
        gsap.to(sideExtras(i), { opacity: 0, duration: 0.5, overwrite: true });
      };
      const applySide = () => {
        scene.setSide(sideAt.v, sideAt.page);
        look(gsap.utils.interpolate(lightAt(story.p), 0, sideAt.v), story.p);
      };
      const sideChrome = (page: number) => {
        q("[data-side-go]").forEach((b, i) => b.toggleAttribute("data-active", i === page));
        q("[data-side-page]").forEach((c, i) => c.toggleAttribute("data-current", i === page));
        const counter = q("[data-counter]")[0];
        if (counter) counter.textContent = page < 0 ? `0${index + 1}` : `0${page + 1}`;
        const total = q("[data-total]")[0];
        if (total) total.textContent = page < 0 ? "07" : `0${SIDE.length}`;
      };
      const enterSide = () => {
        if (busy || side >= 0 || CHAPTERS[index] !== "about") return;
        busy = true;
        side = 0;
        hide(index);
        q("[data-chapter]").forEach((c) => c.removeAttribute("data-current"));
        el.setAttribute("data-side", "");
        sideChrome(0);
        gsap.to(sideAt, { v: 1, duration: reduced ? 0.01 : 2.3, ease: "power2.inOut", onUpdate: applySide, onComplete: () => { busy = false; } });
        showSide(0, reduced ? 0 : 1.3);
      };
      const goSide = (next: number) => {
        if (busy || side < 0 || next === side || next < 0 || next >= SIDE.length) return;
        busy = true;
        hideSide(side);
        side = next;
        sideChrome(next);
        gsap.to(sideAt, { page: next, duration: reduced ? 0.01 : 1.4, ease: "power2.inOut", onUpdate: applySide, onComplete: () => { busy = false; } });
        showSide(next, reduced ? 0 : 0.7);
      };
      const leaveSide = () => {
        if (busy || side < 0) return;
        busy = true;
        hideSide(side);
        sideChrome(-1);
        el.removeAttribute("data-side");
        chrome(index);
        gsap.to(sideAt, { v: 0, duration: reduced ? 0.01 : 2, ease: "power2.inOut", onUpdate: applySide, onComplete: () => { side = -1; sideAt.page = 0; scene.setSide(0, 0); busy = false; } });
        show(index, reduced ? 0 : 1.1);
      };
      q("[data-more]")[0]?.addEventListener("click", enterSide);
      q("[data-back]")[0]?.addEventListener("click", leaveSide);
      q("[data-side-go]").forEach((b, i) => b.addEventListener("click", () => goSide(i)));

      const step = (dir: number) => {
        if (skipIntro) return skipIntro();
        if (side >= 0) return goSide(side + dir);
        if (playing) return scene.setPlay(false);
        if (busy) return;
        if (CHAPTERS[index] === "timeline") {
          const next = moment + dir;
          if (next >= 0 && next < tlItems.length) {
            placeMoment(next);
            busy = true;
            gsap.delayedCall(reduced ? 0.05 : 0.22, () => { busy = false; });
            return;
          }
        }
        if (CHAPTERS[index] === "projects") {
          const next = project + dir;
          if (next >= 0 && next < PROJECT_COUNT) return flipTo(next);
        }
        goTo(index + dir);
      };
      q("[data-go]").forEach((b, i) => b.addEventListener("click", () => jumpTo(i)));
      // Liquid glass: the bar bends what is behind it like a thick pill of glass. A displacement map made
      // to the bar's exact size pushes the picture inwards along the rim (strongest at the very edge), which
      // is what a rounded glass edge does to the light passing through it.
      const navEl = nav[0] as HTMLElement;
      const mapEl = q("[data-glass-map]")[0];
      const lens = () => {
        const w = Math.round(navEl.offsetWidth);
        const h = Math.round(navEl.offsetHeight);
        if (!w || !h || !mapEl) return;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const x = c.getContext("2d")!;
        const img = x.createImageData(w, h);
        const rad = h / 2;
        const bevel = rad * 0.95;
        for (let py = 0; py < h; py++)
          for (let px = 0; px < w; px++) {
            const cx = Math.min(w - rad, Math.max(rad, px + 0.5));
            const dx = px + 0.5 - cx;
            const dy = py + 0.5 - rad;
            const dist = Math.hypot(dx, dy) || 1;
            const t = Math.min(1, Math.max(0, 1 - (rad - dist) / bevel));
            const push = t * t * t;
            const o = (py * w + px) * 4;
            img.data[o] = 128 - (dx / dist) * push * 127;
            img.data[o + 1] = 128 - (dy / dist) * push * 127;
            img.data[o + 2] = 128;
            img.data[o + 3] = 255;
          }
        x.putImageData(img, 0, 0);
        mapEl.setAttribute("href", c.toDataURL());
        mapEl.setAttribute("width", String(w));
        mapEl.setAttribute("height", String(h));
        // the Back button sits just left of the bar, wherever the bar's edge is
        el.style.setProperty("--nav-half", `${w / 2}px`);
      };
      lens();
      const sized = new ResizeObserver(() => { lens(); placeMoment(moment, true); });
      sized.observe(navEl);
      sized.observe(tlView);
      unwatch = () => sized.disconnect();

      Observer.create({ target: window, type: "wheel,touch", wheelSpeed: -1, tolerance: 14, preventDefault: true, lockAxis: true, onDown: () => step(-1), onUp: () => step(1), onLeft: () => step(1), onRight: () => step(-1) });
      onKey = (e) => {
        if (playing) {
          if (scene.key(e.key)) return e.preventDefault();
          if (e.key === "Escape") scene.setPlay(false);
          return;
        }
        if (side >= 0 && e.key === "Escape") return leaveSide();
        // a focused button keeps its own space bar
        if (e.key === " " && (e.target as HTMLElement | null)?.closest?.("button, a")) return;
        if (["ArrowDown", "PageDown", " ", "ArrowRight"].includes(e.key)) step(1);
        else if (["ArrowUp", "PageUp", "ArrowLeft"].includes(e.key)) step(-1);
      };
      window.addEventListener("keydown", onKey);

      // intro: the page opens on the lid's own colour with the mark flashing in (pure CSS, so it runs while
      // the model loads). Once the scene is there the cover lifts off the very same view, a close-up of the
      // mark on the lid, and the camera pulls back until you see it is a laptop. Scrolling spools it forward.
      if (!reduced) {
        const intro = { v: 0 };
        const play = gsap.timeline({ paused: true, onComplete: () => { busy = false; skipIntro = undefined; } });
        skipIntro = () => play.timeScale(7);
        scene.ready.then(() => gsap.delayedCall(0.45, () => play.play()), (e) => console.error(e));
        play
          .to(q("[data-veil]"), { opacity: 0, duration: 0.7, ease: "sine.inOut" }, 0)
          .to(intro, { v: 1, duration: 5.6, ease: "sine.inOut", onUpdate: () => scene.setIntro(intro.v) }, 0.25)
          .fromTo(q("[data-ui]"), { opacity: 0 }, { opacity: 1, duration: 1.8, ease: "sine.out", stagger: 0.15 }, 3.9)
          .call(() => show(0), [], 3.7)
          .fromTo(q("[data-cue]"), { opacity: 0 }, { opacity: 1, duration: 1.6, ease: "sine.out" }, 5.3);
      } else {
        gsap.set(q("[data-veil]"), { opacity: 0 });
        gsap.set(q("[data-ui], [data-cue]"), { opacity: 1 });
        show(0);
        busy = false;
      }
    }, el);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointermove", onTip);
      if (onKey) window.removeEventListener("keydown", onKey);
      unwatch?.();
      ctx.revert();
      scene.dispose();
      document.body.style.background = prevBg;
    };
    };
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop: (() => void) | undefined;
    const timer = window.setTimeout(() => { stop = start(); }, quiet ? 0 : 1150);
    return () => {
      window.clearTimeout(timer);
      stop?.();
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
          <div className={s.veil} data-veil aria-hidden="true">
            {/* nothing, then a flash, and the mark is there; a streak of light runs over it once */}
            <i className={s.flash} />
            <i className={s.streak} />
            <i className={s.loadLine} data-load>
              <b />
            </i>
            <svg className={s.introMark} viewBox="999 999 8002 8002">
              <defs>
                <clipPath id="product-mark-clip">
                  {MARK_PATHS.map((d) => (
                    <path key={d} d={d} />
                  ))}
                </clipPath>
                <linearGradient id="product-shine">
                  <stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <g clipPath="url(#product-mark-clip)">
                <rect className={s.introInk} x="999" y="999" width="8002" height="8002" />
                <rect className={s.introShine} x="-3600" y="-2000" width="3000" height="14000" fill="url(#product-shine)" />
              </g>
            </svg>
          </div>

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
              <button type="button" className={`${s.visit} ${s.more}`} data-more data-fade>
                More about me
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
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
                  <a className={s.visit} data-project-link href={`https://${PROJECT_INFO[0].host}`} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${PROJECT_INFO[0].host}`}>
                    Visit
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7 17L17 7M9 7h8v8" />
                    </svg>
                  </a>
                </span>
              </p>
              <p className={s.projectCount} data-fade>
                <span data-project-n>01</span> / 0{PROJECT_COUNT}
              </p>
            </div>
          </section>

          <section className={`${s.chapter} ${s.timeline}`} data-chapter="timeline">
            <div className={s.tl}>
              <p className={s.eyebrow}>
                <Words text="Timeline" />
              </p>
              <h2 className={s.aboutTitle}>
                <Words text="So far." />
              </h2>
              <ul className={s.legend} data-fade>
                {KINDS.map((k) => (
                  <li key={k.id} data-kind={k.id}>
                    <i>
                      <KindIcon kind={k.id} />
                    </i>
                    {k.label}
                  </li>
                ))}
              </ul>
              {/* one scroll step moves one moment: the current one sits in the middle, the rest fade up and down */}
              <div className={s.tlView} data-fade data-tl-view>
                <ol className={s.tlTrack} data-tl-track>
                  {TIMELINE.map((e, i) => (
                    <li key={e.when + e.what} data-kind={e.kind} data-tl-item data-active={i === 0 ? "" : undefined}>
                      <i>
                        <KindIcon kind={e.kind} />
                      </i>
                      <span className={s.when}>{e.when}</span>
                      <span className={s.what}>{e.what}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          <section className={`${s.chapter} ${s.end}`} data-chapter="end">
            <h2 className={s.endTitle}>
              <Words text="The end." accent="end." />
            </h2>
            <p className={s.endSub}>
              <Words text="Or the start of something." />
            </p>
            <p className={s.endAction} data-fade>
              <button type="button" className={s.visit} data-restart>
                Start
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20 12a8 8 0 11-2.6-5.9M20 4v5h-5" />
                </svg>
              </button>
            </p>
          </section>

          {SIDE.map((page) => (
            <section key={page.id} className={`${s.chapter} ${s.about}`} data-side-page={page.id}>
              <div className={s.aboutText}>
                <p className={s.eyebrow}>
                  <Words text={page.eyebrow} />
                </p>
                <h2 className={s.aboutTitle}>
                  <Words text={page.title} />
                </h2>
                <i className={s.rule} data-rule />
                <ul className={s.facts}>
                  {page.facts.map((fact) => (
                    <li key={fact} data-todo={fact.includes("[") ? "" : undefined}>
                      <Words text={fact} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}

          <p className={s.tip} data-tip aria-hidden="true" />

          <button type="button" className={s.back} data-back>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13 8H3M7 4 3 8l4 4" />
            </svg>
            Back
          </button>

          <p className={s.playHint} data-play-hint aria-hidden="true">
            Esc or click beside the laptop to close
          </p>

          <nav className={s.nav} data-nav aria-label="Chapters">
            {["Home", "Meet", "About", "Features", "Projects", "Timeline"].map((label) => (
              <button key={label} type="button" data-go>
                {label}
              </button>
            ))}
            {SIDE.map((page) => (
              <button key={page.id} type="button" data-side-go>
                {page.nav}
              </button>
            ))}
          </nav>
          <svg className={s.defs} aria-hidden="true">
            <filter id="product-glass" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage data-glass-map x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
              <feDisplacementMap in="SourceGraphic" in2="map" scale="46" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>

          <p className={s.counter} data-ui aria-hidden="true">
            <span data-counter>01</span>
            <i />
            <span data-total>07</span>
          </p>

          <button type="button" className={s.low} data-low aria-pressed="false">
            Low graphics
          </button>

          <details className={s.credit}>
            <summary>Credits</summary>
            <p>Laptop model: &ldquo;Laptop (Dell XPS)&rdquo; by LagzDesign, CC BY 4.0, adapted.</p>
            <p>Car: &ldquo;2021 Porsche 911 Turbo S (992)&rdquo; by Ddiaz Design, CC BY-NC-SA 4.0, repainted.</p>
            <p>Camera: &ldquo;Sony Alpha 3&rdquo; by Khem Jay, Sketchfab Standard licence.</p>
            <p>Turntable: &ldquo;MK2 1210 Turntable - Old&rdquo; by GRIP420, CC BY 4.0.</p>
          </details>

          <div className={s.cue} data-cue aria-hidden="true">
            <span>Scroll</span>
            <i />
          </div>
        </div>
      </div>
    </div>
  );
}
