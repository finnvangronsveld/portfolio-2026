"use client";

import { useEffect, useRef, useState } from "react";
import type React from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createPhone, PHONE, studioReflections, type Phone } from "./phone";

/** A quiet lock screen: the phone's own green, the date and the time. */
function paintScreen(phone: Phone) {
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
}

/**
 * Looking at the phone model on its own. Plain: a turntable you can drag. With `?ref=<picture address>` it
 * becomes a checking bench: a product photo that shows back, side and front next to each other on the left,
 * and the model laid out the same way on the right, both zoomed to the same spot (`z`, `cx`, `cy`).
 */
export default function PhonePreview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [bench, setBench] = useState<{ ref: string; z: number; cx: number; cy: number; pose: number[] | null } | null>(null);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const ref = q.get("ref");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    // pose = turn x, y, z in degrees, then the distance and where the camera looks (mm): one phone, seen at an angle
    setBench(ref ? { ref, z: Number(q.get("z")) || 1, cx: Number(q.get("cx") ?? 0.5), cy: Number(q.get("cy") ?? 0.5), pose: q.get("pose")?.split(",").map(Number) ?? null } : null);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAsked(true);
  }, []);

  useEffect(() => {
    if (!asked) return;
    const el = canvas.current!;
    const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: !!bench });
    // on the bench the picture is measured against the photo, so it is drawn at the photo's size
    renderer.setPixelRatio(bench ? Math.max(2, 1600 / Math.max(1, el.clientWidth)) : Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.03).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    // a large soft light from above and in front, as in a product photo
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(-120, 420, 380);
    scene.add(keyLight);

    const studio = studioReflections(renderer);
    const phones: Phone[] = [];
    let camera: THREE.Camera;
    let frame: (w: number, h: number) => void;
    let spin = true;
    let turn = Math.PI + 0.35;
    let tilt = 0.12;

    if (bench?.pose) {
      const [rx, ry, rz, dist, lx = 0, ly = 0] = bench.pose;
      const persp = new THREE.PerspectiveCamera(18, 1600 / 1197, 10, 6000);
      persp.position.set(lx, ly, dist);
      persp.lookAt(lx, ly, 0);
      camera = persp;
      spin = false;
      const phone = createPhone(studio);
      // back towards you first; then lean it away (rx), swing it (ry) and roll it (rz), all as the camera sees it
      const turnTo = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(x), THREE.MathUtils.degToRad(y), THREE.MathUtils.degToRad(z)));
      phone.group.quaternion.copy(turnTo(0, 0, rz)).multiply(turnTo(0, ry, 0)).multiply(turnTo(rx, 0, 0)).multiply(turnTo(0, 180, 0));
      paintScreen(phone);
      phone.setLight(0x8fb0ff, 1);
      scene.add(phone.group);
      phones.push(phone);
      frame = () => {};
    } else if (bench) {
      // the photo is 1600 x 1197, each phone 79.4% of its height, standing at 27.4%, 50% and 72.6% of its width
      const worldH = PHONE.h / 0.794;
      const worldW = (worldH * 1600) / 1197;
      const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
      ortho.position.set(0, 0, 1000);
      camera = ortho;
      spin = false;
      const lay = [
        { x: -0.226 * worldW, ry: Math.PI },
        { x: 0, ry: -Math.PI / 2 },
        { x: 0.226 * worldW, ry: 0 },
      ];
      for (const p of lay) {
        const phone = createPhone(studio);
        phone.group.position.x = p.x;
        phone.group.rotation.y = p.ry;
        paintScreen(phone);
        scene.add(phone.group);
        phones.push(phone);
      }
      frame = () => {
        const halfH = worldH / 2 / bench.z;
        const halfW = worldW / 2 / bench.z;
        const mx = (bench.cx - 0.5) * worldW;
        const my = (0.5 - bench.cy) * worldH;
        ortho.left = mx - halfW;
        ortho.right = mx + halfW;
        ortho.top = my + halfH;
        ortho.bottom = my - halfH;
        ortho.updateProjectionMatrix();
      };
      // for measuring: the colour of the photo and of the model at the same spot (0..1 across the whole picture)
      const photo = new Image();
      photo.crossOrigin = "anonymous";
      photo.src = bench.ref;
      const probe = document.createElement("canvas");
      (window as unknown as { __sample?: unknown }).__sample = (points: [number, number][]) => {
        const out: Record<string, number[]>[] = [];
        probe.width = 1600;
        probe.height = 1197;
        const x = probe.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(photo, 0, 0, 1600, 1197);
        const refPx = points.map(([u, v]) => [...x.getImageData(Math.round(u * 1600), Math.round(v * 1197), 1, 1).data].slice(0, 3));
        x.clearRect(0, 0, 1600, 1197);
        // (drawn afresh first: a hidden tab stops drawing by itself)
        frame(el.clientWidth, el.clientHeight);
        renderer.setSize(el.clientWidth, el.clientHeight, false);
        renderer.render(scene, camera);
        x.drawImage(el, 0, 0, 1600, 1197);
        points.forEach(([u, v], i) => {
          // the model's picture is zoomed: find where this spot of the whole picture landed in it
          const sx = ((u - bench.cx) * bench.z + 0.5) * 1600;
          const sy = ((v - bench.cy) * bench.z + 0.5) * 1197;
          out.push({ ref: refPx[i], mine: [...x.getImageData(Math.round(sx), Math.round(sy), 1, 1).data].slice(0, 3) });
        });
        return out;
      };
    } else {
      const persp = new THREE.PerspectiveCamera(26, 1, 10, 4000);
      camera = persp;
      const phone = createPhone(studio);
      paintScreen(phone);
      scene.add(phone.group);
      phones.push(phone);
      frame = (w, h) => {
        persp.aspect = w / h;
        persp.updateProjectionMatrix();
        const fit = (PHONE.h * 0.62) / Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
        persp.position.set(0, 0, fit / Math.min(1, persp.aspect * 1.6));
        persp.lookAt(0, 0, 0);
      };
    }
    const clock = window.setInterval(() => phones.forEach(paintScreen), 20_000);

    let held = false;
    let lastX = 0;
    let lastY = 0;
    const down = (e: PointerEvent) => {
      held = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held || bench) return;
      turn += (e.clientX - lastX) * 0.008;
      tilt = Math.max(-0.9, Math.min(0.9, tilt + (e.clientY - lastY) * 0.005));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = () => {
      held = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    let raf = 0;
    let w = 0;
    let h = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (el.clientWidth !== w || el.clientHeight !== h) {
        w = el.clientWidth;
        h = el.clientHeight;
        renderer.setSize(w, h, false);
      }
      frame(w, h);
      if (spin) {
        if (!held) turn += 0.0035;
        phones[0].group.rotation.set(tilt, turn, 0.05);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(clock);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      phones.forEach((p) => p.dispose());
      env.dispose();
      studio.dispose();
      pmrem.dispose();
      room.dispose();
      renderer.dispose();
    };
  }, [asked, bench]);

  if (bench) {
    const half: React.CSSProperties = { position: "relative", width: "100%", aspectRatio: "1600 / 1197", overflow: "hidden", background: "linear-gradient(100deg, #eef0e8 0%, #c9cfb9 40%, #7f8a67 100%)" };
    return (
      <main style={{ position: "fixed", inset: 0, zIndex: 50, background: "#111", display: "grid", gridTemplateColumns: "1fr 1fr", alignItems: "center", gap: 2 }}>
        <div style={half}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bench.ref} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transformOrigin: `${bench.cx * 100}% ${bench.cy * 100}%`, transform: bench.pose ? undefined : `translate(${(0.5 - bench.cx) * 100}%, ${(0.5 - bench.cy) * 100}%) scale(${bench.z})` }} />
        </div>
        <div style={half}>
          <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
        </div>
      </main>
    );
  }
  return (
    <main style={{ position: "fixed", inset: 0, zIndex: 50, background: "radial-gradient(ellipse at 30% 20%, #e9ecdf 0%, #b9c0a6 55%, #7c8568 100%)", touchAction: "none" }}>
      <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", cursor: "grab" }} />
      <p style={{ position: "absolute", left: 0, right: 0, bottom: 22, margin: 0, textAlign: "center", font: "400 12px/1.4 system-ui, sans-serif", letterSpacing: "0.08em", textTransform: "uppercase", color: "#2b3122", opacity: 0.7 }}>
        Pixel 11 Pro · Olive · drag to turn
      </p>
    </main>
  );
}
