// Hand-built SVG key art for each character. Deterministic (seeded) so server and client render the same.
// Animated parts use the scene classes in globals.css; layers with data-depth drift with the pointer.
import type { CharacterId } from "@/content";

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n: number) => +n.toFixed(1);

type SceneProps = { id?: string; className?: string };

/* ======================= PERSONAL: festival main stage ======================= */
export function PersonalScene({ id = "p", className }: SceneProps) {
  const R = rng(11);
  const stars = Array.from({ length: 40 }, () => [f(R() * 600), f(R() * 260), f(0.4 + R() * 1.2), f(R() * 4)]);
  const lasers = Array.from({ length: 11 }, (_, i) => -150 + i * 12);
  const bars = Array.from({ length: 7 }, (_, i) => i);
  // crowd: three rows of heads and raised arms
  const rows = [
    { y: 700, n: 15, s: 0.8, c: "#1c0a26" },
    { y: 742, n: 12, s: 1, c: "#12061a" },
    { y: 792, n: 9, s: 1.3, c: "#08030c" },
  ];
  const crowd = rows.map((r) =>
    Array.from({ length: r.n }, (_, i) => {
      const x = f((i + 0.3 + R() * 0.4) * (640 / r.n) - 20);
      return { x, arm: R() < 0.55, left: R() < 0.5, d: f(R() * 0.8), h: f(R() * 6) };
    }),
  );
  return (
    <svg className={`scene ${className ?? ""}`} viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0418" />
          <stop offset=".42" stopColor="#3a0b4d" />
          <stop offset=".72" stopColor="#a8175f" />
          <stop offset="1" stopColor="#ff5a4f" />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ff7ac0" stopOpacity=".85" />
          <stop offset="1" stopColor="#ff2e88" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-beam`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff3fb" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff3fb" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-led`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a0636" />
          <stop offset="1" stopColor="#5d0b45" />
        </linearGradient>
        <filter id={`${id}-blur`}><feGaussianBlur stdDeviation="3" /></filter>
        <filter id={`${id}-neon`} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <pattern id={`${id}-scan`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="2" fill="#000" opacity=".28" />
        </pattern>
      </defs>

      <rect width="600" height="800" fill={`url(#${id}-sky)`} />
      <g data-depth="0.2">
        {stars.map(([x, y, r, d], i) => (
          <circle key={i} className="twinkle" style={{ animationDelay: `${d}s` }} cx={x} cy={y} r={r} fill="#ffe9f6" />
        ))}
      </g>

      {/* lasers and spot beams from the stage roof */}
      <g data-depth="0.35">
        <g className="laser-sway" style={{ transformOrigin: "300px 300px" }} filter={`url(#${id}-blur)`}>
          {lasers.map((a, i) => {
            const r = (a * Math.PI) / 180;
            return <line key={i} x1="300" y1="300" x2={f(300 + Math.cos(r) * 900)} y2={f(300 + Math.sin(r) * 900)} stroke={i % 2 ? "#5ff7ea" : "#ffe36b"} strokeWidth="3" opacity=".7" />;
          })}
        </g>
        <g className="laser-sway" style={{ transformOrigin: "300px 300px" }}>
          {lasers.map((a, i) => {
            const r = (a * Math.PI) / 180;
            return <line key={i} x1="300" y1="300" x2={f(300 + Math.cos(r) * 900)} y2={f(300 + Math.sin(r) * 900)} stroke={i % 2 ? "#b9fff8" : "#fff4b8"} strokeWidth="1" opacity=".9" />;
          })}
        </g>
        <polygon className="spot spot-a" style={{ transformOrigin: "150px 300px" }} points="140,300 160,300 260,0 40,0" fill={`url(#${id}-beam)`} />
        <polygon className="spot spot-b" style={{ transformOrigin: "450px 300px" }} points="440,300 460,300 560,0 340,0" fill={`url(#${id}-beam)`} />
      </g>

      <ellipse cx="300" cy="420" rx="300" ry="190" fill={`url(#${id}-glow)`} opacity=".55" />

      {/* stage */}
      <g data-depth="0.55">
        {/* towers */}
        {[60, 520].map((x) => (
          <g key={x} fill="#0b0410" stroke="#2c0e3a" strokeWidth="1.5">
            <rect x={x} y="286" width="20" height="340" />
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d={`M${x} ${300 + i * 30} L${x + 20} ${315 + i * 30}`} fill="none" />
            ))}
          </g>
        ))}
        {/* roof */}
        <path d="M40 300 Q300 190 560 300 L560 318 Q300 210 40 318 Z" fill="#0b0410" />
        <path d="M40 300 Q300 190 560 300" fill="none" stroke="#ff2e88" strokeWidth="2" opacity=".8" />
        {/* LED wall */}
        <rect x="150" y="322" width="300" height="150" rx="3" fill="#07020b" />
        <rect x="156" y="328" width="288" height="138" fill={`url(#${id}-led)`} />
        <text x="300" y="428" textAnchor="middle" className="led-text" fill="#ff5fb0" filter={`url(#${id}-neon)`} style={{ fontFamily: "var(--font-anton), Impact, sans-serif", fontSize: 86, letterSpacing: 4 }}>ATLAZ</text>
        <rect x="156" y="328" width="288" height="138" fill={`url(#${id}-scan)`} />
        <rect className="led-sweep" x="156" y="328" width="60" height="138" fill="#ffffff" opacity=".08" />
        {/* side screens with EQ bars */}
        {[96, 458].map((x) => (
          <g key={x}>
            <rect x={x} y="340" width="46" height="120" fill="#07020b" />
            {bars.map((b) => (
              <rect key={b} className="eq" style={{ animationDelay: `${(b * 0.13 + (x > 300 ? 0.3 : 0)).toFixed(2)}s`, transformOrigin: `0px 456px` }} x={x + 4 + b * 6} y="350" width="4" height="106" fill={b % 2 ? "#5ff7ea" : "#ff5fb0"} />
            ))}
          </g>
        ))}
        {/* speaker stacks */}
        {[18, 512].map((x) => (
          <g key={x}>
            {[470, 520, 570].map((y) => (
              <g key={y}>
                <rect x={x} y={y} width="70" height="48" fill="#08030c" stroke="#24102e" />
                <circle className="thump" style={{ transformOrigin: `${x + 35}px ${y + 24}px` }} cx={x + 35} cy={y + 24} r="17" fill="#150a1c" stroke="#3a1a48" strokeWidth="3" />
              </g>
            ))}
          </g>
        ))}
        {/* deck */}
        <rect x="40" y="618" width="520" height="40" fill="#07020b" />
        {/* DJ */}
        <g className="dj-bob">
          <circle cx="300" cy="526" r="15" fill="#06020a" />
          <path d="M268 574 Q270 548 300 544 Q330 548 332 574 Z" fill="#06020a" />
          <g className="dj-arm" style={{ transformOrigin: "322px 556px" }}>
            <path d="M320 556 L346 516 L352 488" stroke="#06020a" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
          <path d="M282 556 L268 580" stroke="#06020a" strokeWidth="9" strokeLinecap="round" />
        </g>
        {/* booth */}
        <rect x="214" y="572" width="172" height="50" fill="#0b0410" />
        <rect x="214" y="572" width="172" height="5" fill="#ff2e88" />
        <ellipse cx="248" cy="572" rx="20" ry="4" fill="#3a1a48" />
        <ellipse cx="352" cy="572" rx="20" ry="4" fill="#3a1a48" />
        <rect x="290" y="567" width="20" height="5" fill="#5ff7ea" />
        <rect className="booth-led" x="226" y="596" width="148" height="3" fill="#5ff7ea" />
      </g>

      {/* haze */}
      <ellipse cx="300" cy="650" rx="360" ry="60" fill="#ff8ac8" opacity=".18" filter={`url(#${id}-blur)`} />

      {/* crowd */}
      <g data-depth="0.9">
        {rows.map((r, ri) => (
          <g key={ri} fill={r.c}>
            {crowd[ri].map((p, i) => (
              <g key={i} className="bob" style={{ animationDelay: `${p.d}s` }}>
                {p.arm && (
                  <path
                    className="arm"
                    style={{ animationDelay: `${p.d}s`, transformOrigin: `${p.x}px ${r.y}px` }}
                    d={`M${p.x + (p.left ? -8 : 8) * r.s} ${r.y} L${p.x + (p.left ? -16 : 16) * r.s} ${r.y - 52 * r.s - p.h}`}
                    stroke={r.c}
                    strokeWidth={7 * r.s}
                    strokeLinecap="round"
                  />
                )}
                <circle cx={p.x} cy={r.y - 6 * r.s} r={11 * r.s} />
                <rect x={p.x - 20 * r.s} y={r.y + 2} width={40 * r.s} height={80} rx={12 * r.s} />
              </g>
            ))}
          </g>
        ))}
        <path d="M0 800 L0 770 L600 770 L600 800 Z" fill="#08030c" />
      </g>
    </svg>
  );
}

