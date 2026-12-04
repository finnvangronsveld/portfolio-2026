/**
 * The little endless runner that hangs in the air on the 404: a laptop on legs that hops over the digits
 * of the error it is stuck in. Drawn in light on a transparent canvas, a few dozen pixels high.
 */

const W = 240;
const H = 72;
const GROUND = 60;
const INK = "#ffffff";

const HERO_BODY = ["..########..", "..#......#..", "..#.#..#.#..", "..#......#..", "..#..##..#..", "..########..", "############", ".##########."];
const HERO_OUCH = ["..########..", "..#......#..", "..#.x..x.#..", "..#......#..", "..#.####.#..", "..########..", "############", ".##########."];
const LEGS = [
  ["...#....#...", "..##....##.."],
  ["....#..#....", "...##..##..."],
  ["..#......#..", ".##......##."],
];
const LEGS_AIR = ["..##....##..", "............"];

const DIGITS: Record<string, string[]> = {
  "0": ["#####", "#...#", "#...#", "#...#", "#...#", "#...#", "#####"],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": ["#####", "....#", "....#", "#####", "#....", "#....", "#####"],
  "3": ["#####", "....#", "....#", ".####", "....#", "....#", "#####"],
  "4": ["#...#", "#...#", "#...#", "#####", "....#", "....#", "....#"],
  "5": ["#####", "#....", "#....", "#####", "....#", "....#", "#####"],
  "6": ["#####", "#....", "#....", "#####", "#...#", "#...#", "#####"],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": ["#####", "#...#", "#...#", "#####", "#...#", "#...#", "#####"],
  "9": ["#####", "#...#", "#...#", "#####", "....#", "....#", "#####"],
};

export type RunnerState = "idle" | "running" | "over";

export type Runner = {
  canvas: HTMLCanvasElement;
  /** Advances and redraws; returns true when the picture changed. */
  draw(dt: number): boolean;
  /** Jump, or start, or start again. */
  press(): void;
  state(): RunnerState;
};

export function createRunner(onState?: (s: RunnerState, score: number) => void): Runner {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext("2d")!;

  let mode: RunnerState = "idle";
  let y = 0;
  let vy = 0;
  let speed = 70;
  let travelled = 0;
  let best = 0;
  let overAt = 0;
  let clock = 0;
  let gap = 0;
  let blocks: { at: number; text: string }[] = [];
  // pebbles on the ground line, so you can see it move
  const pebbles = Array.from({ length: 14 }, (_, i) => ({ at: (i * W) / 14 + Math.random() * 10, dip: Math.random() < 0.5 ? 1 : 2, len: 1 + Math.floor(Math.random() * 3) }));

  const sprite = (rows: string[], left: number, topY: number, k = 1) => {
    for (let r = 0; r < rows.length; r++)
      for (let c = 0; c < rows[r].length; c++) {
        const ch = rows[r][c];
        if (ch === "." ) continue;
        x.fillRect(Math.round(left) + c * k, Math.round(topY) + r * k, k, k);
      }
  };
  const blockWidth = (text: string) => text.length * 10 + (text.length - 1) * 2;
  const set = (next: RunnerState) => {
    mode = next;
    onState?.(next, Math.floor(travelled / 10));
  };

  function paint() {
    x.clearRect(0, 0, W, H);
    x.fillStyle = INK;
    // ground
    x.globalAlpha = 0.75;
    x.fillRect(0, GROUND, W, 1);
    for (const p of pebbles) x.fillRect(Math.round(p.at), GROUND + 1 + p.dip, p.len, 1);
    x.globalAlpha = 1;
    // the digits in the way
    for (const b of blocks) [...b.text].forEach((ch, i) => sprite(DIGITS[ch], b.at + i * 12, GROUND - 14, 2));
    // the laptop on legs
    const top = GROUND - 10 - y;
    sprite(mode === "over" ? HERO_OUCH : HERO_BODY, 22, top);
    const stride = y > 0.5 ? LEGS_AIR : mode === "over" ? LEGS[2] : LEGS[Math.floor(clock * 9) % 2];
    sprite(stride, 22, top + 8);
    // score, top right; the best one beside it once there is one
    const score = String(Math.floor(travelled / 10)).padStart(5, "0");
    [...score].forEach((ch, i) => sprite(DIGITS[ch], W - 34 + i * 7, 4));
    if (best > 0) {
      x.globalAlpha = 0.5;
      [...String(best).padStart(5, "0")].forEach((ch, i) => sprite(DIGITS[ch], W - 78 + i * 7, 4));
      x.globalAlpha = 1;
    }
  }
  paint();

  return {
    canvas,
    draw(dt) {
      if (dt <= 0) return false;
      clock += dt;
      if (mode === "over") {
        overAt += dt;
        return false;
      }
      const move = speed * dt;
      for (const p of pebbles) {
        p.at -= move;
        if (p.at < -4) p.at += W + 8;
      }
      // gravity
      if (y > 0 || vy > 0) {
        vy -= 900 * dt;
        y = Math.max(0, y + vy * dt);
        if (y === 0) vy = 0;
      }
      if (mode === "running") {
        travelled += move;
        speed = Math.min(135, 70 + travelled * 0.012);
        for (const b of blocks) b.at -= move;
        blocks = blocks.filter((b) => b.at + blockWidth(b.text) > -4);
        gap -= move;
        if (gap <= 0) {
          const pairs = speed > 96 && Math.random() < 0.4;
          const text = pairs ? (Math.random() < 0.5 ? "40" : "04") : Math.random() < 0.6 ? "4" : "0";
          blocks.push({ at: W + 4, text });
          gap = blockWidth(text) + speed * (0.75 + Math.random() * 0.8);
        }
        // a forgiving hit box: two pixels of grace on every side
        for (const b of blocks) {
          const left = b.at + 2;
          const right = b.at + blockWidth(b.text) - 2;
          if (22 + 10 > left && 22 + 2 < right && y < 12) {
            best = Math.max(best, Math.floor(travelled / 10));
            overAt = 0;
            set("over");
            break;
          }
        }
      }
      paint();
      return true;
    },
    press() {
      if (mode === "over") {
        if (overAt < 0.4) return;
        blocks = [];
        travelled = 0;
        speed = 70;
        gap = 90;
        y = 0;
        vy = 0;
        set("running");
        return;
      }
      if (mode === "idle") {
        gap = 110;
        set("running");
      }
      if (y === 0) vy = 250;
    },
    state: () => mode,
  };
}
