import * as THREE from "three";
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

/** The laptop's own little operating system: a frosted taskbar with a start button, a row of apps and a tray. */
function drawTaskbar(x: CanvasRenderingContext2D, w: number, h: number) {
  const bh = 58;
  const by = h - bh - 14;
  const bw = 520;
  const bx = (w - bw) / 2;
  x.fillStyle = "rgba(255,255,255,0.13)";
  roundRect(x, bx, by, bw, bh, 20);
  x.fillStyle = "rgba(255,255,255,0.22)";
  roundRect(x, bx, by, bw, 1.5, 1);
  // start button carries the mark
  x.fillStyle = "#f3ece0";
  drawMark(x, bx + 24, by + 17, 24);
  // apps: plain rounded tiles in the brand colours, one of them "open"
  const tiles = ["#70ae6e", "#6a89a7", "#e8dccb", "#3a4a86", "#c9a27a", "#8fa3b5", "#d9d4cb"];
  tiles.forEach((color, i) => {
    const tx = bx + 78 + i * 52;
    x.fillStyle = color;
    roundRect(x, tx, by + 13, 32, 32, 9);
    if (i === 1 || i === 4) {
      x.fillStyle = "rgba(255,255,255,0.75)";
      roundRect(x, tx + 11, by + bh - 7, 10, 3, 2);
    }
  });
  // tray: a few status dots and a clock made of bars, so no time or date is claimed
  x.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 3; i++) roundRect(x, bx + bw - 118 + i * 16, by + 25, 8, 8, 4);
  roundRect(x, bx + bw - 58, by + 20, 36, 5, 2);
  x.fillStyle = "rgba(255,255,255,0.4)";
  roundRect(x, bx + bw - 52, by + 32, 30, 5, 2);
}

/** The desktop: a calm wallpaper lit from one corner, the mark in the middle, the taskbar below. */
function screenTexture() {
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 800;
  const x = c.getContext("2d")!;
  const bg = x.createLinearGradient(0, 0, c.width, c.height);
  bg.addColorStop(0, "#232b3f");
  bg.addColorStop(0.55, "#141824");
  bg.addColorStop(1, "#0b0c12");
  x.fillStyle = bg;
  x.fillRect(0, 0, c.width, c.height);
  for (const [cx, cy, r, color] of [[250, 140, 620, "rgba(106,137,167,0.5)"], [1080, 700, 560, "rgba(112,174,110,0.22)"], [900, 120, 420, "rgba(201,162,122,0.2)"]] as const) {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, c.height);
  }
  // long soft ribbons, like folded paper catching the light
  x.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const g = x.createLinearGradient(0, 0, c.width, 0);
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
  drawMark(x, (c.width - 150) / 2, (c.height - 150) / 2 - 30, 150);
  drawTaskbar(x, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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

/** How many projects the carousel holds. Placeholders until Finn supplies the real ones. */
export const PROJECT_COUNT = 5;

/** A stand-in for a project's site: browser bar, a number, and a note that the screenshot is still missing. */
function projectTexture(n: number, blurred: boolean) {
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 800;
  const x = c.getContext("2d")!;
  const tones = [["#27303d", "#141a22"], ["#3a322b", "#1a1512"], ["#28352f", "#121a16"], ["#352a35", "#18121a"], ["#2f2f2b", "#151513"]][n % 5];
  const bg = x.createLinearGradient(0, 0, c.width, c.height);
  bg.addColorStop(0, tones[0]);
  bg.addColorStop(1, tones[1]);
  x.fillStyle = bg;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "rgba(255,255,255,0.07)";
  x.fillRect(0, 0, c.width, 56);
  x.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 3; i++) {
    x.beginPath();
    x.arc(34 + i * 26, 28, 7, 0, Math.PI * 2);
    x.fill();
  }
  x.fillStyle = "rgba(255,255,255,0.1)";
  x.fillRect(360, 14, 560, 28);
  x.fillStyle = "#f3ece0";
  x.textAlign = "center";
  x.font = "italic 400 150px Georgia, serif";
  x.fillText(`Project 0${n + 1}`, c.width / 2, 440);
  x.font = "400 30px Georgia, serif";
  x.fillStyle = "rgba(243,236,224,0.6)";
  x.fillText("[ screenshot of this site? ]", c.width / 2, 520);
  drawTaskbar(x, c.width, c.height);
  let out = c;
  if (blurred) {
    out = document.createElement("canvas");
    out.width = 640;
    out.height = 400;
    const o = out.getContext("2d")!;
    o.filter = "blur(9px)";
    o.drawImage(c, 0, 0, 640, 400);
  }
  const t = new THREE.CanvasTexture(out);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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
uniform float uTime, uAspect, uCalm, uGain, uFloodOn;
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
  vec2 f = (p - uFloodAt) / vec2(1.25, .95);
  room = mix(room, uFlood, (exp(-dot(f, f) * 2.2) * .6 + exp(-dot(f, f) * .5) * .2) * uFloodOn);
  gl_FragColor = vec4(pre(mix(sky, room, uCalm)), 1.);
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
  /** 0 → 1 once on load: from a close-up of the mark on the lid, the camera pulls back and sinks to the landing shot. */
  setIntro(v: number): void;
  /** Which project is on the laptop screen in the projects chapter (0-based). */
  setProject(i: number): void;
  /** Pointer position, -1..1 on both axes. */
  setPointer(x: number, y: number): void;
  /** Resolves once the laptop and its surroundings are in the scene. */
  ready: Promise<void>;
  dispose(): void;
};

