import * as THREE from "three";
import { createPhone, studioReflections, PHONE, type Phone } from "./phone";
import { createOS, type OS } from "./os";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

/** Laptop width in scene units; everything else follows from the model. */
const W = 3.2;

/**
 * Facts measured from the downloaded model. "Laptop (Dell XPS)" by LagzDesign, CC BY. In the file the
 * laptop's front points along +x and its width runs along z. The lid is a node of its own, stretched
 * (2, 2, 2.914), that turns around z on the hinge line; in lid space x runs from the hinge to the top
 * edge and +y is the outside. The screen is a mesh of its own, so only its picture is swapped.
 */
const MODEL = {
  url: "/lab/product/xps.glb",
  width: 5.83,
  lid: "Plane001_1",
  screen: "Object_12",
  /** lid space: the outside face, the middle of the lid (x, z), and the lid node's stretch */
  lidBack: 0.036,
  lidMid: [1.0, 0.79] as const,
  stretch: [2, 2.914] as const,
};
const SCALE = W / MODEL.width;
/** Real sunset, shot near Kloppenheim: "Kloppenheim 06" from Poly Haven, CC0. */
const ENV_URL = "/lab/product/sunset_2k.hdr";
/** Where the sun should stand in the scene: in front of the laptop, a little to the right. */
const SUN_AZIMUTH = 0.66;

/** The F mark, taken 1:1 from the brand kit SVG (viewBox 0 0 10000 10000). */
const MARK_RECTS: [number, number, number, number][] = [
  [999.41, 999.68, 1498.58, 7995.66],
  [999.41, 999.68, 8000.54, 1493.69],
  [3493.78, 3496.5, 5506.17, 1501.02],
  [3493.78, 5993.31, 1506.72, 3002.03],
];
const MARK_DOT = { cx: 7506.25, cy: 7494.33, r: 1501.02 };
const MARK_MIN = 999.41;
const MARK_SIZE = 8000.54;
/** Size of the mark on the lid, in model units (the lid is 5.83 wide). */
const MARK_ON_LID = 0.56;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Like smooth, but it also starts and stops without any jolt: used for the camera. */
const glide = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Draws the mark with its top-left corner at (ox, oy). */
function drawMark(x: CanvasRenderingContext2D, ox: number, oy: number, size: number) {
  const k = size / MARK_SIZE;
  for (const [rx, ry, rw, rh] of MARK_RECTS) x.fillRect(ox + (rx - MARK_MIN) * k, oy + (ry - MARK_MIN) * k, rw * k, rh * k);
  x.beginPath();
  x.arc(ox + (MARK_DOT.cx - MARK_MIN) * k, oy + (MARK_DOT.cy - MARK_MIN) * k, MARK_DOT.r * k, 0, Math.PI * 2);
  x.fill();
}

function roundRect(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath();
  x.roundRect(px, py, w, h, r);
  x.fill();
}

/** The shortcuts in the laptop's taskbar, with the links Finn supplied. */
const SOCIALS: { id: "github" | "linkedin" | "instagram" | "mail"; url: string }[] = [
  { id: "github", url: "https://github.com/finnvangronsveld" },
  { id: "linkedin", url: "https://www.linkedin.com/in/finnvangronsveld/" },
  { id: "instagram", url: "https://www.instagram.com/finnvangronsveld/" },
  { id: "mail", url: "mailto:finnvangronsveld@gmail.com" },
];
/** Where each clickable shortcut sits on the screen, as fractions of its width and height. */
const SOCIAL_HITS: { index: number; url: string; x0: number; y0: number; x1: number; y1: number }[] = [];
/** Where the start button sits on the taskbar, as fractions of the screen. */
const START_HIT = { x0: 0, y0: 0, x1: 0, y1: 0 };
/** The screen in its own units; everything on it is drawn and clicked in these. */
const SCREEN = { w: 1280, h: 843 };
/** How far each shortcut is into its hover state, 0..1. */
type Hover = number[];

const GITHUB_PATH =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";
const LINKEDIN_PATH =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z";

/** One shortcut glyph, drawn in a 24-unit box whose top-left corner is at (px, py). */
function drawGlyph(x: CanvasRenderingContext2D, id: string, px: number, py: number, size: number) {
  x.save();
  x.translate(px, py);
  x.scale(size / 24, size / 24);
  x.lineWidth = 2;
  x.lineCap = x.lineJoin = "round";
  if (id === "github") x.fill(new Path2D(GITHUB_PATH));
  else if (id === "linkedin") x.fill(new Path2D(LINKEDIN_PATH));
  else if (id === "instagram") {
    x.beginPath();
    x.roundRect(3, 3, 18, 18, 5);
    x.stroke();
    x.beginPath();
    x.arc(12, 12, 4.2, 0, Math.PI * 2);
    x.stroke();
    x.beginPath();
    x.arc(17.2, 6.8, 1.1, 0, Math.PI * 2);
    x.fill();
  } else {
    x.beginPath();
    x.roundRect(2.5, 5, 19, 14, 2.5);
    x.stroke();
    x.beginPath();
    x.moveTo(3.5, 7);
    x.lineTo(12, 13);
    x.lineTo(20.5, 7);
    x.stroke();
  }
  x.restore();
}

function copyOf(c: HTMLCanvasElement) {
  const out = document.createElement("canvas");
  out.width = c.width;
  out.height = c.height;
  out.getContext("2d")!.drawImage(c, 0, 0);
  return out;
}

/** Paints the taskbar afresh on a screen picture, with the shortcuts at the given hover amounts. */
function repaintTaskbar(tex: THREE.Texture, hover: Hover) {
  const c = tex.image as HTMLCanvasElement;
  const bare = tex.userData.bare as HTMLCanvasElement | undefined;
  if (!bare) return;
  const x = c.getContext("2d")!;
  x.setTransform(1, 0, 0, 1, 0, 0);
  const top = Math.floor(c.height * 0.86);
  x.drawImage(bare, 0, top, c.width, c.height - top, 0, top, c.width, c.height - top);
  drawTaskbar(x, c.width, c.height, hover);
  tex.needsUpdate = true;
}

/**
 * The laptop's own little operating system: a frosted bar across the bottom with a start button, the
 * shortcuts in the middle and a tray on the right. Records where the clickable shortcuts ended up.
 */
function drawTaskbar(x: CanvasRenderingContext2D, w: number, h: number, hover: Hover = []) {
  const k = w / 1280;
  const bh = 64 * k;
  const by = h - bh;
  x.fillStyle = "#151821";
  x.fillRect(0, by, w, bh);
  x.fillStyle = "rgba(255,255,255,0.14)";
  x.fillRect(0, by, w, 1.5 * k);
  const tile = 44 * k;
  const gap = 12 * k;
  const count = SOCIALS.length + 1;
  let tx = (w - (count * tile + (count - 1) * gap)) / 2;
  const ty = by + (bh - tile) / 2;
  // start button carries the mark
  x.fillStyle = "rgba(255,255,255,0.1)";
  roundRect(x, tx, ty, tile, tile, 11 * k);
  x.fillStyle = "#f3ece0";
  drawMark(x, tx + 11 * k, ty + 11 * k, 22 * k);
  tx += tile + gap;
  START_HIT.x0 = (tx - tile - gap) / w;
  START_HIT.x1 = (tx - gap) / w;
  START_HIT.y0 = ty / h;
  START_HIT.y1 = (ty + tile) / h;
  SOCIAL_HITS.length = 0;
  SOCIALS.forEach((social, index) => {
    const live = social.url !== "";
    // hovered: the tile lifts, grows a little and lights up
    const hv = hover[index] ?? 0;
    const grow = 1 + hv * 0.16;
    x.save();
    x.translate(tx + tile / 2, ty + tile / 2 - hv * 7 * k);
    x.scale(grow, grow);
    x.translate(-tile / 2, -tile / 2);
    x.globalAlpha = live ? 1 : 0.32;
    x.fillStyle = `rgba(255,255,255,${0.1 + hv * 0.2})`;
    roundRect(x, 0, 0, tile, tile, 11 * k);
    x.fillStyle = x.strokeStyle = "#f3ece0";
    drawGlyph(x, social.id, 10 * k, 10 * k, 24 * k);
    x.restore();
    if (live) {
      x.fillStyle = "#f3ece0";
      const dash = (12 + hv * 10) * k;
      roundRect(x, tx + tile / 2 - dash / 2, ty + tile + 3 * k, dash, 3 * k, 2 * k);
      SOCIAL_HITS.push({ index, url: social.url, x0: tx / w, y0: ty / h, x1: (tx + tile) / w, y1: (ty + tile) / h });
    }
    tx += tile + gap;
  });
  // tray: signal bars, a battery and a clock made of plain bars, so no time or date is claimed
  x.fillStyle = "rgba(243,236,224,0.8)";
  const rx = w - 150 * k;
  for (let i = 0; i < 4; i++) roundRect(x, rx + i * 6 * k, by + bh / 2 + 6 * k - i * 4 * k, 4 * k, 4 * k + i * 4 * k, 1.5 * k);
  x.strokeStyle = "rgba(243,236,224,0.8)";
  x.lineWidth = 1.6 * k;
  x.beginPath();
  x.roundRect(rx + 38 * k, by + bh / 2 - 7 * k, 26 * k, 14 * k, 3 * k);
  x.stroke();
  roundRect(x, rx + 41 * k, by + bh / 2 - 4 * k, 15 * k, 8 * k, 1.5 * k);
  roundRect(x, rx + 82 * k, by + bh / 2 - 8 * k, 40 * k, 5 * k, 2 * k);
  x.fillStyle = "rgba(243,236,224,0.45)";
  roundRect(x, rx + 90 * k, by + bh / 2 + 3 * k, 32 * k, 5 * k, 2 * k);
}

