"use client";

import { useEffect, useRef } from "react";

/*
 * Falling snow for the Christmas home page draft.
 *
 * One fixed canvas under the header and cart buttons, which never takes a
 * click. Three depths: small soft dots far away, rounder flakes, and a few
 * six-armed crystals up close. All are pale ice blue, so they show on the
 * white sections as well as on the navy ones.
 *
 * Thinner on phones and once the hero is scrolled past, paused in a hidden
 * tab, and absent for visitors who ask for reduced motion.
 */

const ICE = "#7fb2de";
const SPRITE = 64;

function makeSprite(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE;
  canvas.height = SPRITE;
  const ctx = canvas.getContext("2d");
  ctx.translate(SPRITE / 2, SPRITE / 2);
  draw(ctx, SPRITE / 2);
  return canvas;
}

/** A soft snow puff: one pale ice blue, strongest in the middle. A white
    middle with a blue rim would read as a bubble on the white sections. */
const dot = (soft) =>
  makeSprite((ctx, r) => {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "rgb(176 211 241 / 1)");
    g.addColorStop(soft ? 0.25 : 0.45, "rgb(184 216 243 / 0.9)");
    g.addColorStop(1, "rgb(196 223 246 / 0)");
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  });

/** A six-armed crystal: an ice-blue line with a thinner white one inside. */
const crystal = () =>
  makeSprite((ctx, r) => {
    const arm = r * 0.86;
    const path = () => {
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -arm);
        for (const [at, len] of [[0.42, 0.26], [0.68, 0.2]]) {
          ctx.moveTo(-arm * len, -arm * (at + len * 0.75));
          ctx.lineTo(0, -arm * at);
          ctx.lineTo(arm * len, -arm * (at + len * 0.75));
        }
        ctx.restore();
      }
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ICE;
    ctx.lineWidth = 5;
    path();
    ctx.strokeStyle = "#f4faff";
    ctx.lineWidth = 1.8;
    path();
  });

const between = (min, max) => min + Math.random() * (max - min);

// share of all flakes; size (px); speed (px per second); opacity
const LAYERS = [
  { share: 0.46, size: [5, 10], speed: [24, 42], alpha: [0.6, 0.9], sprite: "far" },
  { share: 0.34, size: [10, 18], speed: [42, 68], alpha: [0.75, 1], sprite: "near" },
  { share: 0.2, size: [18, 34], speed: [34, 56], alpha: [0.8, 1], sprite: "crystal" },
];

export default function Snowfall() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sprites = { far: dot(true), near: dot(false), crystal: crystal() };
    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let last = 0;
    let strength = 1;

    const makeFlake = (layer, anywhere) => ({
      layer,
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -30,
      size: between(...layer.size),
      speed: between(...layer.speed),
      alpha: between(...layer.alpha),
      sway: between(8, 26),
      phase: Math.random() * Math.PI * 2,
      rate: between(0.4, 1),
      turn: Math.random() * Math.PI,
      spin: between(-0.5, 0.5),
    });

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Phones resize while the address bar slides: keep the flakes then.
      const rebuild = w !== width || flakes.length === 0;
      width = w;
      height = h;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!rebuild) return;
      const total = w < 768 ? 46 : Math.min(150, Math.round((w * h) / 9000));
      flakes = LAYERS.flatMap((layer) =>
        Array.from({ length: Math.round(total * layer.share) }, () => makeFlake(layer, true)),
      );
    };

    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      // Full snow over the hero, lighter over the sections people read.
      const target = window.scrollY < height * 0.7 ? 1 : 0.45;
      strength += (target - strength) * Math.min(1, dt * 2.5);

      // A little past the edges: on scaled screens the canvas can be a part
      // of a pixel larger, and that last row would collect streaks.
      ctx.clearRect(0, 0, width + 2, height + 2);
      const wind =Math.sin(now / 9000) * 14;
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.x += wind * dt;
        f.phase += f.rate * dt;
        f.turn += f.spin * dt;
        if (f.y > height + 30) Object.assign(f, makeFlake(f.layer, false));
        if (f.x > width + 40) f.x = -40;
        if (f.x < -40) f.x = width + 40;

        ctx.save();
        ctx.globalAlpha = f.alpha * strength;
        ctx.translate(f.x + Math.sin(f.phase) * f.sway, f.y);
        if (f.layer.sprite === "crystal") ctx.rotate(f.turn);
        ctx.drawImage(sprites[f.layer.sprite], -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const update = () => {
      stop();
      if (reduced.matches) {
        ctx.clearRect(0, 0, width, height);
        return;
      }
      if (document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    resize();
    update();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[35] h-full w-full"
    />
  );
}
