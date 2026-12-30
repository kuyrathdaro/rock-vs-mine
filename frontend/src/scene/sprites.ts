// Pure drawing helpers. Each one draws around the current origin.

export type Ctx = CanvasRenderingContext2D;

export const TAU = Math.PI * 2;
export const rand = (min: number, max: number) => min + Math.random() * (max - min);
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const SPRITE_SCALE = 1.5;
const sprites = new Map<string, HTMLCanvasElement>();

/**
 * Draws a picture once, then reuses it: copying an image is far cheaper than
 * rebuilding gradients on every frame. The picture spans -w..w by -h..h.
 */
function stamp(c: Ctx, key: string, w: number, h: number, paint: (c: Ctx) => void) {
  let image = sprites.get(key);
  if (!image) {
    image = document.createElement("canvas");
    image.width = Math.ceil(w * 2 * SPRITE_SCALE);
    image.height = Math.ceil(h * 2 * SPRITE_SCALE);
    const ic = image.getContext("2d") as Ctx;
    ic.scale(SPRITE_SCALE, SPRITE_SCALE);
    ic.translate(w, h);
    paint(ic);
    sprites.set(key, image);
  }
  c.drawImage(image, -w, -h, w * 2, h * 2);
}

const GLOW = 48;

/** Soft additive light. `rgb` is "r,g,b". */
export function glow(c: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  if (alpha <= 0.01 || r <= 0) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha *= Math.min(1, alpha);
  c.translate(x, y);
  c.scale(r / GLOW, r / GLOW);
  stamp(c, `glow ${rgb}`, GLOW, GLOW, (g) => {
    const light = g.createRadialGradient(0, 0, 0, 0, 0, GLOW);
    light.addColorStop(0, `rgba(${rgb},1)`);
    light.addColorStop(0.4, `rgba(${rgb},0.35)`);
    light.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = light;
    g.fillRect(-GLOW, -GLOW, GLOW * 2, GLOW * 2);
  });
  c.restore();
}

function paintBeam(c: Ctx) {
  const beam = c.createLinearGradient(100, 0, 430, 0);
  beam.addColorStop(0, "rgba(190,240,255,0.34)");
  beam.addColorStop(1, "rgba(190,240,255,0)");
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(98, 4);
  c.lineTo(430, -62);
  c.lineTo(430, 100);
  c.lineTo(98, 14);
  c.fill();
}

function paintSubmarineBody(c: Ctx) {
  // Tail fins
  const fin = c.createLinearGradient(0, -34, 0, 34);
  fin.addColorStop(0, "#64809c");
  fin.addColorStop(1, "#22344a");
  c.fillStyle = fin;
  c.beginPath();
  c.moveTo(-70, -10);
  c.lineTo(-100, -34);
  c.lineTo(-88, -34);
  c.lineTo(-42, -18);
  c.lineTo(-42, 18);
  c.lineTo(-88, 34);
  c.lineTo(-100, 34);
  c.lineTo(-70, 10);
  c.fill();

  // Conning tower and periscope
  c.strokeStyle = "#93a9bf";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(24, -44);
  c.lineTo(24, -64);
  c.lineTo(35, -64);
  c.stroke();
  c.fillStyle = "#4f6a85";
  c.beginPath();
  c.moveTo(-14, -24);
  c.lineTo(-4, -47);
  c.lineTo(32, -47);
  c.quadraticCurveTo(44, -44, 46, -24);
  c.fill();

  // Hull
  const hull = c.createLinearGradient(0, -32, 0, 32);
  hull.addColorStop(0, "#a9c3da");
  hull.addColorStop(0.35, "#5d7c99");
  hull.addColorStop(1, "#16263a");
  c.beginPath();
  c.moveTo(-102, 0);
  c.bezierCurveTo(-78, -30, -30, -32, 30, -32);
  c.bezierCurveTo(82, -32, 106, -16, 106, 2);
  c.bezierCurveTo(106, 20, 82, 32, 30, 32);
  c.bezierCurveTo(-30, 32, -78, 30, -102, 0);
  c.fillStyle = hull;
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = "rgba(245,180,60,0.9)";
  c.fillRect(-110, 13, 220, 4);
  c.strokeStyle = "rgba(10,25,45,0.35)";
  c.lineWidth = 1;
  for (const x of [-52, -8, 62]) {
    c.beginPath();
    c.moveTo(x, -34);
    c.quadraticCurveTo(x + 6, 0, x, 34);
    c.stroke();
  }
  c.restore();

  // Portholes
  for (const x of [-30, 10, 48]) {
    glow(c, x, -5, 20, "255,214,120", 0.5);
    c.fillStyle = "#ffe3a0";
    c.beginPath();
    c.arc(x, -5, 7, 0, TAU);
    c.fill();
    c.strokeStyle = "#2a3e54";
    c.lineWidth = 3;
    c.stroke();
  }
}

