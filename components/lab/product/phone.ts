import * as THREE from "three";

/**
 * A Pixel 11 Pro in Olive, built here from Google's own numbers and product photos (no downloaded model):
 * 152.7 x 71.9 x 8.4 mm, satin-matte Gorilla Glass Victus 2 back, polished aluminium frame, glossy glass
 * front, and the pill-shaped camera bar with three lenses and the light at its right end.
 * One unit is one millimetre; the screen faces +z, the top of the phone is +y.
 */

export const PHONE = { w: 71.9, h: 152.7, d: 8.4 };

const CORNER = 10.4;
const EDGE = 1.15;
const BAR = { w: 64.6, h: 23.6, y: PHONE.h / 2 - 25.8, out: 3.1, rim: 1.5 };
/** Lenses left to right as seen from the back: ultrawide, main, telephoto; then the light. */
const LENSES = [
  { x: -21.6, r: 4.3 },
  { x: -6.9, r: 6.3 },
  { x: 8.0, r: 5.0 },
];
const LIGHT = { x: 21.0, r: 2.9 };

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
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 24);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

/** A slab with softly rounded edges; the flat faces are material 0, everything around them material 1. */
function slab(w: number, h: number, r: number, depth: number, edge: number) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w - edge * 2, h - edge * 2, Math.max(0.1, r - edge)), {
    depth: depth - edge * 2,
    bevelEnabled: true,
    bevelThickness: edge,
    bevelSize: edge,
    bevelSegments: 8,
    curveSegments: 28,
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

/** The letter on the back, as a mask: white where the glossy mark is. */
function markTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = "#fff";
  x.fillStyle = "#fff";
  x.lineWidth = 92;
  x.lineCap = "butt";
  // an open ring, with the bar that closes it running in from the right
  x.beginPath();
  x.arc(256, 256, 176, -0.62, Math.PI * 2 - 0.02 - 0.62 - 0.5, false);
  x.stroke();
  x.fillRect(256, 214, 222, 86);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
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

export function createPhone(): Phone {
  const group = new THREE.Group();
  const made: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(v: T) => {
    made.push(v);
    return v;
  };

  // polished aluminium, in the pale champagne the Olive phone has
  const metal = keep(new THREE.MeshStandardMaterial({ color: 0xd9cda6, metalness: 1, roughness: 0.13 }));
  // satin-matte glass: a soft sheen rather than a mirror, the colour sitting under a thin clear layer
  const satin = keep(satinTexture());
  const back = keep(
    new THREE.MeshPhysicalMaterial({ color: 0x979d7d, metalness: 0, roughness: 0.5, roughnessMap: satin, clearcoat: 0.12, clearcoatRoughness: 0.55, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xd8d6b4), envMapIntensity: 0.55 }),
  );
  const blackGlass = keep(new THREE.MeshPhysicalMaterial({ color: 0x050506, metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03 }));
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
  const hole = new THREE.Mesh(keep(new THREE.CircleGeometry(1.85, 40)), keep(new THREE.MeshStandardMaterial({ color: 0x020203, roughness: 0.15, metalness: 0.6 })));
  hole.position.set(0, PHONE.h / 2 - 7.4, PHONE.d / 2 + 0.06);
  group.add(hole);

  // the mark on the back: glossy on the matte glass
  const mark = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(13.8, 13.8)),
    keep(new THREE.MeshPhysicalMaterial({ color: 0xece3c4, metalness: 0.45, roughness: 0.14, alphaMap: keep(markTexture()), transparent: true, depthWrite: false })),
  );
  mark.rotation.y = Math.PI;
  mark.position.set(0, -1.2, -PHONE.d / 2 - 0.05);
  group.add(mark);

  // camera bar: a raised pill with a polished metal wall and one piece of black glass over everything in it
  const bar = new THREE.Group();
  bar.position.set(0, BAR.y, -PHONE.d / 2);
  bar.rotation.y = Math.PI;
  group.add(bar);
  const wall = new THREE.Mesh(keep(slab(BAR.w, BAR.h, BAR.h / 2, BAR.out * 2, 0.55)), [metal, metal]);
  bar.add(wall);
  const glass = new THREE.Mesh(keep(plate(BAR.w - BAR.rim * 2, BAR.h - BAR.rim * 2, BAR.h / 2 - BAR.rim)), blackGlass);
  glass.position.z = BAR.out + 0.02;
  bar.add(glass);
  const ringMat = keep(new THREE.MeshStandardMaterial({ color: 0x26262a, metalness: 0.9, roughness: 0.28 }));
  const irisMat = keep(new THREE.MeshPhysicalMaterial({ color: 0x1a1d3d, metalness: 0.9, roughness: 0.1, iridescence: 0.3, iridescenceIOR: 1.4, iridescenceThicknessRange: [380, 460], envMapIntensity: 1.2 }));
  const pupilMat = keep(new THREE.MeshStandardMaterial({ color: 0x010102, metalness: 0.4, roughness: 0.12 }));
  for (const lens of LENSES) {
    const ring = new THREE.Mesh(keep(new THREE.RingGeometry(lens.r * 0.78, lens.r, 64)), ringMat);
    const iris = new THREE.Mesh(keep(new THREE.CircleGeometry(lens.r * 0.78, 64)), irisMat);
    const pupil = new THREE.Mesh(keep(new THREE.CircleGeometry(lens.r * 0.36, 48)), pupilMat);
    ring.position.set(lens.x, 0, BAR.out + 0.035);
    iris.position.set(lens.x, 0, BAR.out + 0.03);
    pupil.position.set(lens.x, 0, BAR.out + 0.04);
    bar.add(ring, iris, pupil);
  }
  const lightMat = keep(new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.35, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0 }));
  const light = new THREE.Mesh(keep(new THREE.CircleGeometry(LIGHT.r, 48)), lightMat);
  light.position.set(LIGHT.x, 0, BAR.out + 0.035);
  bar.add(light);

  // buttons on the right-hand side as you hold it: the short power key above the long volume key
  const key = (from: number, to: number) => {
    const len = to - from;
    const k = new THREE.Mesh(keep(slab(2.6, len, 1.2, 1.3, 0.5)), [metal, metal]);
    k.rotation.y = Math.PI / 2;
    k.position.set(PHONE.w / 2 - 0.2, PHONE.h / 2 - (from + to) / 2, 0);
    group.add(k);
  };
  key(43.5, 53.5);
  key(62, 83);
  // charging port in the bottom edge
  const port = new THREE.Mesh(keep(slab(8.6, 2.7, 1.3, 0.6, 0.2)), [dark, dark]);
  port.rotation.x = Math.PI / 2;
  port.position.set(0, -PHONE.h / 2 + 0.05, 0);
  group.add(port);

  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.castShadow = m.receiveShadow = true;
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