/* ======================= EDUCATION: campus at night, laptop on the desk ======================= */
export function EducationScene({ id = "e", className }: SceneProps) {
  const R = rng(23);
  const stars = Array.from({ length: 60 }, () => [f(R() * 600), f(R() * 300), f(0.4 + R()), f(R() * 4)]);
  const wins: { x: number; y: number; lit: number; warm: boolean; fl: boolean }[] = [];
  for (let c = 0; c < 11; c++)
    for (let r = 0; r < 7; r++) wins.push({ x: 74 + c * 42, y: 330 + r * 34, lit: R(), warm: R() < 0.3, fl: R() < 0.12 });
  const trees = Array.from({ length: 14 }, (_, i) => ({ x: f(i * 46 + R() * 20 - 10), r: f(22 + R() * 22) }));
  const code = Array.from({ length: 9 }, (_, i) => ({ indent: [0, 1, 2, 2, 1, 2, 3, 1, 0][i] * 12, w: f(40 + R() * 90), d: f(i * 0.35), c: ["#5ff7ea", "#ffd27a", "#b9a3ff", "#e8f6f5"][i % 4] }));
  return (
    <svg className={`scene ${className ?? ""}`} viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#020a14" />
          <stop offset=".55" stopColor="#062a3c" />
          <stop offset=".8" stopColor="#0d5a63" />
          <stop offset="1" stopColor="#127873" />
        </linearGradient>
        <radialGradient id={`${id}-moon`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#d8fffb" stopOpacity=".5" />
          <stop offset="1" stopColor="#5ff7ea" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-screen`} cx=".5" cy=".3" r=".9">
          <stop offset="0" stopColor="#5ff7ea" stopOpacity=".55" />
          <stop offset="1" stopColor="#5ff7ea" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-lamp`} cx=".5" cy="0" r="1">
          <stop offset="0" stopColor="#ffd27a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="800" fill={`url(#${id}-sky)`} />
      <g data-depth="0.15">
        {stars.map(([x, y, r, d], i) => (
          <circle key={i} className="twinkle" style={{ animationDelay: `${d}s` }} cx={x} cy={y} r={r} fill="#e6fffd" />
        ))}
        <circle cx="470" cy="130" r="90" fill={`url(#${id}-moon)`} />
        <circle cx="470" cy="130" r="34" fill="#e9fffc" />
        <circle cx="458" cy="122" r="6" fill="#c7ece8" />
        <circle cx="480" cy="142" r="4" fill="#c7ece8" />
      </g>
      {/* campus block */}
      <g data-depth="0.35">
        <rect x="50" y="300" width="500" height="290" fill="#04121c" />
        <rect x="50" y="296" width="500" height="6" fill="#0d3a45" />
        <rect x="260" y="250" width="90" height="50" fill="#04121c" />
        <rect x="270" y="262" width="70" height="8" fill="#5ff7ea" opacity=".7" className="flicker-slow" />
        {wins.map((w, i) => (
          <rect
            key={i}
            className={w.fl ? "flicker" : undefined}
            style={w.fl ? { animationDelay: `${(i % 7) * 0.4}s` } : undefined}
            x={w.x}
            y={w.y}
            width="28"
            height="20"
            fill={w.lit > 0.45 ? (w.warm ? "#ffd27a" : "#7ff7ea") : "#0a2230"}
            opacity={w.lit > 0.45 ? 0.55 + w.lit * 0.4 : 1}
          />
        ))}
      </g>
      <g data-depth="0.5" fill="#021018">
        {trees.map((t, i) => (
          <circle key={i} cx={t.x} cy={600 - t.r * 0.4} r={t.r} />
        ))}
        <rect y="590" width="600" height="40" />
      </g>
      {/* desk */}
      <g data-depth="0.85">
        <rect y="650" width="600" height="150" fill="#06141b" />
        <rect y="650" width="600" height="4" fill="#1a4b52" />
        <ellipse cx="300" cy="640" rx="230" ry="80" fill={`url(#${id}-screen)`} />
        {/* lamp */}
        <path d="M520 650 L520 560 L470 500" stroke="#0b2a33" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M452 486 L494 512 L470 524 Z" fill="#0b2a33" />
        <polygon points="462,516 482,520 560,660 380,660" fill={`url(#${id}-lamp)`} />
        {/* laptop screen */}
        <path d="M176 470 L424 470 L432 640 L168 640 Z" fill="#0b2a33" />
        <path d="M186 480 L414 480 L420 628 L180 628 Z" fill="#031119" />
        {code.map((l, i) => (
          <rect key={i} className="type" style={{ animationDelay: `${l.d}s`, transformOrigin: `${200 + l.indent}px 0px` }} x={200 + l.indent} y={496 + i * 14} width={l.w} height="6" rx="2" fill={l.c} />
        ))}
        <rect className="caret" x="200" y={496 + 9 * 14} width="8" height="9" fill="#5ff7ea" />
        <path d="M140 640 L460 640 L480 662 L120 662 Z" fill="#0f3a44" />
        {/* mug + steam */}
        <rect x="80" y="610" width="34" height="40" rx="5" fill="#0f3a44" />
        <path d="M114 620 q14 0 14 12 q0 12 -14 12" stroke="#0f3a44" strokeWidth="5" fill="none" />
        {[0, 1, 2].map((i) => (
          <path key={i} className="steam" style={{ animationDelay: `${i * 0.7}s` }} d={`M${88 + i * 9} 602 q-8 -14 0 -28 q8 -14 0 -28`} stroke="#bff7f2" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".5" />
        ))}
      </g>
    </svg>
  );
}