/** Submarine facing right, about 210px long. `alarm` goes from 0 to 1. */
export function drawSubmarine(c: Ctx, t: number, alarm: number) {
  c.save();
  c.globalCompositeOperation = "lighter";
  stamp(c, "beam", 430, 100, paintBeam);
  c.restore();

  // Propeller: a disc seen edge-on, so spinning blades just change height
  c.fillStyle = "#d6a645";
  for (let i = 0; i < 3; i++) {
    const h = Math.sin(t * 16 + (i * TAU) / 3) * 22;
    c.beginPath();
    c.ellipse(-109, h / 2, 3.5, Math.abs(h / 2) + 1, 0, 0, TAU);
    c.fill();
  }
  c.fillStyle = "#64748b";
  c.fillRect(-112, -4, 14, 8);

  stamp(c, "submarine", 115, 70, paintSubmarineBody);

  glow(c, 101, 8, 26, "200,245,255", 0.9);
  // Beacon: calm cyan, flashing red on alarm
  const blink = alarm > 0 ? 0.5 + 0.5 * Math.sin(t * 22) : Math.max(0, Math.sin(t * 3)) ** 6;
  glow(c, 6, -50, 18 + alarm * 40, alarm > 0 ? "255,60,60" : "120,230,255", blink);
}

const MINE = 24;

function paintMineBody(c: Ctx) {
  const r = MINE;
  c.fillStyle = "#5b6b80";
  for (let i = 0; i < 10; i++) {
    c.save();
    c.rotate((i * TAU) / 10);
    c.fillRect(-2.5, -r - 9, 5, 12);
    c.beginPath();
    c.arc(0, -r - 9, 4, 0, TAU);
    c.fill();
    c.restore();
  }
  const body = c.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.1, 0, 0, r);
  body.addColorStop(0, "#7d90a8");
  body.addColorStop(0.45, "#33435a");
  body.addColorStop(1, "#0c1526");
  c.fillStyle = body;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.strokeStyle = "rgba(5,12,24,0.6)";
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.26, 0, 0, TAU);
  c.stroke();
}

export function drawMine(c: Ctx, r: number, t: number, heat: number) {
  c.save();
  c.scale(r / MINE, r / MINE);
  stamp(c, "mine", 40, 40, paintMineBody);
  c.restore();

  const blink = Math.max(heat, Math.max(0, Math.sin(t * 2.6)) ** 8);
  glow(c, 0, 0, r * (1.4 + heat * 2), "255,60,50", 0.35 + blink * 0.65);
  c.fillStyle = blink > 0.4 ? "#ff7a6b" : "#8f2f2c";
  c.beginPath();
  c.arc(0, 0, r * 0.24, 0, TAU);
  c.fill();
}

const rockPoints = (size: number, shape: number[]) =>
  shape.map((m, i) => {
    const a = Math.PI + (i / (shape.length - 1)) * Math.PI;
    return [Math.cos(a) * size * m * 1.35, Math.sin(a) * size * m] as const;
  });

/** A boulder resting on y = 0. `shape` holds radius multipliers from left to right. */
export function drawRock(c: Ctx, size: number, shape: number[]) {
  const points = rockPoints(size, shape);
  const g = c.createLinearGradient(-size, -size, size * 0.6, size * 0.3);
  g.addColorStop(0, "#7c94a6");
  g.addColorStop(0.45, "#3d5266");
  g.addColorStop(1, "#111e30");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(points[0][0], 34);
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.lineTo(points[points.length - 1][0], 34);
  c.fill();

  // Shaded facets, meeting at a point inside the rock
  const cx = size * 0.12;
  const cy = -size * 0.42;
  points.slice(1).forEach(([x, y], i) => {
    const [px, py] = points[i];
    c.fillStyle = i < points.length / 2 - 1 ? "rgba(200,230,245,0.07)" : `rgba(3,10,22,${0.08 + i * 0.03})`;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(x, y);
    c.lineTo(cx, cy);
    c.fill();
  });
}

