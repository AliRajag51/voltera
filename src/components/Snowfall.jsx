"use client";

import { useEffect, useRef } from "react";

/*
 * Christmas snow over every page: a few six-armed snowflakes, pale ice blue so
 * they show on the white sections as well as on the dark ones.
 *
 * One fixed canvas under the header and cart buttons, which never takes a
 * click. Thinner on phones and once the top of the page is scrolled past,
 * paused in a hidden tab, and absent for visitors who ask for reduced motion.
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

const SIZE = [15, 34]; // px
const SPEED = [30, 56]; // px per second
const ALPHA = [0.75, 1];

export default function Snowfall() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sprite = crystal();
    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let last = 0;
    let strength = 1;

    const makeFlake = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -30,
      size: between(...SIZE),
      speed: between(...SPEED),
      alpha: between(...ALPHA),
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
      const total = w < 768 ? 12 : Math.min(36, Math.round((w * h) / 48000));
      flakes = Array.from({ length: total }, () => makeFlake(true));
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
      const wind = Math.sin(now / 9000) * 14;
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.x += wind * dt;
        f.phase += f.rate * dt;
        f.turn += f.spin * dt;
        if (f.y > height + 30) Object.assign(f, makeFlake(false));
        if (f.x > width + 40) f.x = -40;
        if (f.x < -40) f.x = width + 40;

        ctx.save();
        ctx.globalAlpha = f.alpha * strength;
        ctx.translate(f.x + Math.sin(f.phase) * f.sway, f.y);
        ctx.rotate(f.turn);
        ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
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
