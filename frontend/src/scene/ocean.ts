// The animated ocean behind the app: one full-screen canvas, one loop.

import { createQualityMonitor, isShown } from "./quality";
import type { SceneEvent } from "./sceneEvents";
import {
  TAU, clamp, drawFish, drawJellyfish, drawKelp, drawLock, drawMine, drawRock, drawRockOutline,
  drawSubmarine,
  glow, rand, type Ctx,
} from "./sprites";

const CYAN = "120,225,255";
const RED = "255,90,80";
const GREEN = "110,255,200";
const SEABED = 170;

type Mine = {
  u: number; chain: number; r: number; phase: number; lock: number;
  state: "moored" | "loose" | "gone"; x: number; y: number; wait: number; grown: number;
};
type Rock = { u: number; size: number; shape: number[]; lock: number };
type Ring = { x: number; y: number; r: number; max: number; speed: number; rgb: string };
type Particle = {
  kind: "bubble" | "spark" | "debris"; x: number; y: number; vx: number; vy: number;
  size: number; life: number; max: number; spin: number;
};
type Fish = { dx: number; dy: number; size: number; phase: number };
type School = { x: number; y: number; dir: number; speed: number; scare: number; color: string; fish: Fish[] };

export type Ocean = { handle: (event: SceneEvent) => void; stop: () => void };

