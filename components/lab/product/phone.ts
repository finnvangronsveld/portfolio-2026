import * as THREE from "three";

/**
 * A Pixel 11 Pro in Olive, built here from Google's own numbers and product photos (no downloaded model):
 * 152.7 x 71.9 x 8.4 mm, satin-matte Gorilla Glass Victus 2 back, polished aluminium frame, glossy glass
 * front, and the pill-shaped camera bar with three lenses and the light at its right end.
 * One unit is one millimetre; the screen faces +z, the top of the phone is +y.
 */

export const PHONE = { w: 71.9, h: 152.7, d: 8.4 };

const CORNER = 12;
const EDGE = 1.15;
// measured on Google's own product photo of the Olive phone (back view)
const BAR = { w: 66.5, h: 25, y: 50.6, out: 4.1, rim: 1.45 };
/** Lenses left to right as seen from the back: ultrawide, main, telephoto; then the light. */
const LENSES = [
  { x: -23.3, r: 4.4 },
  { x: -7.6, r: 6.4 },
  { x: 8.4, r: 5.0 },
];
const LIGHT = { x: 21.15, r: 3.25 };

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** A flat plate in the shape of a rounded rectangle, with texture coordinates running 0..1 across it. */
function plate(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 48);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

/** A slab with softly rounded edges; the flat faces are material 0, everything around them material 1. */
function slab(w: number, h: number, r: number, depth: number, edge: number, steps = 8) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w - edge * 2, h - edge * 2, Math.max(0.1, r - edge)), {
    depth: depth - edge * 2,
    bevelEnabled: true,
    bevelThickness: edge,
    bevelSize: edge,
    bevelSegments: steps,
    curveSegments: 48,
  });
  g.translate(0, 0, -(depth - edge * 2) / 2);
  return g;
}

/** The fine frosting of the back glass: a soft, even grain that breaks reflections up without looking rough. */
function satinTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const img = x.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 118 + Math.random() * 20;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 12);
  return t;
}

/** Product photos light the back from above; this keeps that soft top-to-bottom falloff in any light. */
function falloffTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.3, "#f4f4f2");
  g.addColorStop(1, "#a9aba2");
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The letter on the back, as a mask: white where the glossy mark is. */
function markTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, 512, 512);
  const R = 236;
  const T = 96;
  x.strokeStyle = "#fff";
  x.fillStyle = "#fff";
  x.lineWidth = T;
  x.lineCap = "butt";
  // from the cut at the upper right, over the top and all the way round to the middle of the right side
  x.beginPath();
  x.arc(256, 256, R - T / 2, -0.72, 0.02, true);
  x.stroke();
  // the bar that runs in from the right, its end following the outer circle
  x.save();
  x.beginPath();
  x.arc(256, 256, R, 0, Math.PI * 2);
  x.clip();
  x.fillRect(262, 256 - T * 0.44, 260, T * 0.88 + T * 0.06);
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/** What you see when you look into a camera lens: black glass, faint rings, and a blue-violet glint off the coatings. */
function lensTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#020203";
  x.fillRect(0, 0, 256, 256);
  for (const [r, a] of [[118, 0.1], [96, 0.07], [70, 0.09], [44, 0.06]] as const) {
    x.strokeStyle = `rgba(190,200,230,${a})`;
    x.lineWidth = 2.5;
    x.beginPath();
    x.arc(128, 128, r, 0, Math.PI * 2);
    x.stroke();
  }
  const glint = (cx: number, cy: number, r: number, color: string) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(128, 128, 96, 0, Math.PI * 2);
    x.fill();
  };
  glint(112, 150, 62, "rgba(70,82,190,0.75)");
  glint(150, 118, 40, "rgba(120,70,170,0.5)");
  glint(100, 104, 18, "rgba(150,170,255,0.55)");
  x.fillStyle = "#010102";
  x.beginPath();
  x.arc(128, 128, 20, 0, Math.PI * 2);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * What the phone's polished metal and glass mirror: a photo studio. A bright soft box overhead, tall strip
 * lights left and right, a soft wall of light in front and a dark floor, so the metal shows clean bright
 * bands next to dark ones. That contrast is what reads as polished, whatever room the phone is placed in.
 */
