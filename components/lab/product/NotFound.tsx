"use client";

import { useEffect, useRef, useState } from "react";
import { createProductScene } from "./scene";
import { createRunner, type RunnerState } from "./runner";
import s from "./notfound.module.css";

const FONTS = ["zodiak@400,401", "satoshi@400,500"].map((f) => `https://api.fontshare.com/v2/css?f[]=${f}&display=swap`);

/** The 404: a dark room, one lamp on the closed laptop, the mark glowing, and a small runner in the air above it. */
export default function NotFound() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [game, setGame] = useState<RunnerState>("idle");

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const runner = createRunner((state) => setGame(state));
    const scene = createProductScene(canvas.current!, { reducedMotion, night: runner });
    let alive = true;
    scene.ready.then(
      () => alive && setReady(true),
      () => alive && setReady(true),
    );
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
      // a focused link or button keeps its own keys
      if (e.code === "Space" && (e.target as Partial<HTMLElement> | null)?.closest?.("a, button")) return;
      e.preventDefault();
      if (!e.repeat) runner.press();
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Partial<HTMLElement> | null)?.closest?.("a, button")) return;
      runner.press();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      scene.dispose();
    };
  }, []);

  const how = "Press space or tap";
  return (
    <main className={s.root} data-ready={ready ? "" : undefined}>
      {FONTS.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="default" />
      ))}
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <div className={s.words}>
        <p className={s.code}>404</p>
        <h1 className={s.title}>
          This page is <em>not here.</em>
        </h1>
        <p className={s.hint} aria-live="polite">
          {game === "over" ? `Ouch. ${how} to try again.` : game === "running" ? " " : `${how} to play while you are here.`}
        </p>
        {/* a full page load on purpose: the home page starts its own intro from scratch */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className={s.home} href="/">
          Back to home
        </a>
      </div>
    </main>
  );
}
