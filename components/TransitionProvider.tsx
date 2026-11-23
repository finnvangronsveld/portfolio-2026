"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";

// Keep animations on wall-clock time, so a throttled or backgrounded tab never ends up half-revealed.
if (typeof window !== "undefined") gsap.ticker.lagSmoothing(0);

type Go =(href: string, opts: { color: string; label: string; x?: number; y?: number }) => void;
type Ctx = { go: Go; wheelOpen: boolean; setWheelOpen: (v: boolean) => void };

const TransitionCtx = createContext<Ctx | null>(null);
export const useTransition = () => {
  const c = useContext(TransitionCtx);
  if (!c) throw new Error("useTransition outside TransitionProvider");
  return c;
};

/**
 * Full-screen "switch" transition: a circle of the character's colour grows from the click,
 * the name slams in, the route changes, then the curtain lifts off the new world.
 */
export default function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const overlay = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const pending = useRef<string | null>(null);
  const busy = useRef(false);
  const [text, setText] = useState("");
  const [wheelOpen, setWheelOpen] = useState(false);

  const go: Go = useCallback(
    (href, { color, label: name, x, y }) => {
      if (busy.current) return;
      if (href === pathname) {
        setWheelOpen(false);
        return;
      }
      busy.current = true;
      setText(name);
      const el = overlay.current!;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const cx = x ?? innerWidth / 2;
      const cy = y ?? innerHeight / 2;
      gsap.killTweensOf([el, label.current]);
      gsap.set(el, { display: "grid", backgroundColor: color, clipPath: `circle(0px at ${cx}px ${cy}px)` });
      gsap.set(label.current, { yPercent: 110, skewY: 6 });
      pending.current = href;
      const tl = gsap.timeline({
        onComplete: () => {
          setWheelOpen(false);
          router.push(href);
        },
      });
      if (reduce) {
        tl.set(el, { clipPath: "circle(150% at 50% 50%)" }).set(label.current, { yPercent: 0, skewY: 0 });
      } else {
        tl.to(el, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${cx}px ${cy}px)`, duration: 0.65, ease: "power3.inOut" })
          .to(label.current, { yPercent: 0, skewY: 0, duration: 0.45, ease: "power4.out" }, "-=0.2");
      }
    },
    [pathname, router],
  );

  // When the new route has rendered, lift the curtain.
  useEffect(() => {
    if (!pending.current || pending.current !== pathname) return;
    pending.current = null;
    window.scrollTo(0, 0);
    const el = overlay.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap
      .timeline({
        delay: reduce ? 0 : 0.15,
        onComplete: () => {
          gsap.set(el, { display: "none" });
          busy.current = false;
          window.dispatchEvent(new Event("world:enter"));
        },
      })
      .to(label.current, { yPercent: -110, duration: reduce ? 0 : 0.35, ease: "power3.in" })
      .to(el, { clipPath: "inset(0% 0% 100% 0%)", duration: reduce ? 0 : 0.7, ease: "power4.inOut" }, "-=0.05");
  }, [pathname]);

  return (
    <TransitionCtx.Provider value={{ go, wheelOpen, setWheelOpen }}>
      {children}
      <div ref={overlay} className="curtain" aria-hidden="true">
        <div className="curtain-mask">
          <div ref={label} className="curtain-label">{text}</div>
        </div>
      </div>
    </TransitionCtx.Provider>
  );
}