/** Lights up the edge of a rock the sonar just swept over. */
export function drawRockOutline(c: Ctx, size: number, shape: number[], lit: number) {
  c.strokeStyle = `rgba(110,255,200,${lit})`;
  c.lineWidth = 2;
  c.beginPath();
  rockPoints(size, shape).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

export function drawFish(c: Ctx, size: number, t: number, color: string) {
  const wag = Math.sin(t * 9) * size * 0.35;
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(0, 0, size, size * 0.42, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(-size * 0.8, 0);
  c.lineTo(-size * 1.6, -size * 0.45 + wag);
  c.lineTo(-size * 1.6, size * 0.45 + wag);
  c.fill();
}

const BELL = 28;

export function drawJellyfish(c: Ctx, r: number, t: number, rgb: string) {
  const pulse = Math.sin(t * 1.8);
  const w = r * (1 + pulse * 0.12);
  const h = r * (0.9 - pulse * 0.12);
  glow(c, 0, 0, r * 3.2, rgb, 0.3);
  c.strokeStyle = `rgba(${rgb},0.45)`;
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = -3; i <= 3; i++) {
    c.moveTo((i / 3.5) * w, 0);
    for (let s = 1; s <= 7; s++) {
      c.lineTo((i / 3.5) * w * 0.9 + Math.sin(t * 2 + s * 0.7 + i) * s * 1.5, s * r * 0.42);
    }
  }
  c.stroke();
  c.save();
  c.scale(w / BELL, h / BELL);
  stamp(c, `bell ${rgb}`, BELL, BELL, (b) => {
    const g = b.createRadialGradient(0, -BELL * 0.5, 0, 0, 0, BELL * 1.1);
    g.addColorStop(0, "rgba(255,255,255,0.75)");
    g.addColorStop(0.4, `rgba(${rgb},0.55)`);
    g.addColorStop(1, `rgba(${rgb},0.12)`);
    b.fillStyle = g;
    b.beginPath();
    b.arc(0, 0, BELL, Math.PI, TAU);
    b.quadraticCurveTo(0, BELL * 0.35, -BELL, 0);
    b.fill();
  });
  c.restore();
}

/** A swaying blade of kelp growing up from y = 0. */
export function drawKelp(c: Ctx, height: number, t: number, phase: number, color: string, push: number) {
  const steps = 9;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    pts.push([(Math.sin(t * 0.9 + phase + k * 2.4) * 15 + push * 55) * k * k, -height * k]);
  }
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineCap = "round";
  c.lineWidth = 3.5;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  c.beginPath();
  for (let i = 1; i <= steps; i++) {
    const [x, y] = pts[i];
    const side = i % 2 ? 1 : -1;
    const tilt = side * -0.7;
    const cx = x + side * 7;
    c.moveTo(cx + Math.cos(tilt) * 10, y - 3 + Math.sin(tilt) * 10);
    c.ellipse(cx, y - 3, 10, 3.6, tilt, 0, TAU);
  }
  c.fill();
}

/** Corner brackets and a label around something the sonar just found. */
export function drawLock(c: Ctx, x: number, y: number, r: number, label: string, rgb: string, alpha: number) {
  const s = r + (1 - alpha) * 10;
  c.save();
  c.translate(x, y);
  c.strokeStyle = `rgba(${rgb},${alpha})`;
  c.lineWidth = 2;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    c.beginPath();
    c.moveTo(sx * s, sy * (s - 10));
    c.lineTo(sx * s, sy * s);
    c.lineTo(sx * (s - 10), sy * s);
    c.stroke();
  }
  c.fillStyle = `rgba(${rgb},${alpha})`;
  c.font = "600 11px ui-monospace, Menlo, monospace";
  c.textAlign = "center";
  c.fillText(label, 0, -s - 7);
  c.restore();
}