export function createProductScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }): ProductScene {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // a little more than the screen needs, so thin edges and highlights on the laptop stay as crisp as the type
  renderer.setPixelRatio(coarse ? Math.min(window.devicePixelRatio, 2) : Math.min(Math.max(window.devicePixelRatio, 1) * 1.4, 2.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // lens glow: only what is brighter than white blooms (the sun, the lit mark, the screen)
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: Math.min(renderer.capabilities.maxSamples, coarse ? 4 : 8) }));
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
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uCalm: { value: 0 }, uGain: { value: 1 }, uFloodOn: { value: 0 }, uFloodAt: { value: new THREE.Vector2() }, uFlood: { value: new THREE.Vector3(1, 1, 1) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: SKY,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -10;
  scene.add(backdrop);

  // the same floodlight as a real lamp behind the laptop, so its colour also catches the edges of the metal
  const flood = new THREE.PointLight(0xffffff, 0, 14, 1.6);
  flood.position.set(0, 2.2, -4.5);
  scene.add(flood);
  const FLOODS = [new THREE.Vector3(0.66, 0.78, 0.93), new THREE.Vector3(0.74, 0.9, 0.72), new THREE.Vector3(0.82, 0.76, 0.95)];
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
    x.fillStyle = "#9b9892";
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
  const screenMap = screenTexture();
  // the projects: the current one fills the laptop screen, its neighbours hang out of focus on either side
  const projects = Array.from({ length: PROJECT_COUNT }, (_, i) => ({ sharp: projectTexture(i, false), soft: projectTexture(i, true) }));
  const gallery = new THREE.Group();
  gallery.position.set(0, 1.12, -1.15);
  scene.add(gallery);
  const cards = projects.map((pr) => {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 1.9), new THREE.MeshBasicMaterial({ map: pr.soft, transparent: true, opacity: 0, depthWrite: false }));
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

  // dust in the low sun
  const DUST = coarse ? 60 : 140;
  const dustPos = new Float32Array(DUST * 3);
  const dustSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = Math.random() * 5 - 1.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    dustSeed[i] = Math.random();
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ map: moteTexture(), size: 0.05, transparent: true, depthWrite: false, opacity: 0.6, color: 0xffe2b8 });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  let setLid: (degrees: number) => void = () => {};
  let screenMat: THREE.MeshStandardMaterial | null = null;
  const model = new GLTFLoader().loadAsync(MODEL.url).then((gltf) => {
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

    // the mark on the outside of the lid, upright when you stand behind the open laptop; the lid node is
    // stretched unevenly, so the mark is squeezed back by the same amounts
    mark.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
    mark.scale.set(1 / MODEL.stretch[1], 1 / MODEL.stretch[0], 1);
    mark.position.set(MODEL.lidMid[0], MODEL.lidBack + 0.0015, MODEL.lidMid[1]);
    lidNode.add(mark);

    // The file's surfaces are flat colours. Give them what the real thing is made of: brushed aluminium
    // for the shell, woven carbon for the palm rest, soft-touch keys, black glass around the screen.
    const brushed = brushedTexture();
    const weave = weaveTexture();
    const made: Record<string, THREE.Material> = {
      // not fully metallic: a pure mirror-metal lid turns black whenever it faces the dark side of the sky
      color: new THREE.MeshPhysicalMaterial({ color: 0xcfd2d6, metalness: 0.5, roughness: 0.7, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.35, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
      dark: new THREE.MeshPhysicalMaterial({ color: 0x17181b, metalness: 0.1, roughness: 0.7, roughnessMap: weave, bumpMap: weave, bumpScale: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.28 }),
      border: new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }),
      material: new THREE.MeshPhysicalMaterial({ color: 0x1b1c20, metalness: 0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1 }),
    };
    // several faces in this file are modelled inside out (the lid's back plate among them), so draw both sides
    for (const m of Object.values(made)) m.side = THREE.DoubleSide;
    made["color.001"] = made.color;
    made.screen_border = made.border;
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const old = mesh.material as THREE.MeshStandardMaterial;
      if (mesh !== panel && made[old.name]) mesh.material = made[old.name];
      else if (old.name === "keyboard") {
        old.roughness = 0.5;
        old.metalness = 0;
        old.envMapIntensity = 0.7;
      }
    });
    // turn the laptop so its front faces the viewer's side of the scene
    const holder = new THREE.Group();
    holder.add(root);
    holder.rotation.y = -Math.PI / 2;
    holder.scale.setScalar(SCALE);
    laptop.add(holder);
  });

  const sky = new HDRLoader().setDataType(THREE.FloatType).loadAsync(ENV_URL).then((tex) => {
    tex.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = tex;
    const found = readSky(tex as unknown as THREE.DataTexture);
    skyAz = found.azimuth;
    sunEl = Math.min(0.5, found.elevation + 0.1);
  });
  let loaded = false;
  let skyAz = 0;
  let sunEl = 0.2;
  const ready = Promise.all([model, sky]).then(() => {
    loaded = true;
  });

  const still = opts.reducedMotion;
  const state = { p: 0, intro: still ? 1 : 0, px: 0, py: 0, tx: 0, ty: 0, slide: 0, slideTo: 0 };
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

  const target = new THREE.Vector3();
  const orbit = new THREE.Vector3();
  const look = new THREE.Vector3();
  const markPos = new THREE.Vector3();
  const markOut = new THREE.Vector3();
  const markUp = new THREE.Vector3();
  const markQ = new THREE.Quaternion();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const blend = (a: Shot, b: Shot, t: number): Shot => ({ az: mix(a.az, b.az, t), el: mix(a.el, b.el, t), r: mix(a.r, b.r, t), x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });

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
    const idle = still ? 0 : 1;
    const { p, intro } = state;
    state.px += (state.tx - state.px) * 0.05;
    state.py += (state.ty - state.py) * 0.05;

    // Intro: the lid lifts from closed to upright while the camera, which starts square above the mark,
    // lets go of it and sinks behind the laptop. From there the scroll walks the camera round to the front.
    const a = glide(0, 1, p);
    const b = glide(1, 2, p);
    const lidOpen = mix(mix(0, 97, glide(0.2, 0.95, intro)), 106, a);
    setLid(lidOpen);
    laptop.updateMatrixWorld(true);
    mark.getWorldPosition(markPos);
    mark.getWorldQuaternion(markQ);
    markOut.set(0, 0, 1).applyQuaternion(markQ);
    markUp.set(0, 1, 0).applyQuaternion(markQ);

    const landing: Shot = { az: Math.PI + 0.3, el: 0.07, r: Math.max(12.5, reach * 1.15), x: 0, y: portrait ? 1.3 : 1.25 };
    // square on, dead centre, close enough that the lid reaches up into the title
    const front: Shot = { az: 0, el: 0.07, r: Math.max(8.8, reach * 0.94), x: 0, y: portrait ? 1.0 : 0.7 };
    // a slow walk round to the laptop's side, in closer, with the sun passing behind it on the way
    const aside: Shot = portrait ? { az: 0.95, el: 0.1, r: reach * 1.05, x: 0, y: -0.75 } : { az: 1.02, el: 0.09, r: 10.8, x: -1.75, y: 1.05 };
    // features: in close, looking down across the keys, with the laptop to the left of the words
    const detail: Shot = portrait ? { az: -0.45, el: 0.62, r: reach * 0.7, x: 0, y: -1.1 } : { az: -0.6, el: 0.58, r: 6.4, x: 1.5, y: 0.2 };
    const c = glide(2, 3, p);
    const showcase: Shot = { az: 0, el: 0.08, r: Math.max(9.4, reach * 0.98), x: 0, y: portrait ? 1.75 : 1.85 };
    const d = glide(3, 4, p);
    const shot = blend(blend(blend(blend(landing, front, a), aside, b), detail, c), showcase, d);
    // the camera holds still; only the laptop answers the pointer (see below), so words in the scene stay put
    const az = shot.az;
    const el = Math.min(1.55, shot.el);
    target.set(shot.x * Math.cos(az), shot.y, -shot.x * Math.sin(az));
    orbit.set(target.x + Math.sin(az) * Math.cos(el) * shot.r, target.y + Math.sin(el) * shot.r, target.z + Math.cos(az) * Math.cos(el) * shot.r);
    const free = glide(0.08, 1, intro);
    camera.position.copy(markPos).addScaledVector(markOut, macro).lerp(orbit, free);
    camera.up.copy(markUp).lerp(worldUp, glide(0.05, 0.75, intro)).normalize();
    look.copy(markPos).lerp(target, free);
    camera.lookAt(look);

    // The sky turns with the story, so the low sun always sits behind the laptop, off to one side:
    // you look into the light in every chapter, and the shadow swings round as you scroll.
    const sunAz = mix(mix(SUN_AZIMUTH, Math.PI + 0.62, a), Math.PI + (portrait ? 0.5 : 0.6), b);
    scene.environmentRotation.y = sunAz - skyAz;
    sun.position.set(Math.sin(sunAz) * Math.cos(sunEl), Math.sin(sunEl), Math.cos(sunAz) * Math.cos(sunEl)).multiplyScalar(18);
    fill.position.set(-Math.sin(sunAz) * 8, 4, -Math.cos(sunAz) * 8);

    // it floats: a slow breath up and down and a hint of roll
    // on the landing it hangs in the air at a slant, like something caught mid-turn; it levels out as the story moves on
    const slant = 1 - a;
    laptop.position.y = Math.sin(t * 0.6) * 0.045 * idle;
    laptop.rotation.set(Math.sin(t * 0.43) * 0.012 * idle - 0.1 * slant + state.py * 0.06, 0.3 * slant + state.px * 0.11 + Math.sin(t * 0.22) * 0.012 * idle, Math.sin(t * 0.37) * 0.01 * idle + 0.13 * slant);

    const lit = smooth(0.7, 0.98, p);
    // projects: the screen swaps from the mark to the current project, dipping to black in between
    state.slide += (state.slideTo - state.slide) * 0.075;
    const current = Math.min(PROJECT_COUNT - 1, Math.max(0, Math.round(state.slide)));
    const onScreen = p > 3.45 ? projects[current].sharp : screenMap;
    if (screenMat) {
      if (screenMat.emissiveMap !== onScreen) screenMat.emissiveMap = onScreen;
      const swap = 1 - smooth(0, 0.14, Math.abs(p - 3.45));
      const between = mix(1, smooth(0, 0.35, Math.abs(Math.cos(Math.PI * state.slide))), d);
      screenMat.emissiveIntensity = lit * mix(0.72, 0.95, d) * (1 - swap) * between;
    }
    gallery.visible = d > 0.01;
    cards.forEach((card, i) => {
      const off = i - state.slide;
      const far = Math.abs(off);
      card.position.set(off * 3.75, 0, -far * 0.6);
      card.rotation.y = -off * 0.22;
      (card.material as THREE.MeshBasicMaterial).opacity = d * 0.82 * smooth(0.45, 0.95, far) * (1 - smooth(1.3, 2.2, far));
    });

    // the look per chapter: moody against the light on the landing, softer and more out of focus behind the text
    const calm = smooth(0.2, 0.9, p);
    titleMat.opacity = smooth(0.6, 1, p) * (1 - smooth(1, 1.35, p));
    backTitle.position.y = 2.42 + (1 - smooth(0.55, 1, p)) * 0.25;
    backTitle.scale.setScalar(portrait ? 0.62 : 1);
    skyMat.uniforms.uCalm.value = calm;
    // from the third chapter on: about is blue, features green, projects lilac, blending as you move
    const fl = Math.min(FLOODS.length - 1, Math.max(0, p - 2));
    const fi = Math.min(FLOODS.length - 2, Math.floor(fl));
    floodNow.copy(FLOODS[fi]).lerp(FLOODS[fi + 1], smooth(0, 1, fl - fi));
    const floodOn = smooth(1.35, 2, p);
    floodAt.set(0, 1.1, 0).applyMatrix4(laptop.matrixWorld).project(camera);
    skyMat.uniforms.uFlood.value.copy(floodNow);
    skyMat.uniforms.uFloodOn.value = floodOn;
    skyMat.uniforms.uFloodAt.value.set(floodAt.x * 0.5 * camera.aspect, floodAt.y * 0.5);
    flood.color.setRGB(floodNow.x, floodNow.y, floodNow.z, THREE.SRGBColorSpace);
    flood.intensity = floodOn * 5;
    grade.uniforms.uMood.value = 1 - calm;
    grade.uniforms.uTime.value = still ? 0 : t;
    skyMat.uniforms.uTime.value = still ? 0 : t;
    fill.intensity = mix(4.6, 1.5, calm);
    // a soft bleed of the bright air over the laptop's edges ties the two together
    bloom.strength = mix(0.2, 0.1, calm);
    bloom.threshold = mix(2.2, 3.4, calm);
    dustMat.opacity = 0.6 * (1 - calm);
    sun.intensity = mix(4.2, 2.1, calm);
    renderer.toneMappingExposure = mix(mix(0.3, 1.2, smooth(0, 0.7, intro)), 1.1, a);
    skyMat.uniforms.uGain.value = 1 / renderer.toneMappingExposure;

    const dt = Math.min(0.05, t - lastT);
    lastT = t;
    for (let i = 0; i < DUST; i++) {
      let y = dustPos[i * 3 + 1] + dt * (0.03 + dustSeed[i] * 0.05) * idle;
      if (y > 3.5) y -= 5;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3] += Math.sin(t * 0.3 + dustSeed[i] * 20) * 0.0007 * idle;
    }
    dustGeo.attributes.position.needsUpdate = true;

    composer.render();
  }
  raf = requestAnimationFrame(tick);

  return {
    ready,
    setProgress(p) {
      state.p = p;
    },
    setIntro(v) {
      state.intro = v;
    },
    setProject(i) {
      state.slideTo = Math.min(PROJECT_COUNT - 1, Math.max(0, i));
    },
    setPointer(x, y) {
      state.tx = x;
      state.ty = y;
    },
    dispose() {
      cancelAnimationFrame(raf);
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
