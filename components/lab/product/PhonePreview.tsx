"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { createPhone, PHONE } from "./phone";

/** A bare turntable for looking at the phone model on its own: drag to turn it, it drifts round by itself. */
export default function PhonePreview() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 1, 10, 4000);
    const phone = createPhone();
    scene.add(phone.group);
    const keyLight = new THREE.DirectionalLight(0xfff1dd, 2.4);
    keyLight.position.set(-220, 260, -320);
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.9);
    fill.position.set(260, 120, 340);
    scene.add(keyLight, fill);
    let env: THREE.Texture | null = null;
    new HDRLoader().loadAsync("/lab/product/sunset_2k.hdr").then((tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      env = tex;
      scene.environment = tex;
      scene.environmentIntensity = 0.9;
    });

    // a quiet lock screen: the phone's own green, and the time
    const paint = () => {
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
    paint();
    const clock = window.setInterval(paint, 20_000);

    let turn = Math.PI + 0.35;
    let tilt = 0.12;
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
      if (!held) return;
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
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      if (!held) turn += 0.0035;
      phone.group.rotation.set(tilt, turn, 0.05);
      const fitH = (PHONE.h * 0.62) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const fitW = (PHONE.h * 0.62) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect * 1.6);
      camera.position.set(0, 0, Math.max(fitH, fitW));
      camera.lookAt(0, 0, 0);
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
      phone.dispose();
      env?.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <main style={{ position: "fixed", inset: 0, zIndex: 50, background: "radial-gradient(ellipse at 30% 20%, #e9ecdf 0%, #b9c0a6 55%, #7c8568 100%)", touchAction: "none" }}>
      <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", cursor: "grab" }} />
      <p style={{ position: "absolute", left: 0, right: 0, bottom: 22, margin: 0, textAlign: "center", font: "400 12px/1.4 system-ui, sans-serif", letterSpacing: "0.08em", textTransform: "uppercase", color: "#2b3122", opacity: 0.7 }}>
        Pixel 11 Pro · Olive · drag to turn
      </p>
    </main>
  );
}