export function startOcean(canvas: HTMLCanvasElement, still: boolean): Ocean {
  const c = canvas.getContext("2d") as Ctx;
  let W = 0;
  let H = 0;
  let t = rand(0, 100);
  const quality = createQualityMonitor();
  // Scenery that never moves, redrawn only when the size or quality changes
  const backdrop = document.createElement("canvas"); // water and distant hills
  const seabed = document.createElement("canvas"); // rocks and sand, a strip along the bottom
  let shaft: CanvasGradient;

  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let shake = 0;
  let flash = 0;
  let current = 0; // sideways push on the kelp after a blast
  let scanning = false;
  let pingIn = 1.5;

  const sub = { x: -200, y: 0, vx: 60, dir: 1, face: 1, tilt: 0, alarm: 0, boost: 0, alive: true, away: 0 };
  let strike: { mine: Mine; age: number; fromX: number; fromY: number; targetX: number } | null = null;

  const spread = (i: number, n: number) => clamp((i + rand(0.2, 0.8)) / n, 0.03, 0.97);
  const make = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

  const small = window.innerWidth < 700;
  const mineCount = small ? 3 : 6;
  const mines: Mine[] = make(mineCount, (i) => ({
    u: spread(i, mineCount), chain: rand(70, 165), r: rand(17, 24), phase: rand(0, TAU),
    lock: 0, state: "moored", x: 0, y: 0, wait: 0, grown: 1,
  }));
  const rockCount = small ? 5 : 11;
  const rocks: Rock[] = make(rockCount, (i) => ({
    u: spread(i, rockCount), size: rand(20, 58), shape: make(8, () => rand(0.8, 1.15)), lock: 0,
  }));
  const kelpCount = small ? 16 : 44;
  const kelp = make(kelpCount, (i) => ({
    u: spread(i, kelpCount), h: rand(50, 170), phase: rand(0, TAU), front: Math.random() < 0.4,
    color: ["#0f766e", "#0d5f63", "#15803d", "#14532d"][i % 4],
  }));
  const jellies = make(small ? 2 : 4, (i) => ({
    u: [0.08, 0.92, 0.2, 0.8][i], v: rand(0.2, 0.6), r: rand(15, 27), phase: rand(0, TAU),
    rgb: i % 2 ? "196,140,255" : "120,200,255",
  }));
  const schools: School[] = make(small ? 2 : 4, (i) => ({
    x: rand(0, window.innerWidth), y: [0.24, 0.42, 0.66, 0.33][i], dir: i % 2 ? 1 : -1,
    speed: rand(24, 46), scare: 0, color: ["#7fb7d6", "#f0b65a", "#5fa8c9", "#8ed1c4"][i],
    fish: make(small ? 8 : 15, () => ({ dx: rand(-85, 85), dy: rand(-32, 32), size: rand(4, 8), phase: rand(0, TAU) })),
  }));
  const snow = make(small ? 40 : 110, () => ({ u: Math.random(), v: Math.random(), z: rand(0.3, 1) }));

  let rings: Ring[] = [];
  let particles: Particle[] = [];

  const floorY = (x: number) => H - 52 - Math.sin(x * 0.006) * 12 - Math.sin(x * 0.017 + 2) * 5;
  const parallax = (depth: number) => pointer.sx * depth * 26;

  function layer(target: HTMLCanvasElement, height: number, scale: number, paint: (l: Ctx) => void) {
    target.width = W * scale;
    target.height = height * scale;
    const l = target.getContext("2d") as Ctx;
    l.setTransform(scale, 0, 0, scale, 0, (height - H) * scale); // bottom-aligned with the screen
    paint(l);
  }

  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, quality.current.resolution);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * scale;
    canvas.height = H * scale;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    shaft = c.createLinearGradient(0, 0, 0, H * 0.8);
    shaft.addColorStop(0, "rgba(170,235,255,1)");
    shaft.addColorStop(1, "rgba(170,235,255,0)");

    layer(backdrop, H, scale, (l) => {
      const water = l.createLinearGradient(0, 0, 0, H);
      water.addColorStop(0, "#12708c");
      water.addColorStop(0.3, "#0d4a78");
      water.addColorStop(0.7, "#092a57");
      water.addColorStop(1, "#04122c");
      l.fillStyle = water;
      l.fillRect(0, 0, W, H);
      hills(l, 10, 150, "rgba(12,62,104,0.55)");
      hills(l, 22, 92, "rgba(7,42,78,0.8)");
    });
    layer(seabed, SEABED, scale, (l) => {
      // Rocks go first so the sand buries their bases
      for (const r of rocks) {
        l.save();
        l.translate(r.u * W, floorY(r.u * W) + 8);
        drawRock(l, r.size, r.shape);
        l.restore();
      }
      const sand = l.createLinearGradient(0, H - 75, 0, H);
      sand.addColorStop(0, "#33586b");
      sand.addColorStop(0.35, "#1b3850");
      sand.addColorStop(1, "#081a30");
      l.fillStyle = sand;
      l.beginPath();
      l.moveTo(-30, H + 30);
      for (let x = -30; x <= W + 30; x += 18) l.lineTo(x, floorY(x));
      l.lineTo(W + 30, H + 30);
      l.fill();
    });

    if (still) {
      sub.x = W * 0.16;
      update(0);
      draw();
    }
  }

  const ping = (x: number, y: number, rgb: string, max = Math.max(W, H) * 0.6, speed = 420) =>
    rings.push({ x, y, r: 12, max, speed, rgb });

  function bubble(x: number, y: number, size = rand(1.5, 5), vx = 0, vy = rand(-60, -30)) {
    particles.push({ kind: "bubble", x, y, vx, vy, size, life: 0, max: rand(3, 7), spin: rand(0, TAU) });
  }

  function explode(x: number, y: number) {
    flash = 1;
    shake = 1;
    current = x < W / 2 ? 1 : -1;
    ping(x, y, "255,220,160", Math.max(W, H), 900);
    ping(x, y, RED, Math.max(W, H) * 0.7, 560);
    for (let i = 0; i < 90; i++) {
      const a = rand(0, TAU);
      const v = rand(60, 520);
      particles.push({ kind: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rand(8, 34), life: 0, max: rand(0.4, 1.3), spin: 0 });
    }
    for (let i = 0; i < 26; i++) {
      const a = rand(0, TAU);
      const v = rand(80, 340);
      particles.push({ kind: "debris", x: x + rand(-60, 60), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, size: rand(4, 15), life: 0, max: rand(2.5, 4.5), spin: rand(-6, 6) });
    }
    for (let i = 0; i < 80; i++) bubble(x + rand(-70, 70), y + rand(-30, 30), rand(2, 10), rand(-90, 90), rand(-170, -30));
    schools.forEach((s) => {
      s.scare = 1;
      s.dir = s.x < x ? -1 : 1;
    });
  }

  function handle(event: SceneEvent) {
    if (still) return;
    scanning = event === "scan";
    if (scanning) pingIn = 0;
    if (event === "rock") {
      ping(sub.x, sub.y, GREEN, Math.max(W, H) * 1.1, 620);
      sub.boost = 1;
    }
    if (event === "mine" && !strike) {
      if (!sub.alive) respawn();
      // Meet beside the form on wide screens so the hit is visible.
      const targetX = W > 1000 ? (sub.x < W / 2 ? (W - 640) / 4 : W - (W - 640) / 4) : clamp(sub.x, W * 0.25, W * 0.75);
      const mine = mines
        .filter((m) => m.state === "moored")
        .sort((a, b) => Math.abs(a.x - targetX) - Math.abs(b.x - targetX))[0];
      if (!mine) return;
      mine.state = "loose";
      strike = { mine, age: 0, fromX: mine.x, fromY: mine.y, targetX };
      ping(sub.x, sub.y, RED);
    }
  }

  function respawn() {
    sub.alive = true;
    sub.dir = Math.random() < 0.5 ? 1 : -1;
    sub.face = sub.dir;
    sub.x = sub.dir > 0 ? -220 : W + 220;
  }

  function update(dt: number) {
    t += dt;
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 2.5);
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 2.5);
    shake = Math.max(0, shake - dt * 1.1);
    flash = Math.max(0, flash - dt * 1.8);
    current *= Math.exp(-dt * 0.9);
    sub.boost = Math.max(0, sub.boost - dt * 0.4);

    // Submarine
    if (sub.alive) {
      let speed = sub.dir * (58 + sub.boost * 190);
      if (strike) {
        const gap = strike.targetX - sub.x;
        speed = clamp(gap * 2.6, -720, 720);
        if (Math.abs(gap) > 40) sub.dir = Math.sign(gap);
      } else if (sub.x > W + 130) sub.dir = -1;
      else if (sub.x < -130) sub.dir = 1;
      sub.vx += (speed - sub.vx) * Math.min(1, dt * (strike ? 6 : 1.4));
      sub.x += sub.vx * dt;
      sub.y = H * 0.5 + Math.sin(t * 0.45) * H * 0.06;
      sub.tilt = Math.cos(t * 0.45) * 0.07;
      sub.face += (sub.dir - sub.face) * Math.min(1, dt * 3);
      sub.alarm = strike ? 1 : 0;
      if (Math.random() < dt * (10 + Math.abs(sub.vx) * 0.09)) {
        bubble(sub.x - sub.dir * 112, sub.y + rand(-8, 8), rand(1.5, 5), -sub.vx * 0.3);
      }
      pingIn -= dt;
      if (pingIn <= 0) {
        pingIn = strike ? 0.28 : scanning ? 0.4 : 4.5;
        ping(sub.x + sub.dir * 100, sub.y, strike ? RED : CYAN);
      }
    } else {
      sub.away -= dt;
      if (sub.away <= 0) respawn();
    }

    // Mines
    for (const m of mines) {
      m.lock = Math.max(0, m.lock - dt * 0.7);
      if (m.state === "gone") {
        m.wait -= dt;
        if (m.wait <= 0) {
          m.state = "moored";
          m.grown = 0;
        }
      }
      if (m.state !== "loose") {
        const baseX = m.u * W;
        // A replacement mine rises from the seabed on its chain.
        m.grown = Math.min(1, m.grown + dt / 3);
        m.x = baseX + Math.sin(t * 0.7 + m.phase) * 9 + current * 45;
        m.y = floorY(baseX) - m.chain * m.grown + Math.sin(t * 1.1 + m.phase) * 5;
      }
    }
    if (strike) {
      strike.age += dt;
      const k = clamp(strike.age / 1.5, 0, 1);
      const ease = k * k * (3 - 2 * k);
      strike.mine.x = strike.fromX + (sub.x - strike.fromX) * ease;
      strike.mine.y = strike.fromY + (sub.y + 34 - strike.fromY) * ease;
      if (Math.random() < 0.7) bubble(strike.mine.x + rand(-9, 9), strike.mine.y + 18);
      if (k >= 1) {
        explode(sub.x, sub.y);
        strike.mine.state = "gone";
        strike.mine.wait = 5;
        strike = null;
        sub.alive = false;
        sub.away = 4.5;
        sub.alarm = 0;
      }
    }
    rocks.forEach((r) => (r.lock = Math.max(0, r.lock - dt * 0.7)));

    // Sonar rings light up whatever they sweep over
    for (const ring of rings) {
      const before = ring.r;
      ring.r += ring.speed * dt;
      const hit = (x: number, y: number) => {
        const d = Math.hypot(x - ring.x, y - ring.y);
        return d > before && d <= ring.r;
      };
      mines.forEach((m) => m.state === "moored" && hit(m.x, m.y) && (m.lock = 1));
      rocks.forEach((r) => hit(r.u * W, floorY(r.u * W)) && (r.lock = 1));
    }
    rings = rings.filter((r) => r.r < r.max);

    for (const s of schools) {
      s.scare = Math.max(0, s.scare - dt * 0.35);
      s.x += s.dir * (s.speed + s.scare * 420) * dt;
      if (s.x > W + 180) s.x = -180;
      if (s.x < -180) s.x = W + 180;
    }
    for (const p of snow) {
      p.v += dt * 0.012 * p.z;
      p.u += dt * (0.003 + current * 0.06) * p.z;
      if (p.v > 1) p.v = 0;
      p.u = (p.u + 1) % 1;
    }

    if (Math.random() < dt * 5) {
      const x = rand(0, W);
      bubble(x, floorY(x));
    }
    for (const p of particles) {
      p.life += dt;
      const drag = Math.exp(-dt * (p.kind === "bubble" ? 0.7 : 2));
      p.vx *= drag;
      if (p.kind === "bubble") p.vy += (-70 - p.size * 6 - p.vy) * dt * 1.5;
      else p.vy = p.vy * drag + (p.kind === "debris" ? 80 : -20) * dt;
      p.x += (p.vx + (p.kind === "bubble" ? Math.sin(t * 3 + p.spin) * 14 : 0)) * dt;
      p.y += p.vy * dt;
    }
    particles = particles.filter((p) => p.life < p.max && p.y > -20).slice(-420);
  }

  function hills(l: Ctx, offset: number, height: number, color: string) {
    l.fillStyle = color;
    l.beginPath();
    l.moveTo(0, H);
    for (let x = 0; x <= W + 24; x += 24) {
      const s = x * 0.004 + offset;
      l.lineTo(x, H - height - Math.sin(s) * 34 - Math.sin(s * 2.7) * 17 - Math.abs(Math.sin(s * 5.3)) * 11);
    }
    l.lineTo(W, H);
    l.fill();
  }

  function draw() {
    const { density } = quality.current;
    c.drawImage(backdrop, 0, 0, W, H);
    c.save();
    if (shake > 0) {
      const s = shake * shake * 16;
      c.translate(rand(-s, s), rand(-s, s));
    }

    // Light shafts
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 7; i++) {
      const x = ((i + 0.5) / 7) * W * 1.2 - W * 0.05 + Math.sin(t * 0.13 + i * 1.7) * 60 + parallax(0.4);
      const w = 34 + (i % 3) * 26;
      const a = 0.05 + 0.045 * Math.sin(t * 0.4 + i * 2.1);
      c.globalAlpha = Math.max(0, a * 1.7);
      c.fillStyle = shaft;
      c.beginPath();
      c.moveTo(x, -20);
      c.lineTo(x + w, -20);
      c.lineTo(x + w * 2.6 - 170, H * 0.8);
      c.lineTo(x - w - 190, H * 0.8);
      c.fill();
    }
    c.restore();

    for (const s of schools) {
      const depth = 0.5;
      for (const [i, f] of s.fish.entries()) {
        if (!isShown(i, density)) continue;
        c.save();
        c.globalAlpha = 0.75;
        c.translate(
          s.x + f.dx * (1 + s.scare) + parallax(depth),
          s.y * H + f.dy * (1 + s.scare) + Math.sin(t * 1.3 + f.phase) * 6
        );
        c.scale(s.dir, 1);
        drawFish(c, f.size, t * (1 + s.scare) + f.phase, s.color);
        c.restore();
      }
    }

    for (const [i, j] of jellies.entries()) {
      if (!isShown(i, density)) continue;
      c.save();
      c.translate(j.u * W + Math.sin(t * 0.2 + j.phase) * 45 + parallax(0.7), j.v * H + Math.sin(t * 0.35 + j.phase) * 45);
      c.rotate(Math.sin(t * 0.3 + j.phase) * 0.2);
      drawJellyfish(c, j.r, t + j.phase, j.rgb);
      c.restore();
    }

    c.fillStyle = "#cfefff";
    for (const [i, p] of snow.entries()) {
      if (!isShown(i, density)) continue;
      c.globalAlpha = 0.1 + p.z * 0.25;
      c.fillRect(p.u * W + parallax(p.z), p.v * H, p.z * 2, p.z * 2);
    }
    c.globalAlpha = 1;

    kelp.forEach((k, i) => !k.front && isShown(i, density) && kelpAt(k));

    if (sub.alive) {
      const scale = W < 700 ? 0.6 : 0.95;
      c.save();
      c.translate(sub.x, sub.y + pointer.sy * 8);
      c.scale(sub.face * scale, scale);
      c.rotate(sub.tilt);
      drawSubmarine(c, t, sub.alarm);
      c.restore();
    }

    for (const m of mines) {
      if (m.state === "gone") continue;
      if (m.state === "moored") {
        const bx = m.u * W;
        const by = floorY(bx);
        c.strokeStyle = "rgba(150,170,190,0.65)";
        c.lineWidth = 2.5;
        c.setLineDash([5, 4]);
        c.beginPath();
        c.moveTo(bx, by + 6);
        c.quadraticCurveTo(bx, (by + m.y) / 2, m.x, m.y + m.r);
        c.stroke();
        c.setLineDash([]);
      }
      c.save();
      c.translate(m.x, m.y);
      c.rotate(Math.sin(t * 0.8 + m.phase) * 0.14 + (m.state === "loose" ? t * 3 : 0));
      drawMine(c, m.r, t + m.phase, m.state === "loose" ? 1 : m.lock * 0.8);
      c.restore();
    }

    c.drawImage(seabed, 0, H - SEABED, W, SEABED);
    // Caustics rippling over the sand
    c.save();
    c.globalCompositeOperation = "lighter";
    c.lineWidth = 2;
    for (let row = 0; row < 3; row++) {
      c.strokeStyle = `rgba(140,225,255,${0.1 - row * 0.025})`;
      c.beginPath();
      for (let x = 0; x <= W; x += 14) {
        const y = floorY(x) + 9 + row * 13 + Math.sin(x * 0.045 + t * 1.2 + row * 2) * 4 * Math.sin(x * 0.011 - t * 0.4);
        if (x) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.stroke();
    }
    c.restore();

    for (const r of rocks) {
      if (r.lock <= 0) continue;
      const x = r.u * W;
      c.save();
      c.translate(x, floorY(x) + 8);
      drawRockOutline(c, r.size, r.shape, r.lock);
      c.restore();
    }
    kelp.forEach((k, i) => k.front && isShown(i, density) && kelpAt(k));

    for (const p of particles) {
      const left = 1 - p.life / p.max;
      if (p.kind === "bubble") {
        c.strokeStyle = `rgba(205,240,255,${0.7 * left})`;
        c.fillStyle = `rgba(160,220,255,${0.12 * left})`;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(p.x, p.y, p.size, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = `rgba(255,255,255,${0.8 * left})`;
        c.fillRect(p.x - p.size * 0.45, p.y - p.size * 0.45, p.size * 0.3, p.size * 0.3);
      } else if (p.kind === "spark") {
        glow(c, p.x, p.y, p.size * (0.6 + left), left > 0.6 ? "255,225,150" : left > 0.3 ? "255,130,50" : "190,50,40", left);
      } else {
        c.save();
        c.globalAlpha = Math.min(1, left * 2);
        c.translate(p.x, p.y);
        c.rotate(p.spin * p.life);
        c.fillStyle = "#58738d";
        c.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
        c.restore();
      }
    }

    for (const r of rings) {
      const a = (1 - r.r / r.max) ** 1.5;
      for (const [offset, k] of [[0, 0.75], [-9, 0.35], [-20, 0.15]]) {
        if (r.r + offset <= 0) continue;
        c.strokeStyle = `rgba(${r.rgb},${a * k})`;
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(r.x, r.y, r.r + offset, 0, TAU);
        c.stroke();
      }
    }
    for (const m of mines) if (m.lock > 0 && m.state === "moored") drawLock(c, m.x, m.y, m.r + 17, "MINE", RED, m.lock);
    for (const r of rocks) {
      if (r.lock > 0 && r.size > 34) drawLock(c, r.u * W, floorY(r.u * W) - r.size * 0.35, r.size + 8, "ROCK", GREEN, r.lock);
    }

    if (strike) {
      c.fillStyle = `rgba(190,20,20,${0.1 + 0.08 * Math.sin(t * 14)})`;
      c.fillRect(-30, -30, W + 60, H + 60);
    }
    if (flash > 0) {
      c.fillStyle = `rgba(255,236,205,${flash * flash * 0.7})`;
      c.fillRect(-30, -30, W + 60, H + 60);
    }
    c.restore();
  }

  function kelpAt(k: (typeof kelp)[number]) {
    const x = k.u * W;
    c.save();
    c.translate(x, floorY(x) + (k.front ? 18 : 4));
    drawKelp(c, k.h, t, k.phase, k.color, current);
    c.restore();
  }

  const onMove = (e: PointerEvent) => {
    pointer.x = -(e.clientX / W - 0.5) * 2;
    pointer.y = -(e.clientY / H - 0.5) * 2;
  };
  // Clicking open water sends out a ping.
  const onDown = (e: PointerEvent) => {
    const onUi = (e.target as Element).closest?.("a,button,input,textarea,[data-panel],[role=dialog],[role=tablist],.MuiPaper-root,.MuiBackdrop-root");
    if (!onUi) ping(e.clientX, e.clientY, CYAN, 520);
  };

  let frame = 0;
  let last = performance.now();
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const gap = now - last;
    if (gap < quality.current.frameGap) return;
    last = now;
    if (quality.frame(gap)) resize();
    update(Math.min(0.05, gap / 1000));
    draw();
  };

  window.addEventListener("resize", resize);
  resize();
  if (!still) {
    sub.x = W * 0.12;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    frame = requestAnimationFrame(loop);
  }

  return {
    handle,
    stop() {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    },
  };
}