export function studioReflections(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const glow = (v: number, tint = 0xffffff) => new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(v), side: THREE.DoubleSide });
  const add = (w: number, h: number, mat: THREE.Material, pos: [number, number, number], look: [number, number, number] = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos);
    m.lookAt(...look);
    room.add(m);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({ color: 0x55554f, side: THREE.BackSide })));
  add(520, 520, glow(7, 0xfff6e8), [0, 420, 60]);
  add(90, 620, glow(9), [-460, 60, 120]);
  add(90, 620, glow(9), [460, 60, 120]);
  add(700, 380, glow(2.4, 0xfffaf0), [0, 80, 560]);
  add(60, 520, glow(6), [-260, 40, -480]);
  add(60, 520, glow(6), [260, 40, -480]);
  add(1400, 1400, glow(0.06), [0, -360, 0], [0, 0, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(room, 0.012, 1, 3000).texture;
  pmrem.dispose();
  room.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose();
  });
  return tex;
}

export type Phone = {
  group: THREE.Group;
  /** The canvas shown on the screen; call `refresh` after drawing on it. */
  screen: HTMLCanvasElement;
  refresh(): void;
  /** How brightly the screen is lit, 0..1. */
  setScreen(on: number): void;
  /** The colour of the light at the end of the camera bar, and how bright. */
  setLight(color: THREE.ColorRepresentation, on: number): void;
  dispose(): void;
};