/** The desktop: a calm wallpaper lit from one corner, the mark in the middle, the taskbar below. */
function screenTexture(os: OS) {
  const c = document.createElement("canvas");
  // the laptop's panel is a little taller than 16:10 (1.518 : 1); drawing to that shape keeps everything undistorted
  c.width = 2560;
  c.height = 1686;
  const x = c.getContext("2d")!;
  x.scale(2, 2);
  const view = { width: 1280, height: 843 };
  const bg = x.createLinearGradient(0, 0, view.width, view.height);
  bg.addColorStop(0, "#232b3f");
  bg.addColorStop(0.55, "#141824");
  bg.addColorStop(1, "#0b0c12");
  x.fillStyle = bg;
  x.fillRect(0, 0, view.width, view.height);
  for (const [cx, cy, r, color] of [[250, 140, 620, "rgba(106,137,167,0.5)"], [1080, 700, 560, "rgba(112,174,110,0.22)"], [900, 120, 420, "rgba(201,162,122,0.2)"]] as const) {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, view.width, view.height);
  }
  // long soft ribbons, like folded paper catching the light
  x.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const g = x.createLinearGradient(0, 0, view.width, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, `rgba(190,205,230,${0.035 + i * 0.012})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.strokeStyle = g;
    x.lineWidth = 90 - i * 12;
    x.beginPath();
    x.moveTo(-80, 620 - i * 70);
    x.bezierCurveTo(360, 380 - i * 60, 780, 760 - i * 90, 1360, 300 - i * 40);
    x.stroke();
  }
  x.globalCompositeOperation = "source-over";
  x.fillStyle = "#f3ece0";
  drawMark(x, (view.width - 150) / 2, (view.height - 150) / 2 - 30, 150);
  x.setTransform(1, 0, 0, 1, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.userData.wall = copyOf(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  paintDesktop(t, os);
  return t;
}

/** Finn's own photos, shown in the Photos app on the laptop. Files live in /lab/product/photos. */
export const PHOTOS = [
  "saf-555", "saf-559", "saf-446", "saf-321", "saf-548", "saf-402", "saf-411", "saf-447", "saf-301", "saf-433", "saf-346", "saf-360", "saf-525", "saf-509", "saf-431", "saf-323", "saf-448", "saf-568", "saf-557", "saf-267", "saf-506", "saf-542", "saf-415", "saf-403", "saf-501", "saf-407", "saf-584", "saf-581", "saf-242", "saf-439", "saf-455", "saf-246", "saf-549", "saf-571", "saf-219", "saf-409", "saf-522", "saf-296", "saf-488", "saf-461", "saf-281", "saf-598", "saf-319", "saf-413", "saf-513", "saf-575", "saf-437", "saf-586", "saf-434", "saf-552", "saf-560", "saf-591", "saf-389", "saf-236", "saf-230",
];
/** Redraws the desktop: wallpaper, then whatever the little OS has open, then the taskbar. */
function paintDesktop(tex: THREE.Texture, os: OS) {
  const c = tex.image as HTMLCanvasElement;
  const x = c.getContext("2d")!;
  x.setTransform(c.width / SCREEN.w, 0, 0, c.height / SCREEN.h, 0, 0);
  os.draw(x, SCREEN.w, SCREEN.h, (c) => c.drawImage(tex.userData.wall as HTMLCanvasElement, 0, 0, SCREEN.w, SCREEN.h));
  x.setTransform(1, 0, 0, 1, 0, 0);
  // keep the strip under the taskbar, so the bar can be redrawn on its own when a shortcut is hovered
  const bare = ((tex.userData.bare as HTMLCanvasElement | undefined) ??= Object.assign(document.createElement("canvas"), { width: c.width, height: c.height }));
  const top = Math.floor(c.height * 0.86);
  bare.getContext("2d")!.drawImage(c, 0, top, c.width, c.height - top, 0, top, c.width, c.height - top);
  if (!os.dark) drawTaskbar(x, c.width, c.height);
  tex.needsUpdate = true;
}

/** Brushed aluminium: fine streaks along one direction. Read as both gloss variation and relief. */
function brushedTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#9a9a9a";
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const v = Math.random() > 0.5 ? 255 : 0;
    x.fillStyle = `rgba(${v},${v},${v},${0.02 + Math.random() * 0.06})`;
    x.fillRect(Math.random() * 512 - 200, Math.random() * 512, 120 + Math.random() * 500, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 6);
  t.anisotropy = 8;
  return t;
}

/** Woven carbon fibre for the palm rest: a small twill of light and dark diagonals. */
function weaveTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  for (let ty = 0; ty < 4; ty++)
    for (let tx = 0; tx < 4; tx++) {
      const over = (tx + ty) % 2 === 0;
      const g = over ? x.createLinearGradient(tx * 16, 0, tx * 16 + 16, 0) : x.createLinearGradient(0, ty * 16, 0, ty * 16 + 16);
      g.addColorStop(0, "#5a5a5a");
      g.addColorStop(0.5, "#b4b4b4");
      g.addColorStop(1, "#5a5a5a");
      x.fillStyle = g;
      x.fillRect(tx * 16, ty * 16, 16, 16);
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 26);
  t.anisotropy = 8;
  return t;
}

/** The projects, in order. Each has a screenshot of the live site in /lab/product/projects. */
export const PROJECTS = [
  { shot: "driverdash", host: "driverdash.be" },
  { shot: "flipforward", host: "flipforward.be" },
  { shot: "skolio", host: "skolio.be" },
  { shot: "flavorchef", host: "flavorchef.finnvangronsveld.be" },
  { shot: "groundfield", host: "groundfield.flipforward.be" },
];
export const PROJECT_COUNT = PROJECTS.length;

/**
 * A project on the laptop: a browser window with the site's address and a screenshot of the live site.
 * Returns the sharp picture for the screen and a blurred one for the cards hanging beside it; both fill
 * in once the screenshot has loaded.
 */
function projectTextures(n: number) {
  const c = document.createElement("canvas");
  c.width = 1600;
  c.height = 1054;
  const soft = document.createElement("canvas");
  soft.width = 640;
  soft.height = 422;
  const sharpT = new THREE.CanvasTexture(c);
  const softT = new THREE.CanvasTexture(soft);
  for (const t of [sharpT, softT]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  }
  const paint = (img?: HTMLImageElement) => {
    const x = c.getContext("2d")!;
    const k = c.width / 1280;
    const bar = 48 * k;
    x.fillStyle = "#14161b";
    x.fillRect(0, 0, c.width, c.height);
    if (img) {
      const s = c.width / img.width;
      x.drawImage(img, 0, bar, c.width, img.height * s);
    }
    x.fillStyle = "#23262e";
    x.fillRect(0, 0, c.width, bar);
    x.fillStyle = "rgba(255,255,255,0.3)";
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.arc((30 + i * 22) * k, bar / 2, 6 * k, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = "rgba(255,255,255,0.09)";
    roundRect(x, c.width / 2 - 260 * k, 10 * k, 520 * k, 28 * k, 14 * k);
    x.fillStyle = "rgba(243,236,224,0.8)";
    x.textAlign = "center";
    x.font = `400 ${15 * k}px Georgia, serif`;
    x.fillText(PROJECTS[n].host, c.width / 2, bar / 2 + 5 * k);
    sharpT.userData.bare = copyOf(c);
    drawTaskbar(x, c.width, c.height);
    // the neighbours: just the site, with rounded corners and edges that melt away, slightly out of focus
    // like something further back in a photo rather than a smeared rectangle
    const card = document.createElement("canvas");
    card.width = soft.width;
    card.height = soft.height;
    const cx = card.getContext("2d")!;
    cx.beginPath();
    cx.roundRect(0, 0, card.width, card.height, 26);
    cx.clip();
    cx.fillStyle = "#14161b";
    cx.fillRect(0, 0, card.width, card.height);
    if (img) {
      const f = Math.max(card.width / img.width, card.height / img.height);
      cx.drawImage(img, 0, 0, img.width * f, img.height * f);
    }
    const o = soft.getContext("2d")!;
    o.clearRect(0, 0, soft.width, soft.height);
    o.filter = "blur(3.5px)";
    o.drawImage(card, 22, 15, soft.width - 44, soft.height - 30);
    o.filter = "none";
    sharpT.needsUpdate = softT.needsUpdate = true;
  };
  paint();
  const img = new Image();
  img.onload = () => paint(img);
  img.src = `/lab/product/projects/${PROJECTS[n].shot}.jpg`;
  return { sharp: sharpT, soft: softT };
}

function moteTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * The air behind everything. Landing: a clear evening sky, bright where the low sun is, with crisp
 * shafts of light fanning out from the upper left. Later it settles into the even tone of a pale room.
 * Written in display colours; `pre` undoes the film curve the renderer applies afterwards.
 */
const SKY = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uAspect, uCalm, uGain, uFloodOn, uNight, uLite, uSide;
uniform vec2 uFloodAt;
uniform vec3 uFlood;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(hash(vec2(i, 3.)), hash(vec2(i+1., 3.)), f); }
vec3 pre(vec3 c){ c = pow(c, vec3(2.2)); return c / max(vec3(0.02), 1.02 - c) * 0.62 * uGain; }
void main(){
  vec2 p = (vUv - .5) * vec2(uAspect, 1.);
  // light pours in from the upper left: warm cream there, cooling to a soft taupe on the far side
  float lit = smoothstep(1.5, -.2, length(p - vec2(-.75 * uAspect, .55)));
  vec3 sky = mix(vec3(.44, .39, .34), vec3(.93, .84, .69), lit);
  sky = mix(sky, vec3(.33, .27, .22), smoothstep(.05, -.7, p.y) * .6);
  // shafts: thin and thick bands fanning out from a point above the frame
  vec2 d = p - vec2(-.42 * uAspect, 1.05);
  float ang = atan(d.x, -d.y);
  float bands = smoothstep(.42, .78, noise(ang * 13. + uTime * .015)) * .65 + smoothstep(.5, .85, noise(ang * 37. + 9. - uTime * .02)) * .35;
  float reach = smoothstep(2.3, .25, length(d)) * smoothstep(-.75, .1, ang) * smoothstep(1.25, .25, ang);
  sky += vec3(1., .93, .78) * bands * reach * .12;
  vec3 room = vec3(.925, .915, .895) - dot(p, p) * .035;
  // a coloured floodlight on the wall behind the laptop, a different tint in every chapter
  // It behaves like a lamp standing low behind the laptop and aimed up the wall: a hot, nearly white
  // core close to the lamp, a wash that widens and fades as it climbs, colour that is strongest in the
  // falloff, and a room that sits a little darker where the light does not reach.
  vec2 d2 = p - (uFloodAt + vec2(0., -.3));
  float up = max(d2.y, 0.);
  float w = .3 + up * .6;
  float cone = exp(-pow(d2.x / w, 2.)) * smoothstep(-.2, .14, d2.y) / (1. + pow(up * 1.45, 2.));
  vec2 f = (p - uFloodAt) / vec2(1.3, 1.);
  float halo = exp(-dot(f, f) * .9);
  float breathe = 1. + sin(uTime * .35) * .025;
  float amt = clamp((cone * 1.02 + halo * .13) * breathe, 0., .94) * uFloodOn;
  vec3 tint = mix(uFlood, vec3(1., .99, .97), smoothstep(.4, 1., cone) * .6);
  room *= 1. - .17 * uFloodOn * (1. - halo * .7);
  room = mix(room, tint, amt);
  // the landing's shafts of light carry on in the room, faint and in the lamp's colour
  // shafts fan out from the lamp itself, slowly shifting, and the lit part of the wall has a fine grain
  float la = atan(d2.x, d2.y);
  float shafts = smoothstep(.38, .8, noise(la * 8. + uTime * .03)) * .6 + smoothstep(.5, .86, noise(la * 21. + 5. - uTime * .045)) * .4;
  float span = smoothstep(1.7, .12, length(d2)) * smoothstep(-.25, .55, d2.y / (length(d2) + .001));
  float lightAmt = shafts * span * .5 * uFloodOn;
  room = mix(room, mix(uFlood, vec3(1.), .3), lightAmt);
  // a little life in the still rooms: soft motes of light drifting up, in the lamp's colour, each breathing at its own pace
  float motes = 0.;
  if (uLite < .5) for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 q = p * (4.5 + fi * 3.2) + vec2(uTime * .012 * (1. + fi) + fi * 5.3, -uTime * (.035 + .02 * fi));
    vec2 id = floor(q);
    vec2 at = fract(q) - .5 - (vec2(hash(id + 3.1 + fi), hash(id + 7.7 + fi)) - .5) * .6;
    float h = hash(id + fi * 17.);
    float size = .07 + .13 * h;
    motes += smoothstep(size, size * .15, length(at)) * step(.62, h) * (.5 + .5 * sin(uTime * (.5 + h) + h * 40.)) * (1. - fi * .22);
  }
  room = mix(room, mix(uFlood, vec3(1.), .2), clamp(motes, 0., 1.) * .55);
  float gr = hash(floor(gl_FragCoord.xy / 1.5) + floor(uTime * 14.) * 7.) - .5;
  room += gr * .034 * clamp(amt + lightAmt, 0., 1.);
  // night (the 404): a black room with one lamp overhead; its beam hangs in the dusty air above the laptop
  vec2 top = vec2(uFloodAt.x - .1, .62);
  vec2 axis = normalize(uFloodAt - top);
  vec2 rel = p - top;
  float along = dot(rel, axis);
  float side = dot(rel, vec2(-axis.y, axis.x));
  float wide = .05 + along * .36;
  float haze = .7 + .3 * noise(side * 7. + along * 3. + uTime * .06);
  float beam = exp(-pow(side / wide, 2.) * 1.5) * smoothstep(-.05, .3, along) / (1. + along * 1.1) * haze;
  vec3 night = vec3(1., .92, .8) * beam * .17;
  // the personal side story: the landing's air again, shafts and all, but in the green of a wood at dusk
  vec3 wood = mix(vec3(.17, .28, .19), vec3(.52, .70, .47), lit);
  wood = mix(wood, vec3(.10, .17, .115), smoothstep(.05, -.7, p.y) * .5);
  wood += vec3(.78, .95, .68) * bands * reach * .14;
  gl_FragColor = vec4(pre(mix(mix(mix(sky, room, uCalm), wood, uSide), night, uNight)), 1.);
}`;

/**
 * The grade: one "developed photo" treatment over the finished picture, laptop and air alike, so they read
 * as one exposure. Gentle contrast curve, warm highlights over cool shadows, slightly lifted blacks, a touch
 * less colour, darker corners, a hair of colour fringing towards the edges, and film grain.
 */
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uMood: { value: 1 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: /* glsl */ `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uTime, uAspect, uMood;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec2 p = (vUv - .5) * vec2(uAspect, 1.);
      float edge = dot(p, p);
      vec2 fringe = (vUv - .5) * edge * .002;
      vec3 c = vec3(texture2D(tDiffuse, vUv + fringe).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - fringe).b);
      c = mix(c, c * c * (3. - 2. * c), .28);
      float l = dot(c, vec3(.2126, .7152, .0722));
      c += mix(vec3(-.014, .002, .022), vec3(.03, .012, -.022), smoothstep(0., 1., l)) * mix(.55, 1., uMood);
      c = c * .965 + vec3(.03, .027, .025);
      c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, .9);
      c *= 1. - edge * mix(.16, .5, uMood);
      c += (hash(vUv * vec2(1733., 977.) + fract(uTime) * 61.) - .5) * mix(.03, .05, uMood);
      gl_FragColor = vec4(c, 1.);
    }`,
};

/** Finds the sun and the colour of the haze on the horizon in an equirectangular photo. */
function readSky(tex: THREE.DataTexture) {
  const { data, width, height } = tex.image as { data: Float32Array; width: number; height: number };
  const n = data.length / (width * height);
  let best = 0;
  let bu = 0.5;
  let bv = 0.6;
  for (let y = 0; y < height; y += 4)
    for (let x = 0; x < width; x += 4) {
      const i = (y * width + x) * n;
      const lum = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722;
      if (lum > best) {
        best = lum;
        bu = x / width;
        bv = y / height;
      }
    }
  // haze: average of the row at the horizon, leaving out the sun itself
  const haze = new THREE.Vector3();
  let count = 0;
  const row = Math.floor(height / 2);
  for (let x = 0; x < width; x += 2) {
    const i = (row * width + x) * n;
    if (data[i] + data[i + 1] + data[i + 2] > 6) continue;
    haze.x += data[i];
    haze.y += data[i + 1];
    haze.z += data[i + 2];
    count++;
  }
  haze.divideScalar(Math.max(1, count));
  // same mapping three.js uses for an equirectangular background
  const phi = (bu - 0.5) * Math.PI * 2;
  const elevation = Math.max(0.06, Math.abs(bv - 0.5) * Math.PI);
  const azimuth = Math.atan2(Math.cos(phi), Math.sin(phi));
  return { azimuth, elevation, haze };
}

/** One camera position per chapter: orbit angle around the laptop, height angle, distance, and what it looks at. */
type Shot = { az: number; el: number; r: number; x: number; y: number };

export type ProductScene = {
  /** 0 = landing (seen from behind), 1 = square in front of the open laptop, 2 = laptop to the side (about), 3 = close on the keys (features), 4 = square on again for the projects. */
  setProgress(p: number): void;
  /** Straight from one chapter to another: t runs 0..1. `spin` adds a full turn and a sweep of every light. */
  setBlend(from: number, to: number, t: number, spin?: boolean): void;
  /** 0 → 1 once on load: from a close-up of the mark on the lid, the camera pulls back and sinks to the landing shot. */
  setIntro(v: number): void;
  /** Which project is on the laptop screen in the projects chapter (0-based). */
  setProject(i: number): void;
  /** Pointer position, -1..1 on both axes. */
  setPlay(on: boolean): void;
  /** "low" = fewer pixels, no smoothing passes, no glow; "high" = everything; "auto" = full, stepping down when slow. */
  setQuality(q: Quality): void;
  /** The personal side story: 0 = the main story, 1 = fully there; `page` is which of its pages (may be in between two). */
  setSide(amount: number, page: number): void;
  key(k: string): boolean;
  setPointer(x: number, y: number): void;
  /** Resolves once the laptop and its surroundings are in the scene. */
  ready: Promise<void>;
  dispose(): void;
};

export type Quality = "auto" | "high" | "low";

export type NightShow = {
  /** A small canvas that hangs in the air above the closed laptop, drawn in light on nothing. */
  canvas: HTMLCanvasElement;
  /** Called every frame with the seconds since the last one; returns true when the canvas changed. */
  draw(dt: number): boolean;
};

export function createProductScene(
  canvas: HTMLCanvasElement,
  opts: { reducedMotion: boolean; onPlay?: (on: boolean) => void; onProgress?: (done: number) => void; /** "auto" starts at full quality and steps down by itself when frames come too slowly. */ quality?: Quality; onQuality?: (low: boolean) => void; /** What the pointer is over in the personal side story ("Pixel 11 Pro"), or null. */ onProp?: (label: string | null) => void; /** The 404: everything dark, one lamp on the closed laptop. */ night?: NightShow },
): ProductScene {
  const night = opts.night;
  // how much of the two big downloads (laptop model, light) has arrived, for the loading line
  const got = { model: 0, sky: 0 };
  const report = () => opts.onProgress?.(Math.min(0.94, got.model * 0.25 + got.sky * 0.69));
  const share = (key: "model" | "sky", fallback: number) => (e: ProgressEvent) => {
    got[key] = Math.min(1, e.loaded / (e.lengthComputable && e.total ? e.total : fallback));
    report();
  };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  // a little more than the screen needs, so thin edges and highlights on the laptop stay as crisp as the type
  const fullRatio = coarse ? Math.min(window.devicePixelRatio, 2) : Math.min(Math.max(window.devicePixelRatio, 1) * 1.4, 2.6);
  renderer.setPixelRatio(fullRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // lens glow: only what is brighter than white blooms (the sun, the lit mark, the screen)
  // 4 samples on top of rendering larger than the screen is already as smooth as 8 was, at half the cost per pass
  const fullSamples = Math.min(renderer.capabilities.maxSamples, 4);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: fullSamples }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.24, 0.8, 1.2);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.6, 90);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GRADE);
  composer.addPass(grade);

  // the sun: placed where the sun stands in the photo, so the shadow falls the way the light says it should
  const sun = new THREE.DirectionalLight(0xffc68a, 4.2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -4;
  sun.shadow.camera.right = sun.shadow.camera.top = 4;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 6;
  scene.add(sun, sun.target);
  // cool sky light from behind, so the side turned away from the sun never goes black
  const fill = new THREE.DirectionalLight(0xfff4e6, 1.5);
  fill.position.set(-3, 4, -8);
  scene.add(fill);

  const skyMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uCalm: { value: 0 }, uGain: { value: 1 }, uFloodOn: { value: 0 }, uNight: { value: night ? 1 : 0 }, uLite: { value: 0 }, uSide: { value: 0 }, uFloodAt: { value: new THREE.Vector2() }, uFlood: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: SKY,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -10;
  scene.add(backdrop);

  // the same floodlight as a real lamp behind the laptop, so its colour also catches the edges of the metal
  // (a spot with a shadow, so the lid blocks it: it rims the edges and never lights the keys through the screen)
  const flood = new THREE.SpotLight(0xffffff, 0, 16, 0.62, 1, 1.5);
  flood.position.set(0, 0.5, -3.6);
  flood.target.position.set(0, 1.1, 0);
  flood.castShadow = true;
  flood.shadow.mapSize.set(1024, 1024);
  flood.shadow.bias = -0.0006;
  flood.shadow.normalBias = 0.03;
  flood.shadow.radius = 4;
  scene.add(flood, flood.target);
  const FLOODS = [new THREE.Vector3(0.55, 0.72, 0.96), new THREE.Vector3(0.6, 0.9, 0.62), new THREE.Vector3(0.78, 0.65, 0.98), new THREE.Vector3(0.99, 0.76, 0.56), new THREE.Vector3(0.6, 0.82, 0.9)];
  const floodNow = new THREE.Vector3();
  const floodAt = new THREE.Vector3();

  // "Meet Finn" lives in the scene itself, standing behind the laptop, so the lid really passes in front of it
  const titleCanvas = document.createElement("canvas");
  titleCanvas.width = 2048;
  titleCanvas.height = 512;
  const titleTex = new THREE.CanvasTexture(titleCanvas);
  titleTex.colorSpace = THREE.SRGBColorSpace;
  titleTex.anisotropy = 8;
  const titleMat = new THREE.MeshBasicMaterial({ map: titleTex, transparent: true, opacity: 0, depthWrite: false });
  const backTitle = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), titleMat);
  backTitle.position.set(0, 2.42, -2.4);
  scene.add(backTitle);
  const drawTitle = () => {
    const x = titleCanvas.getContext("2d")!;
    x.clearRect(0, 0, 2048, 512);
    x.fillStyle = "#6d6a65";
    x.textBaseline = "alphabetic";
    const upright = '400 330px "Zodiak", Georgia, serif';
    const slanted = 'italic 400 330px "Zodiak", Georgia, serif';
    x.font = upright;
    const w1 = x.measureText("Meet ").width;
    x.font = slanted;
    const w2 = x.measureText("Finn").width;
    const left = (2048 - w1 - w2) / 2;
    x.font = upright;
    x.fillText("Meet ", left, 370);
    x.font = slanted;
    x.fillText("Finn", left + w1, 370);
    titleTex.needsUpdate = true;
  };
  drawTitle();
  document.fonts.load('400 40px "Zodiak"').then(() => document.fonts.load('italic 400 40px "Zodiak"')).then(drawTitle, () => {});

  const markMat = new THREE.MeshStandardMaterial({ color: 0x2c2d31, metalness: 0.6, roughness: 0.32 });
  const os = createOS({ photos: PHOTOS, projects: PROJECTS.map((pr) => ({ name: pr.shot, url: `https://${pr.host}` })), onChange: () => repaintDesk() });
  const screenMap = screenTexture(os);
  const repaintDesk = () => {
    // While a window is dragged the picture changes every frame: skip the mipmaps then (they cost most of
    // the upload) and build them again on the first repaint after the drag.
    const fast = os.dragging;
    if (screenMap.generateMipmaps === fast) {
      screenMap.generateMipmaps = !fast;
      screenMap.minFilter = fast ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
    }
    paintDesktop(screenMap, os);
    painted = null;
  };
  // the projects: the current one fills the laptop screen, its neighbours hang out of focus on either side
  const projects = Array.from({ length: PROJECT_COUNT }, (_, i) => projectTextures(i));
  const gallery = new THREE.Group();
  gallery.position.set(0, 1.12, -1.15);
  scene.add(gallery);
  const cards = projects.map((pr) => {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 2.01), new THREE.MeshBasicMaterial({ map: pr.soft, transparent: true, opacity: 0, depthWrite: false }));
    gallery.add(card);
    return card;
  });

  const laptop = new THREE.Group();
  scene.add(laptop);
  // the mark, built in the model's own units; it is hung on the lid once the model is in
  const mark = new THREE.Group();
  const k = MARK_ON_LID / MARK_SIZE;
  for (const [rx, ry, rw, rh] of MARK_RECTS) {
    const part = new THREE.Mesh(new THREE.PlaneGeometry(rw * k, rh * k), markMat);
    part.position.set((rx - MARK_MIN + rw / 2) * k - MARK_ON_LID / 2, MARK_ON_LID / 2 - (ry - MARK_MIN + rh / 2) * k, 0);
    mark.add(part);
  }
  const dot = new THREE.Mesh(new THREE.CircleGeometry(MARK_DOT.r * k, 64), markMat);
  dot.position.set((MARK_DOT.cx - MARK_MIN) * k - MARK_ON_LID / 2, MARK_ON_LID / 2 - (MARK_DOT.cy - MARK_MIN) * k, 0);
  mark.add(dot);

  // The 404's own things: a lamp straight overhead, a desk for its pool of light to fall on, a small
  // light inside the mark, and the picture that hangs in the air above the lid.
  const LAMP = new THREE.Vector3(0.5, 6.4, 0.9);
  let lamp: THREE.SpotLight | null = null;
  let glow: THREE.PointLight | null = null;
  let desk: THREE.Mesh | null = null;
  let show: THREE.Mesh | null = null;
  let showTex: THREE.CanvasTexture | null = null;
  if (night) {
    lamp = new THREE.SpotLight(0xffe6c8, 20, 16, 0.36, 1, 1.6);
    lamp.position.copy(LAMP);
    lamp.target.position.set(0, 0, 0);
    lamp.castShadow = true;
    lamp.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
    lamp.shadow.bias = -0.0005;
    lamp.shadow.normalBias = 0.02;
    lamp.shadow.radius = 7;
    scene.add(lamp, lamp.target);
    glow = new THREE.PointLight(0x9cc2ff, 0.5, 2.6, 1.6);
    scene.add(glow);
    desk = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x8d837a, roughness: 0.9, metalness: 0, envMapIntensity: 0 }));
    desk.rotation.x = -Math.PI / 2;
    desk.receiveShadow = true;
    scene.add(desk);
    showTex = new THREE.CanvasTexture(night.canvas);
    showTex.colorSpace = THREE.SRGBColorSpace;
    showTex.magFilter = THREE.NearestFilter;
    showTex.minFilter = THREE.LinearFilter;
    showTex.generateMipmaps = false;
    show = new THREE.Mesh(
      new THREE.PlaneGeometry(1, night.canvas.height / night.canvas.width),
      new THREE.MeshBasicMaterial({ map: showTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xbcd4ff }),
    );
    show.renderOrder = 5;
    scene.add(show);
    // the beam itself, hanging in the dusty air: a cone of faint light, brightest seen through its middle
    const tall = LAMP.length();
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(Math.tan(0.36) * tall, tall, 64, 1, true),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: "varying vec3 vN; varying vec3 vV; varying float vH; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vH = uv.y; gl_Position = projectionMatrix * mv; }",
        fragmentShader: "varying vec3 vN; varying vec3 vV; varying float vH; void main(){ float through = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float fall = smoothstep(0., .5, vH) * smoothstep(1., .72, vH); gl_FragColor = vec4(vec3(1., .9, .76) * through * fall * .16, 1.); }",
      }),
    );
    beam.position.copy(LAMP).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), LAMP.clone().normalize());
    beam.renderOrder = 4;
    scene.add(beam);
    sun.castShadow = false;
    scene.environmentIntensity = 0.05;
  }

  // dust in the low sun
  const DUST = (coarse ? 60 : 140) * (night ? 3 : 1);
  const dustPos = new Float32Array(DUST * 3);
  const dustSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = Math.random() * 5 - 1.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    dustSeed[i] = Math.random();
    if (night) {
      // at night the dust only shows where the lamp's beam passes: a cone that widens towards the desk
      const y = Math.random() * 4.6;
      const reachOut = (0.35 + (LAMP.y - y) * 0.36) * Math.sqrt(Math.random());
      const turn = Math.random() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(turn) * reachOut;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3 + 2] = Math.sin(turn) * reachOut;
    }
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ map: moteTexture(), size: night ? 0.045 : 0.05, transparent: true, depthWrite: false, opacity: 0.6, color: 0xffe2b8 });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  let setLid: (degrees: number) => void = () => {};
  let screenMat: THREE.MeshStandardMaterial | null = null;
  let screenMesh: THREE.Mesh | null = null;
  const model = new GLTFLoader().loadAsync(MODEL.url, share("model", 1_060_000)).then((gltf) => {
    const root = gltf.scene;
    const lidNode = root.getObjectByName(MODEL.lid);
    const panel = root.getObjectByName(MODEL.screen) as THREE.Mesh | undefined;
    if (!lidNode || !panel?.isMesh) throw new Error("laptop model: expected parts not found");
    // closed = the lid lies forward over the keys
    setLid = (degrees) => {
      lidNode.rotation.set(0, 0, THREE.MathUtils.degToRad(degrees));
    };

    // the model's own screen keeps its shape and thin bezel; only the picture on it becomes ours
    screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.3, metalness: 0, envMapIntensity: 0.12, emissive: 0xffffff, emissiveMap: screenMap, emissiveIntensity: 0 });
    // this panel's texture coordinates run right to left, so every picture shown on it is mirrored back
    for (const tex of [screenMap, ...projects.map((pr) => pr.sharp)]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.repeat.x = -1;
      tex.offset.x = 1;
    }
    // in this file the panel is modelled facing into the lid, so it has to be drawn from both sides to be seen
    screenMat.side = THREE.DoubleSide;
    panel.material = screenMat;
    screenMesh = panel;

    // the mark on the outside of the lid, upright when you stand behind the open laptop; the lid node is
    // stretched unevenly, so the mark is squeezed back by the same amounts
    mark.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
    mark.scale.set(1 / MODEL.stretch[1], 1 / MODEL.stretch[0], 1);
    mark.position.set(MODEL.lidMid[0], MODEL.lidBack + 0.0015, MODEL.lidMid[1]);
    lidNode.add(mark);

    // The file's surfaces are flat colours. They keep exactly those colours; they only gain the feel of
    // what the real thing is made of: fine brushed streaks in the metal shell, a woven relief in the dark
    // palm rest. The textures vary the gloss around the original value instead of replacing it.
    const brushed = brushedTexture();
    const weave = weaveTexture();
    const touched = new Set<THREE.Material>();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mesh === panel || touched.has(mat)) return;
      touched.add(mat);
      if (mat.name === "color" || mat.name === "color.001") {
        mat.roughnessMap = brushed;
        mat.roughness = Math.min(1, mat.roughness / 0.6);
        mat.bumpMap = brushed;
        mat.bumpScale = 0.3;
      } else if (mat.name === "dark") {
        mat.bumpMap = weave;
        mat.bumpScale = 0.5;
        mat.roughnessMap = weave;
        mat.roughness = 0.45;
      }
      mat.needsUpdate = true;
    });
    // turn the laptop so its front faces the viewer's side of the scene
    const holder = new THREE.Group();
    holder.add(root);
    holder.rotation.y = -Math.PI / 2;
    holder.scale.setScalar(SCALE);
    laptop.add(holder);
    if (desk) {
      setLid(0);
      desk.position.y = new THREE.Box3().setFromObject(laptop).min.y - 0.004;
    }
  });

  const sky = new HDRLoader().setDataType(THREE.FloatType).loadAsync(ENV_URL, share("sky", 5_700_000)).then((tex) => {
    tex.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = tex;
    const found = readSky(tex as unknown as THREE.DataTexture);
    skyAz = found.azimuth;
    sunEl = Math.min(0.5, found.elevation + 0.1);
  });
  let loaded = false;
  let skyAz = 0;
  let sunEl = 0.2;
  // Ready means more than downloaded: the shaders are compiled and a few frames have been drawn, so the
  // first movement the visitor sees does not stutter.
  const ready = Promise.all([model, sky]).then(async () => {
    await renderer.compileAsync(scene, camera).catch(() => {});
    loaded = true;
    await new Promise<void>((done) => {
      let frames = 0;
      const wait = () => (++frames > 4 ? done() : requestAnimationFrame(wait));
      requestAnimationFrame(wait);
    });
    opts.onProgress?.(1);
  });

  const still = opts.reducedMotion;
  const state = { side: 0, sidePage: 0, p: 0, q: 0, mix: 0, spin: false, play: 0, intro: still || night ? 1 : 0, px: 0, py: 0, tx: 0, ty: 0, slide: 0, slideTo: 0 };
  let portrait = false;
  let lastW = 0;
  let lastH = 0;
  let lastT = 0;
  /** The closest the camera may come on this screen and still keep the whole laptop in frame. */
  let reach = 1;
  let macro = 1;

  function fit() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === lastW && h === lastH)) return;
    lastW = w;
    lastH = h;
    // never more than about five million pixels a frame, however large the window: beyond that the extra
    // sharpness cannot be seen and the cost is all there is
    renderer.setPixelRatio(Math.min(wantRatio, Math.max(1, Math.sqrt(5_200_000 / (w * h)))));
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.9;
    camera.fov = portrait ? 38 : 30;
    camera.updateProjectionMatrix();
    skyMat.uniforms.uAspect.value = camera.aspect;
    grade.uniforms.uAspect.value = camera.aspect;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    reach = 5.3 / (2 * tan * camera.aspect);
    // the close-up: the mark fills about a third of the narrow side of the screen
    macro = (MARK_ON_LID * SCALE) / 0.3 / (2 * tan * Math.min(1, camera.aspect));
  }

  // The personal side story swaps the laptop for other things, one per page. They are only built when the
  // visitor first goes there. (Page 1: the phone. The other pages' objects are still to come.)
  /** `at` = where it hangs as the camera sees it: to the right, up, and towards you (scene units; shrunk on a phone). */
  type Prop = { group: THREE.Group; label: string; size: number; pitch: number; yaw: number; roll: number; at: [number, number, number] };
  const props: (Prop | null)[] = [null, null, null, null];
  /** The downloaded models, one per page after the phone: where they are, how large they stand, how they are turned. */
  const PROP_FILES = [
    // "2021 Porsche 911 Turbo S (992)" by Ddiaz Design, CC BY-NC-SA 4.0; repainted dark green here
    // shot: low and close on the front corner, the car too big for the frame, its tail running out of the picture
    { page: 1, url: "/lab/product/props/porsche.glb", label: "Porsche 911 Turbo S", span: W * 2.9, pitch: -0.05, yaw: -0.88, roll: 0.03, at: [2.15, -0.5, 1.2] as [number, number, number], paint: { name: "RegionA1", color: 0x0c2a1a } },
    // "Sony Alpha 3" by Khem Jay, Sketchfab Free Standard licence
    // shot: looking almost straight into the lens, slightly from below
    { page: 2, url: "/lab/product/props/camera.glb", label: "Sony a7 III · my camera", span: W * 1.6, pitch: -0.12, yaw: 0.22, roll: -0.06, at: [1.25, -0.2, 1.0] as [number, number, number], paint: null },
    // "MK2 1210 Turntable - Old" by GRIP420, CC BY 4.0
    // shot: from over the DJ's shoulder, the platter large in the foreground and the deck falling away
    { page: 3, url: "/lab/product/props/turntable.glb", label: "Turntable", span: W * 2.2, pitch: 0.78, yaw: 0.5, roll: -0.16, at: [2.5, -0.9, 1.4] as [number, number, number], paint: null },
  ];
  let phone: Phone | null = null;
  let propOver: string | null = null;
  const paintPhone = () => {
    if (!phone) return;
    const c = phone.screen;
    const x = c.getContext("2d")!;
    const g = x.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, "#c8cfb0");
    g.addColorStop(0.45, "#6f7a5c");
    g.addColorStop(1, "#1d2419");
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, c.height);
    const now = new Date();
    x.fillStyle = "rgba(255,255,255,0.92)";
    x.textAlign = "center";
    x.font = '500 190px "Satoshi", system-ui, sans-serif';
    x.fillText(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`, c.width / 2, 470);
    x.font = '400 44px "Satoshi", system-ui, sans-serif';
    x.fillText(now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }), c.width / 2, 250);
    phone.refresh();
  };
  let phoneClock = 0;
  const buildProps = () => {
    if (phone) return;
    phone = createPhone(studioReflections(renderer));
    phone.setLight(0xb8f5c0, 0.5);
    const holder = new THREE.Group();
    holder.add(phone.group);
    holder.visible = false;
    scene.add(holder);
    props[0] = { group: holder, label: "Pixel 11 Pro · my phone", size: (W * 1.5) / PHONE.h, pitch: -0.42, yaw: Math.PI + 0.62, roll: 0.5, at: [0.9, -0.15, 0.8] };
    const studio = studioReflections(renderer);
    for (const file of PROP_FILES)
      new GLTFLoader().loadAsync(file.url).then(
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = box.getSize(new THREE.Vector3());
          root.position.sub(box.getCenter(new THREE.Vector3()));
          root.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (!mesh.isMesh) return;
            for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
              const m = mat as THREE.MeshPhysicalMaterial;
              m.envMap = studio;
              // real see-through glass draws the whole scene a second time; a dark tinted pane looks the same here
              if (m.transmission > 0) {
                m.transmission = 0;
                m.transparent = true;
                m.opacity = 0.42;
                m.color.set(0x0a0d0c);
                m.roughness = 0.05;
                m.depthWrite = false;
              }
              if (file.paint && m.name.endsWith(file.paint.name)) {
                m.color.set(file.paint.color);
                m.metalness = 0.55;
                m.roughness = 0.32;
                m.clearcoat = 1;
                m.clearcoatRoughness = 0.04;
              }
            }
          });
          const stand = new THREE.Group();
          stand.add(root);
          stand.visible = false;
          scene.add(stand);
          props[file.page] = { group: stand, label: file.label, size: file.span / Math.max(size.x, size.y, size.z), pitch: file.pitch, yaw: file.yaw, roll: file.roll, at: file.at };
        },
        (e) => console.error(e),
      );
    paintPhone();
    phoneClock = window.setInterval(paintPhone, 30_000);
  };
  const propAt = (e: PointerEvent | MouseEvent) => {
    const now = props[Math.round(state.sidePage)];
    if (state.side < 0.9 || !now) return null;
    const box = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(now.group, true).length > 0 ? now.label : null;
  };

  // Quality steps: 0 = everything, 1 = fewer pixels and lighter smoothing, 2 = plain: screen-resolution or
  // less, no smoothing passes, no glow, no shadow from the sun, no drifting motes.
  let tier = 0;
  let auto = true;
  let wantRatio = fullRatio;
  let slow = 0;
  let quick = 0;
  function setTier(n: number) {
    tier = n;
    const dpr = Math.max(window.devicePixelRatio, 1);
    wantRatio = n === 0 ? fullRatio : n === 1 ? Math.min(fullRatio, dpr * 1.1, 1.5) : Math.min(dpr, 1);
    const samples = n === 0 ? fullSamples : n === 1 ? Math.min(fullSamples, 4) : 0;
    composer.renderTarget1.samples = samples;
    composer.renderTarget2.samples = samples;
    bloom.enabled = n < 2;
    sun.castShadow = n < 2 && !night;
    skyMat.uniforms.uLite.value = n < 2 ? 0 : 1;
    lastW = 0;
    fit();
    opts.onQuality?.(n === 2);
  }
  function setQuality(q: Quality) {
    auto = q === "auto";
    slow = quick = 0;
    setTier(q === "low" ? 2 : 0);
  }

  const target = new THREE.Vector3();
  const orbit = new THREE.Vector3();
  const look = new THREE.Vector3();
  const markPos = new THREE.Vector3();
  const markOut = new THREE.Vector3();
  const markUp = new THREE.Vector3();
  const markQ = new THREE.Quaternion();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const blend = (a: Shot, b: Shot, t: number): Shot => ({ az: mix(a.az, b.az, t), el: mix(a.el, b.el, t), r: mix(a.r, b.r, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });

  // The taskbar shortcuts are real links: a ray from the pointer finds the spot on the screen it touches,
  // and that spot is looked up among the shortcuts drawn there.
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const spotAt = (e: PointerEvent | MouseEvent) => {
    if (!screenMesh || !screenMat || screenMat.emissiveIntensity < 0.3) return null;
    const box = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(screenMesh, false)[0];
    if (!hit?.uv) return null;
    // the panel's texture runs right to left, and canvas rows run top to bottom
    const u = 1 - hit.uv.x;
    const v = 1 - hit.uv.y;
    return { u, v };
  };
  const shortcutAt = (e: PointerEvent | MouseEvent) => {
    const at = spotAt(e);
    return at ? SOCIAL_HITS.find((h) => at.u >= h.x0 && at.u <= h.x1 && at.v >= h.y0 && at.v <= h.y1) ?? null : null;
  };
  // the desktop's own buttons only exist while the desktop is what the screen shows
  const deskAt = (e: PointerEvent | MouseEvent) => {
    if (screenMat?.emissiveMap !== screenMap) return null;
    const at = spotAt(e);
    return at ? { ...at, x: at.u * SCREEN.w, y: at.v * SCREEN.h } : null;
  };
  const onStart = (at: { u: number; v: number }) => at.u >= START_HIT.x0 && at.u <= START_HIT.x1 && at.v >= START_HIT.y0 && at.v <= START_HIT.y1;
  // The easter egg on the last page: click the closed laptop and it opens up large, square to you, to play on.
  let playTo = 0;
  const atEnd = () => state.mix === 0 && state.p > 5.5;
  const onLaptop = (e: PointerEvent | MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(laptop, true).length > 0;
  };
  const setPlay = (on: boolean) => {
    if ((playTo === 1) === on) return;
    playTo = on ? 1 : 0;
    opts.onPlay?.(on);
  };
  let hovered = -1;
  const hover: Hover = SOCIALS.map(() => 0);
  let painted: THREE.Texture | null = null;
  const onHover = (e: PointerEvent) => {
    const over = propAt(e);
    if (over !== propOver) {
      propOver = over;
      opts.onProp?.(over);
    }
    const hit = shortcutAt(e);
    hovered = hit ? hit.index : -1;
    const at = deskAt(e);
    const clickable = hit || (at && (os.over(at.x, at.y) || onStart(at))) || (atEnd() && !playTo && onLaptop(e));
    canvas.style.cursor = clickable ? "pointer" : "";
  };
  const onLeave = () => {
    hovered = -1;
    if (propOver) {
      propOver = null;
      opts.onProp?.(null);
    }
  };
  const onClick = (e: MouseEvent) => {
    if (atEnd() && !playTo) {
      if (onLaptop(e)) setPlay(true);
      return;
    }
    const hit = shortcutAt(e);
    if (hit) return void window.open(hit.url, "_blank", "noopener,noreferrer");
    // everything on the screen itself was already handled when the pointer went down
    if (deskAt(e)) return;
    if (playTo && !onLaptop(e)) setPlay(false);
  };
  // The OS works on press, drag and release, so windows can be dragged by their title bar.
  const onDown = (e: PointerEvent) => {
    if (shortcutAt(e)) return;
    const at = deskAt(e);
    if (!at) return;
    if (onStart(at)) os.toggleMenu();
    else if (!os.down(at.x, at.y, e.button === 2)) return;
    repaintDesk();
  };
  const onDrag = (e: PointerEvent) => {
    if (!os.dragging) return;
    const at = deskAt(e);
    if (at) os.move(at.x, at.y, SCREEN.w, SCREEN.h);
  };
  const onUp = () => os.up();
  // right-click plants a flag in Minesweeper instead of opening the browser's menu
  const onContext = (e: MouseEvent) => {
    if (deskAt(e)) e.preventDefault();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onDrag);
  window.addEventListener("pointerup", onUp);
  canvas.addEventListener("contextmenu", onContext);
  canvas.addEventListener("pointermove", onHover);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("click", onClick);

  type Frame = Record<string, number>;
  const tint = new THREE.Vector3();
  /** Every number the story sets at position p (0 landing … 6 the end). */
  function frameAt(p: number): Frame {
    const a = glide(0, 1, p);
    const b = glide(1, 2, p);
    const c = glide(2, 3, p);
    const d = glide(3, 4, p);
    const e = glide(4, 5, p);
    const z = glide(5, 6, p);
    const landing: Shot = { az: Math.PI + 0.3, el: 0.07, r: Math.max(12.5, reach * 1.15), x: 0, y: portrait ? 1.3 : 1.25 };
    // square on, dead centre, close enough that the lid reaches up into the title
    const front: Shot = { az: 0, el: 0.07, r: Math.max(8.8, reach * 0.94), x: 0, y: portrait ? 1.0 : 0.7 };
    // a slow walk round to the laptop's side, in closer, with the sun passing behind it on the way
    const aside: Shot = portrait ? { az: 0.95, el: 0.1, r: reach * 1.05, x: 0, y: -0.75 } : { az: 1.02, el: 0.09, r: 10.8, x: -1.75, y: 1.05 };
    // features: in close, looking down across the keys, with the laptop to the left of the words
    const detail: Shot = portrait ? { az: -0.45, el: 0.62, r: reach * 0.8, x: 0, y: -2.05 } : { az: -0.6, el: 0.58, r: 6.4, x: 1.8, y: 0.2 };
    const showcase: Shot = { az: 0, el: 0.08, r: Math.max(9.4, reach * 0.98), x: 0, y: portrait ? 1.75 : 1.85 };
    // timeline: the lid is shut again, seen from behind and above so the mark is back, the laptop off to the left
    const closed: Shot = portrait ? { az: Math.PI + 0.35, el: 0.6, r: reach * 1.05, x: 0, y: -2.5 } : { az: Math.PI + 0.5, el: 0.5, r: 10.2, x: 2.0, y: 0.1 };
    // the end: shut, square in front of you, seen as you would from the chair at your desk
    const rest: Shot = portrait ? { az: 0, el: 0.68, r: reach * 1.25, x: 0, y: 0.1 } : { az: 0, el: 0.62, r: 10.4, x: 0, y: 0.1 };
    const shot = blend(blend(blend(blend(blend(blend(landing, front, a), aside, b), detail, c), showcase, d), closed, e), rest, z);
    const lit = smooth(0.7, 0.98, p);
    const swap = 1 - smooth(0, 0.14, Math.abs(p - 3.45));
    const fl = Math.min(FLOODS.length - 1, Math.max(0, p - 2));
    const fi = Math.min(FLOODS.length - 2, Math.floor(fl));
    // from the third chapter on: about is blue, features green, projects lilac, the timeline warm, the end cool
    tint.copy(FLOODS[fi]).lerp(FLOODS[fi + 1], smooth(0, 1, fl - fi));
    return {
      ...shot,
      lid: mix(mix(97, 106, a), 0, glide(4.05, 4.8, p)),
      // (for the closed laptop the sun swings on round to the far side again, so the lid is not staring into it)
      sunAz: mix(mix(mix(SUN_AZIMUTH, Math.PI + 0.62, a), Math.PI + (portrait ? 0.5 : 0.6), b), Math.PI * 2 + SUN_AZIMUTH, e),
      slant: 1 - a,
      rest: z,
      d,
      proj: p > 3.45 ? 1 : 0,
      emis: lit * mix(0.72, 0.95, d) * (1 - swap) * (1 - smooth(4.2, 4.7, p)),
      mMetal: mix(0.6, 0.05, e),
      mRough: mix(0.32, 0.85, e),
      mEnv: mix(1, 0.25, e),
      hang: d * (1 - smooth(4, 4.35, p)),
      calm: smooth(0.2, 0.9, p),
      titleO: smooth(0.6, 1, p) * (1 - smooth(1, 1.35, p)),
      titleY: 2.42 + (1 - smooth(0.55, 1, p)) * 0.25,
      fr: tint.x,
      fg: tint.y,
      fb: tint.z,
      floodOn: smooth(1.35, 2, p),
      floodDim: 1 - 0.8 * e,
      expo: mix(1.2, 1.1, a),
    };
  }

  let raf = 0;
  const t0 = performance.now();
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    fit();
    if (!loaded) {
      composer.render();
      return;
    }
    const t = (now - t0) / 1000;
    const idle = still || night ? 0 : 1;
    const drift = still ? 0 : 1;
    const { intro } = state;
    state.px += (state.tx - state.px) * 0.05;
    state.py += (state.ty - state.py) * 0.05;

    // Everything the story decides lives in one "frame" of plain numbers per position. Scrolling reads the
    // frame at p; a jump from the navigation blends straight from one chapter's frame to another's, so the
    // laptop travels directly there instead of replaying every chapter in between.
    let f = frameAt(state.p);
    if (state.mix > 0) {
      const g = frameAt(state.q);
      const m = state.mix;
      const out: Frame = { ...f };
      for (const key in f) out[key] = mix(f[key], g[key], m);
      out.proj = m < 0.5 ? f.proj : g.proj;
      // the screen dips to black while it changes what it shows
      if (f.proj !== g.proj) out.emis *= Math.abs(2 * m - 1);
      if (state.spin) {
        // the restart: one full turn too many, with every chapter's light flying past on the way
        out.az += Math.PI * 2 * m;
        const pass = Math.sin(Math.PI * m);
        const at = (m * FLOODS.length * 2) % FLOODS.length;
        const c0 = FLOODS[Math.floor(at) % FLOODS.length];
        const c1 = FLOODS[(Math.floor(at) + 1) % FLOODS.length];
        floodNow.copy(c0).lerp(c1, at - Math.floor(at));
        out.fr = floodNow.x;
        out.fg = floodNow.y;
        out.fb = floodNow.z;
        out.floodOn = Math.max(out.floodOn, pass);
        out.calm = Math.max(out.calm, pass * 0.92);
      }
      f = out;
    }

    if (night) {
      // one fixed picture: shut, seen from behind and a little above so the mark faces you, low in the frame
      f = { ...frameAt(5), az: Math.PI + 0.38, el: portrait ? 0.4 : 0.34, r: portrait ? reach * 1.3 : Math.max(11, reach * 1.1), x: 0, y: portrait ? 0.7 : 0.35, lid: 0, slant: 0, rest: 1, emis: 0, hang: 0, proj: 0, calm: 1, floodOn: 0, titleO: 0, expo: 1, mMetal: 0.1, mRough: 0.6, mEnv: 0.2 };
    }

    // The easter egg: from lying shut in front of you on the last page the lid lifts and you lean in until
    // the screen is big enough to use. Leaving the page shuts it again.
    if (playTo && !atEnd()) setPlay(false);
    state.play += (playTo - state.play) * (still ? 1 : 0.06);
    if (state.play > 0.001) {
      const k = glide(0, 1, state.play);
      const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      f = { ...f };
      f.el = mix(f.el, 0.06, k);
      f.r = mix(f.r, Math.max((2.45 / (2 * tanHalf)) * 0.94, reach * 0.62), k);
      f.x = mix(f.x, 0, k);
      f.y = mix(f.y, 1.14, k);
      f.lid = mix(f.lid, 99, glide(0.15, 1, state.play));
      f.emis = mix(f.emis, 0.95, glide(0.55, 1, state.play));
      f.proj = 0;
      f.hang = 0;
    }
    // Personal side story: the laptop shuts and leaves to the side, the room turns to green dusk.
    const side = glide(0, 1, state.side);
    if (side > 0) {
      f = { ...f };
      f.lid = mix(f.lid, 0, glide(0, 0.55, state.side));
      f.emis *= 1 - glide(0, 0.3, state.side);
      f.floodOn *= 1 - side;
      f.titleO *= 1 - side;
      f.hang *= 1 - side;
    }
    if (os.tick(performance.now()) && !(f.proj > 0.5)) repaintDesk();

    // Intro: the lid lifts from closed to upright while the camera, which starts square above the mark,
    // lets go of it and sinks behind the laptop. From there the scroll walks the camera round to the front.
    setLid(f.lid * glide(0.2, 0.95, intro));
    laptop.updateMatrixWorld(true);
    mark.getWorldPosition(markPos);
    mark.getWorldQuaternion(markQ);
    markOut.set(0, 0, 1).applyQuaternion(markQ);
    markUp.set(0, 1, 0).applyQuaternion(markQ);

    // the camera holds still; only the laptop answers the pointer (see below), so words in the scene stay put
    const az = f.az;
    const el = Math.min(1.55, f.el);
    target.set(f.x * Math.cos(az), f.y, -f.x * Math.sin(az));
    orbit.set(target.x + Math.sin(az) * Math.cos(el) * f.r, target.y + Math.sin(el) * f.r, target.z + Math.cos(az) * Math.cos(el) * f.r);
    const free = glide(0.08, 1, intro);
    camera.position.copy(markPos).addScaledVector(markOut, macro).lerp(orbit, free);
    camera.up.copy(markUp).lerp(worldUp, glide(0.05, 0.75, intro)).normalize();
    look.copy(markPos).lerp(target, free);
    camera.lookAt(look);

    // The sky turns with the story, so the low sun always sits behind the laptop, off to one side:
    // you look into the light in every chapter, and the shadow swings round as you scroll.
    const sunAz = f.sunAz;
    scene.environmentRotation.y = sunAz - skyAz;
    sun.position.set(Math.sin(sunAz) * Math.cos(sunEl), Math.sin(sunEl), Math.cos(sunAz) * Math.cos(sunEl)).multiplyScalar(18);
    fill.position.set(-Math.sin(sunAz) * 8, 4, -Math.cos(sunAz) * 8);

    // it floats: a slow breath up and down and a hint of roll
    // on the landing it hangs in the air at a slant, like something caught mid-turn; it levels out as the story moves on
    const slant = f.slant;
    const calmDown = 1 - f.rest * 0.85;
    laptop.position.y = Math.sin(t * 0.6) * 0.045 * idle * calmDown;
    // leaving for the side story: off to the right of the picture and a little away from you
    const away = glide(0.3, 1, state.side);
    laptop.position.x = (Math.cos(f.az) * 9 - Math.sin(f.az) * 3) * away;
    laptop.position.z = (-Math.sin(f.az) * 9 - Math.cos(f.az) * 3) * away;
    laptop.visible = away < 0.999;
    // its replacement drops in where the laptop was and turns slowly; changing page, one leaves upwards as the next rises
    const arrive = glide(0.35, 1, state.side);
    props.forEach((prop, i) => {
      if (!prop) return;
      const rel = i - state.sidePage;
      prop.group.visible = side > 0.01 && Math.abs(rel) < 1.3;
      if (!prop.group.visible) return;
      // each one is framed like a film shot: large, off-centre, cut by the edge of the picture, and nearly still.
      // It only drifts a few degrees and creeps closer, the way a slow dolly move does.
      const tight = portrait ? 0.56 : 1;
      const creep = 1 + 0.035 * Math.sin(t * 0.21 + i) * idle;
      prop.group.scale.setScalar(prop.size * tight * creep);
      const [right, up, near] = prop.at;
      const sx = Math.sin(f.az);
      const cx = Math.cos(f.az);
      // (a tall phone screen sees much further up and down, so the neighbours wait further away there)
      const lift = 1.15 + up * tight - rel * (portrait ? 14 : 7.5) + (1 - arrive) * (portrait ? 14 : 7.5);
      const r = portrait ? 0 : right;
      prop.group.position.set(cx * r + sx * near * tight, lift, -sx * r + cx * near * tight);
      prop.group.rotation.order = "YXZ";
      prop.group.rotation.set(prop.pitch + state.py * 0.05 - rel * 0.5, f.az + prop.yaw + Math.sin(t * 0.17 + i * 2) * 0.07 * idle + state.px * 0.12 + rel * 1.1 + (1 - arrive) * 1.6, prop.roll);
    });
    laptop.rotation.set(Math.sin(t * 0.43) * 0.012 * idle * calmDown - 0.1 * slant + state.py * 0.06 * (1 - state.play), 0.3 * slant + state.px * 0.11 * (1 - state.play) + Math.sin(t * 0.22) * 0.012 * idle * calmDown, Math.sin(t * 0.37) * 0.01 * idle * calmDown + 0.13 * slant);

    // projects: the screen swaps from the mark to the current project, dipping to black in between
    state.slide += (state.slideTo - state.slide) * 0.075;
    const current = Math.min(PROJECT_COUNT - 1, Math.max(0, Math.round(state.slide)));
    const onScreen = f.proj > 0.5 ? projects[current].sharp : screenMap;
    if (screenMat) {
      if (screenMat.emissiveMap !== onScreen) screenMat.emissiveMap = onScreen;
      // ease each shortcut towards hovered or not, and repaint the bar only while something is moving
      let moving = painted !== onScreen;
      hover.forEach((v, i) => {
        const to = i === hovered ? 1 : 0;
        const next = Math.abs(to - v) < 0.004 ? to : v + (to - v) * (still ? 1 : 0.22);
        if (next !== v) moving = true;
        hover[i] = next;
      });
      if (moving && !(os.dark && onScreen === screenMap)) {
        repaintTaskbar(onScreen, hover);
        painted = onScreen;
      }
      const between = mix(1, smooth(0, 0.35, Math.abs(Math.cos(Math.PI * state.slide))), f.d);
      screenMat.emissiveIntensity = f.emis * between;
    }
    // on the closed lid the mark is seen at a shallow angle against a bright room: matte keeps it dark and readable
    markMat.metalness = f.mMetal;
    markMat.roughness = f.mRough;
    markMat.envMapIntensity = f.mEnv;
    const hang = f.hang;
    gallery.visible = hang > 0.01;
    cards.forEach((card, i) => {
      const off = i - state.slide;
      const far = Math.abs(off);
      card.position.set(off * 3.55, 0, -far * 1.1);
      card.scale.setScalar(0.86);
      card.rotation.y = -off * 0.22;
      (card.material as THREE.MeshBasicMaterial).opacity = hang * 0.94 * smooth(0.45, 0.95, far) * (1 - smooth(1.3, 2.2, far));
    });

    // the look per chapter: moody against the light on the landing, softer and more out of focus behind the text
    const calm = f.calm;
    titleMat.opacity = f.titleO;
    backTitle.position.y = f.titleY;
    backTitle.scale.setScalar(portrait ? 0.62 : 1);
    skyMat.uniforms.uCalm.value = calm;
    skyMat.uniforms.uSide.value = side;
    floodNow.set(f.fr, f.fg, f.fb);
    const floodOn = f.floodOn;
    floodAt.set(0, night ? 0.1 : 1.1, 0).applyMatrix4(laptop.matrixWorld).project(camera);
    skyMat.uniforms.uFlood.value.copy(floodNow);
    skyMat.uniforms.uFloodOn.value = floodOn;
    skyMat.uniforms.uFloodAt.value.set(floodAt.x * 0.5 * camera.aspect, floodAt.y * 0.5);
    flood.color.setRGB(floodNow.x, floodNow.y, floodNow.z, THREE.SRGBColorSpace);
    // with the lid shut the lamp would rake straight across it and wash the mark out, so it is turned down
    flood.intensity = floodOn * 9 * f.floodDim;
    grade.uniforms.uMood.value = Math.max(1 - calm, side);
    grade.uniforms.uTime.value = still ? 0 : t;
    skyMat.uniforms.uTime.value = still ? 0 : t;
    fill.intensity = mix(4.6, 1.5, calm);
    // a soft bleed of the bright air over the laptop's edges ties the two together
    bloom.strength = mix(0.2, 0.1, calm);
    bloom.threshold = mix(2.2, 3.4, calm);
    dustMat.opacity = 0.6 * Math.max(1 - calm, side);
    sun.intensity = mix(4.2, 2.1, calm);
    renderer.toneMappingExposure = f.expo;
    skyMat.uniforms.uGain.value = 1 / renderer.toneMappingExposure;

    // too slow for too long: step the quality down (never back up by itself, that would only flicker)
    const gapMs = (t - lastT) * 1000;
    if (auto && tier < 2 && gapMs < 400 && document.visibilityState === "visible" && state.intro >= 1) {
      if (gapMs > 26) slow++;
      else quick++;
      if (slow + quick >= 50) {
        if (slow > 30) setTier(tier + 1);
        slow = quick = 0;
      }
    }
    const dt = Math.min(0.05, t - lastT);
    lastT = t;
    if (night && lamp && glow && show && showTex) {
      // the lamp is the only light; the mark gives off a little of its own and breathes
      sun.intensity = 0;
      fill.intensity = 0;
      const breath = still ? 1 : 0.86 + 0.14 * Math.sin(t * 1.1) + (Math.sin(t * 23) > 0.985 ? -0.25 : 0);
      markMat.emissive.setRGB(0.5, 0.68, 1);
      markMat.emissiveIntensity = 1.9 * breath;
      glow.position.copy(markPos).addScaledVector(markOut, 0.22);
      glow.intensity = 0.55 * breath;
      bloom.strength = 0.5;
      bloom.radius = 0.85;
      bloom.threshold = 1.15;
      dustMat.opacity = 0.3;
      dustMat.color.set(0xffe9cf);
      grade.uniforms.uMood.value = 1;
      // the picture in the air: always facing you, as wide as the screen allows, bobbing a little
      const wide = Math.min(4.6, 2 * f.r * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * 0.8);
      show.scale.setScalar(wide);
      show.position.set(0, (portrait ? 1.7 : 1.5) + (still ? 0 : Math.sin(t * 0.7) * 0.04), 0);
      show.quaternion.copy(camera.quaternion);
      (show.material as THREE.MeshBasicMaterial).opacity = still ? 0.9 : 0.86 + 0.08 * Math.sin(t * 3.1) - (Math.sin(t * 17) > 0.99 ? 0.3 : 0);
      if (night.draw(still ? 0 : dt)) showTex.needsUpdate = true;
    }
    for (let i = 0; i < DUST; i++) {
      let y = dustPos[i * 3 + 1] + dt * (0.03 + dustSeed[i] * 0.05) * drift * (night ? 0.5 : 1);
      if (y > (night ? 4.6 : 3.5)) y -= night ? 4.6 : 5;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3] += Math.sin(t * 0.3 + dustSeed[i] * 20) * 0.0007 * drift;
    }
    dustGeo.attributes.position.needsUpdate = true;

    composer.render();
  }
  if (opts.quality && opts.quality !== "auto") setQuality(opts.quality);
  raf = requestAnimationFrame(tick);

  return {
    ready,
    setProgress(p) {
      state.p = p;
      state.mix = 0;
      state.spin = false;
    },
    setBlend(from, to, t, spin = false) {
      state.p = from;
      state.q = to;
      state.mix = t;
      state.spin = spin;
    },
    setIntro(v) {
      state.intro = v;
    },
    setProject(i) {
      state.slideTo = Math.min(PROJECT_COUNT - 1, Math.max(0, i));
    },
    setPlay,
    setQuality,
    setSide(amount, page) {
      if (amount > 0) buildProps();
      state.side = amount;
      state.sidePage = page;
    },
    /** A key for whatever is open on the laptop, while it is opened up to play. Returns true when it was used. */
    key(k) {
      if (!playTo || !os.key(k)) return false;
      repaintDesk();
      return true;
    },
    setPointer(x, y) {
      state.tx = x;
      state.ty = y;
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.clearInterval(phoneClock);
      phone?.dispose();
      canvas.removeEventListener("pointermove", onHover);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("contextmenu", onContext);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onDrag);
      window.removeEventListener("pointerup", onUp);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => {
          (x as THREE.MeshBasicMaterial).map?.dispose();
          x.dispose();
        });
      });
      (scene.environment as THREE.Texture | null)?.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