/* ======================= PROFESSIONAL: golden hour, skyline, turbines, highway ======================= */
export function ProfessionalScene({ id = "w", className }: SceneProps) {
  const R = rng(37);
  const blds: { x: number; w: number; h: number; wins: number[][] }[] = [];
  for (let x = -10; x < 610; ) {
    const w = 26 + R() * 40;
    const h = 60 + R() * (Math.abs(x - 300) < 160 ? 210 : 120);
    const wins: number[][] = [];
    for (let yy = 560 - h + 10; yy < 548; yy += 12) for (let xx = x + 5; xx < x + w - 6; xx += 9) if (R() < 0.22) wins.push([f(xx), f(yy)]);
    blds.push({ x: f(x), w: f(w), h: f(h), wins });
    x += w + 2 + R() * 6;
  }
  const turbines = [
    { x: 70, y: 470, s: 0.9 },
    { x: 130, y: 500, s: 0.6 },
    { x: 520, y: 480, s: 0.8 },
  ];
  const carsR = Array.from({ length: 6 }, (_, i) => ({ d: f(i * 1.1 + R()), y: f(612 + R() * 6) }));
  const carsL = Array.from({ length: 5 }, (_, i) => ({ d: f(i * 1.3 + R()), y: f(626 + R() * 6) }));
  return (
    <svg className={`scene ${className ?? ""}`} viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24103a" />
          <stop offset=".38" stopColor="#9c2c5f" />
          <stop offset=".6" stopColor="#ff6a3d" />
          <stop offset=".7" stopColor="#ffb15c" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffe7b0" />
          <stop offset=".55" stopColor="#ffc56b" />
          <stop offset="1" stopColor="#ff8a3d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c6455a" />
          <stop offset="1" stopColor="#1a0a24" />
        </linearGradient>
      </defs>
      <rect width="600" height="800" fill={`url(#${id}-sky)`} />
      <g data-depth="0.12">
        <circle cx="300" cy="470" r="230" fill={`url(#${id}-sun)`} opacity=".55" />
        <circle className="sun-pulse" style={{ transformOrigin: "300px 470px" }} cx="300" cy="470" r="110" fill="#ffe2a3" />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x="150" y={470 + i * 18} width="300" height={4 + i * 2} fill="#ff8a3d" opacity=".55" />
        ))}
      </g>
      <g data-depth="0.25">
        {turbines.map((t, i) => (
          <g key={i} stroke="#3a1530" strokeLinecap="round">
            <line x1={t.x} y1={t.y} x2={t.x} y2="562" strokeWidth={4 * t.s} />
            <g className="spin" style={{ transformOrigin: `${t.x}px ${t.y}px`, animationDuration: `${5 + i * 1.7}s` }} strokeWidth={3.2 * t.s}>
              <line x1={t.x} y1={t.y} x2={t.x} y2={t.y - 60 * t.s} />
              <line x1={t.x} y1={t.y} x2={t.x + 52 * t.s} y2={t.y + 30 * t.s} />
              <line x1={t.x} y1={t.y} x2={t.x - 52 * t.s} y2={t.y + 30 * t.s} />
            </g>
          </g>
        ))}
      </g>
      <g data-depth="0.45">
        {blds.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={560 - b.h} width={b.w} height={b.h} fill={i % 3 ? "#2a0f2e" : "#341336"} />
            <rect x={b.x} y={560 - b.h} width={b.w} height="3" fill="#ff9a5c" opacity=".55" />
            {b.wins.map(([x, y], j) => (
              <rect key={j} x={x} y={y} width="4" height="5" fill="#ffd27a" opacity=".8" />
            ))}
          </g>
        ))}
      </g>
      {/* highway with light trails */}
      <g data-depth="0.7">
        <rect y="598" width="600" height="42" fill="#13061a" />
        <rect y="598" width="600" height="3" fill="#ff9a5c" opacity=".6" />
        <rect y="640" width="600" height="4" fill="#2a0f2e" />
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={i * 46} y="644" width="6" height="18" fill="#13061a" />
        ))}
        {carsR.map((c, i) => (
          <g key={`r${i}`} className="car car-r" style={{ animationDelay: `-${c.d}s` }}>
            <rect x="0" y={c.y} width="46" height="3" rx="1.5" fill="#fff4d6" opacity=".9" />
          </g>
        ))}
        {carsL.map((c, i) => (
          <g key={`l${i}`} className="car car-l" style={{ animationDelay: `-${c.d}s` }}>
            <rect x="0" y={c.y} width="40" height="3" rx="1.5" fill="#ff3b4f" opacity=".9" />
          </g>
        ))}
      </g>
      {/* water with sun reflection */}
      <g data-depth="0.9">
        <rect y="662" width="600" height="138" fill={`url(#${id}-water)`} />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} className="ripple" style={{ animationDelay: `${i * 0.25}s` }} x={300 - (90 - i * 7)} y={672 + i * 12} width={(90 - i * 7) * 2} height="3" fill="#ffd79a" opacity={0.8 - i * 0.07} />
        ))}
      </g>
    </svg>
  );
}

export function Scene({ character, id, className }: { character: CharacterId } & SceneProps) {
  if (character === "personal") return <PersonalScene id={id} className={className} />;
  if (character === "education") return <EducationScene id={id} className={className} />;
  return <ProfessionalScene id={id} className={className} />;
}