export function createPhone(reflections?: THREE.Texture): Phone {
  const group = new THREE.Group();
  const made: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(v: T) => {
    made.push(v);
    return v;
  };

  // polished aluminium, in the pale champagne the Olive phone has
  const metal = keep(new THREE.MeshStandardMaterial({ color: 0xeedcb4, metalness: 1, roughness: 0.07, envMapIntensity: 0.88 }));
  // satin-matte glass: a soft sheen rather than a mirror, the colour sitting under a thin clear layer
  const satin = keep(satinTexture());
  const back = keep(
    new THREE.MeshPhysicalMaterial({ color: 0x7b826d, map: keep(falloffTexture()), metalness: 0, roughness: 0.52, roughnessMap: satin, clearcoat: 0.1, clearcoatRoughness: 0.6, envMapIntensity: 0.6, sheen: 0.2, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xb9bf9c) }),
  );
  const blackGlass = keep(new THREE.MeshPhysicalMaterial({ color: 0x030304, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.05 }));
  const dark = keep(new THREE.MeshStandardMaterial({ color: 0x0a0a0b, metalness: 0.2, roughness: 0.45 }));

  // body: the frame all the way round, with the glass plates laid into its two faces
  const body = new THREE.Mesh(keep(slab(PHONE.w, PHONE.h, CORNER, PHONE.d, EDGE)), [metal, metal]);
  group.add(body);
  const inset = EDGE + 0.15;
  const backPlate = new THREE.Mesh(keep(plate(PHONE.w - inset * 2, PHONE.h - inset * 2, CORNER - inset)), back);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -PHONE.d / 2 - 0.02;
  group.add(backPlate);
  const front = new THREE.Mesh(keep(plate(PHONE.w - inset * 2, PHONE.h - inset * 2, CORNER - inset)), blackGlass);
  front.position.z = PHONE.d / 2 + 0.02;
  group.add(front);

  // the display under the glass: thin even border, round corners, lit from within
  const screen = document.createElement("canvas");
  screen.width = 720;
  screen.height = 1564;
  const screenTex = keep(new THREE.CanvasTexture(screen));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;
  const border = 1.55;
  const sw = PHONE.w - inset * 2 - border * 2;
  const sh = PHONE.h - inset * 2 - border * 2;
  const screenMat = keep(new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.08, metalness: 0, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.9 }));
  const display = new THREE.Mesh(keep(plate(sw, sh, CORNER - inset - border)), screenMat);
  display.position.z = PHONE.d / 2 + 0.04;
  group.add(display);
  const hole = new THREE.Mesh(keep(new THREE.CircleGeometry(2.25, 40)), keep(new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.15, metalness: 0.6 })));
  hole.position.set(0, PHONE.h / 2 - 7.95, PHONE.d / 2 + 0.06);
  group.add(hole);

  // the mark on the back: glossy on the matte glass
  const mark = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(13.6 * (512 / 472), 13.6 * (512 / 472))),
    keep(new THREE.MeshPhysicalMaterial({ color: 0xd4c69c, metalness: 0.7, roughness: 0.22, envMapIntensity: 0.6, alphaMap: keep(markTexture()), transparent: true, depthWrite: false })),
  );
  mark.rotation.y = Math.PI;
  mark.position.set(0, -1.2, -PHONE.d / 2 - 0.05);
  group.add(mark);

  // camera bar: a raised pill with a polished metal wall and one piece of black glass over everything in it
  const bar = new THREE.Group();
  bar.position.set(0, BAR.y, -PHONE.d / 2);
  bar.rotation.y = Math.PI;
  group.add(bar);
  const wall = new THREE.Mesh(keep(slab(BAR.w, BAR.h, BAR.h / 2, BAR.out * 2, 0.32, 1)), [metal, metal]);
  bar.add(wall);
  const glass = new THREE.Mesh(keep(plate(BAR.w - BAR.rim * 2, BAR.h - BAR.rim * 2, BAR.h / 2 - BAR.rim)), blackGlass);
  glass.position.z = BAR.out + 0.02;
  bar.add(glass);
  const lensMat = keep(new THREE.MeshStandardMaterial({ map: keep(lensTexture()), metalness: 0.3, roughness: 0.12, envMapIntensity: 0.5 }));
  for (const lens of LENSES) {
    const eye = new THREE.Mesh(keep(new THREE.CircleGeometry(lens.r, 64)), lensMat);
    eye.position.set(lens.x, 0, BAR.out + 0.035);
    bar.add(eye);
  }
  // the small microphone opening in the glass
  const mic = new THREE.Mesh(keep(new THREE.CircleGeometry(0.42, 24)), keep(new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.6 })));
  mic.position.set(13.6, 5.6, BAR.out + 0.035);
  bar.add(mic);
  const lightMat = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.25 }));
  const light = new THREE.Mesh(keep(new THREE.CircleGeometry(LIGHT.r, 48)), lightMat);
  light.position.set(LIGHT.x, 0, BAR.out + 0.035);
  bar.add(light);

  // buttons on the right-hand side as you hold it: the short power key above the long volume key
  const key = (from: number, to: number) => {
    const len = to - from;
    const k = new THREE.Mesh(keep(slab(3.0, len, 1.45, 1.3, 0.5)), [metal, metal]);
    k.rotation.y = Math.PI / 2;
    k.position.set(PHONE.w / 2 - 0.2, PHONE.h / 2 - (from + to) / 2, 0);
    group.add(k);
  };
  key(42.5, 54.2);
  key(61.7, 82.7);
  // the antenna breaks: thin plastic lines across the metal band
  const line = keep(new THREE.MeshStandardMaterial({ color: 0xcdc4ae, metalness: 0.1, roughness: 0.55 }));
  const flat = PHONE.d - 2 * EDGE;
  for (const y of [51, -61.5])
    for (const side of [-1, 1]) {
      const band = new THREE.Mesh(keep(new THREE.BoxGeometry(0.08, 1.2, flat)), line);
      band.position.set(side * (PHONE.w / 2 + 0.005), y, 0);
      group.add(band);
    }
  for (const x of [-17.5, 17.5])
    for (const side of [-1, 1]) {
      const band = new THREE.Mesh(keep(new THREE.BoxGeometry(1.2, 0.08, flat)), line);
      band.position.set(x, side * (PHONE.h / 2 + 0.005), 0);
      group.add(band);
    }
  // charging port in the bottom edge
  const port = new THREE.Mesh(keep(slab(8.6, 2.7, 1.3, 0.6, 0.2)), [dark, dark]);
  port.rotation.x = Math.PI / 2;
  port.position.set(0, -PHONE.h / 2 + 0.05, 0);
  group.add(port);

  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    // every surface mirrors the studio, not whatever scene the phone happens to stand in
    if (reflections) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) (mat as THREE.MeshStandardMaterial).envMap = reflections;
  });

  return {
    group,
    screen,
    refresh: () => {
      screenTex.needsUpdate = true;
    },
    setScreen: (on) => {
      screenMat.emissiveIntensity = on * 0.9;
    },
    setLight: (color, on) => {
      lightMat.emissive.set(color);
      lightMat.emissiveIntensity = on * 2.2;
    },
    dispose: () => made.forEach((m) => m.dispose()),
  };
}
