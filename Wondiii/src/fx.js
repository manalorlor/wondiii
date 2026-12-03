// Full-screen burst particles (confetti, hearts, sparkles), plus the night-sky finale.
export const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const COLORS = ['#ffb3cf', '#d6c0ff', '#f2d59b', '#fff6ea', '#a983e8', '#ff8fb8'];

export function fit(canvas, max = 1.6) {
  const d = Math.min(window.devicePixelRatio || 1, max), w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h];
}
function heartPath(g, s) {
  g.beginPath(); g.moveTo(0, s * 0.35);
  g.bezierCurveTo(-s, -s * 0.35, -s * 0.45, -s, 0, -s * 0.4);
  g.bezierCurveTo(s * 0.45, -s, s, -s * 0.35, 0, s * 0.35 + s * 0.35); g.fill();
}
function starPath(g, s) {
  g.beginPath(); g.moveTo(0, -s);
  g.quadraticCurveTo(0, 0, s, 0); g.quadraticCurveTo(0, 0, 0, s); g.quadraticCurveTo(0, 0, -s, 0); g.quadraticCurveTo(0, 0, 0, -s); g.fill();
}
let canvasEl = null, parts = [], raf = 0, last = 0;
export const setBurstCanvas = el => { canvasEl = el; if (!el) { cancelAnimationFrame(raf); raf = 0; parts = []; } };
export function burst(x, y, amount = 160, power = 1) {
  if (!canvasEl) return;
  const n = Math.round(amount * (reduced() ? 0.2 : window.innerWidth < 700 ? 0.6 : 1));
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(80, 720) * power, type = pick(['confetti', 'confetti', 'heart', 'star', 'dot']);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rnd(150, 420) * power, type, c: pick(COLORS), s: rnd(4, 11), rot: rnd(0, 6), spin: rnd(-7, 7), life: rnd(1.8, 3.8), age: 0 });
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
}
function step(now) {
  const dt = Math.min(0.04, (now - last) / 1000); last = now;
  const [g, w, h] = fit(canvasEl); g.clearRect(0, 0, w, h);
  parts = parts.filter(p => (p.age += dt) < p.life && p.y < h + 40);
  for (const p of parts) {
    const drag = Math.pow(0.16, dt);
    p.vx *= drag; p.vy = p.vy * drag + (p.type === 'heart' ? 110 : 330) * dt;
    p.x += p.vx * dt + Math.sin(p.age * 5 + p.rot) * 0.5; p.y += p.vy * dt; p.rot += p.spin * dt;
    g.save(); g.translate(p.x, p.y); g.globalAlpha = Math.min(1, (p.life - p.age) * 1.4); g.fillStyle = p.c;
    if (p.type === 'confetti') { g.rotate(p.rot); g.scale(1, Math.cos(p.age * 9 + p.rot)); g.fillRect(-p.s / 2, -p.s * 0.8, p.s, p.s * 1.6); }
    else if (p.type === 'heart') { g.rotate(Math.sin(p.rot) * 0.4); g.shadowColor = p.c; g.shadowBlur = 10; heartPath(g, p.s * 1.2); }
    else if (p.type === 'star') { g.rotate(p.rot * 0.3); g.shadowColor = '#fff2c4'; g.shadowBlur = 12; g.fillStyle = '#fff2c9'; starPath(g, p.s * (0.9 + 0.5 * Math.sin(p.age * 14 + p.rot))); }
    else { g.shadowColor = p.c; g.shadowBlur = 14; g.beginPath(); g.arc(0, 0, p.s * 0.35, 0, 7); g.fill(); }
    g.restore();
  }
  if (parts.length) raf = requestAnimationFrame(step); else { g.clearRect(0, 0, w, h); raf = 0; }
}

/* ---------- finale sky ---------- */
function glowSprite(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.3, `rgba(${rgb},.35)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
}
export function startSky(canvas, { onFirework, pointer }) {
  const small = window.innerWidth < 700, calm = reduced();
  const lanternGlow = glowSprite('255,170,90');
  const stars = Array.from({ length: small ? 140 : 300 }, () => ({ x: Math.random(), y: Math.random(), z: rnd(0.2, 1), p: rnd(0, 7) }));
  const newLantern = (initial) => ({ x: Math.random(), y: initial ? rnd(0.05, 1.2) : rnd(1.1, 1.4), z: rnd(0.3, 1), p: rnd(0, 7) });
  const lanterns = Array.from({ length: small ? 11 : 20 }, () => newLantern(true)).sort((a, b) => a.z - b.z);
  const hearts = Array.from({ length: small ? 10 : 18 }, () => ({ x: Math.random(), y: Math.random(), z: rnd(0.3, 1), p: rnd(0, 7), c: pick(['#ff9cc2', '#cfb0ff', '#ffd6e4']) }));
  let rockets = [], sparks = [], raf, prev = performance.now(), wait = 0.4, t = 0;
  const launch = (x, y, w, h) => rockets.push({ x: x ?? rnd(0.12, 0.88) * w, y: h, ty: y ?? rnd(0.08, 0.42) * h, c: pick(['#ffb3d1', '#d9c2ff', '#ffe0a3', '#ffffff', '#ff8fc0']) });
  const explode = (r) => {
    const n = small ? 54 : 100, heartShape = Math.random() < 0.28, speed = rnd(110, 210) * (small ? 0.75 : 1);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2; let vx, vy;
      if (heartShape) { vx = Math.pow(Math.sin(a), 3) * speed; vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * speed; }
      else { const v = speed * (i % 3 ? rnd(0.75, 1) : rnd(0.3, 0.55)); vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
      sparks.push({ x: r.x, y: r.y, px: r.x, py: r.y, vx, vy, c: r.c, age: 0, life: rnd(1.2, 2.1) });
    }
    onFirework?.();
  };
  const frame = (now) => {
    const dt = Math.min(0.04, (now - prev) / 1000); prev = now; t += dt;
    const [g, w, h] = fit(canvas); g.clearRect(0, 0, w, h);
    const px = pointer.x, py = pointer.y;
    g.fillStyle = '#fff6e8';
    for (const s of stars) { g.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(t * s.z * 1.3 + s.p))) * s.z; const r = s.z * 1.5; g.fillRect(s.x * w - px * s.z * 14, s.y * h * 0.92 - py * s.z * 10, r, r); }
    g.globalAlpha = 1;
    wait -= dt; if (wait <= 0 && !calm) { launch(undefined, undefined, w, h); if (Math.random() < 0.3) launch(undefined, undefined, w, h); wait = rnd(0.9, 1.9); }
    g.globalCompositeOperation = 'lighter';
    rockets = rockets.filter(r => { r.y -= h * 0.85 * dt; g.fillStyle = r.c; g.globalAlpha = 0.9; g.fillRect(r.x - 1, r.y, 2, 12); if (r.y <= r.ty) { explode(r); return false; } return true; });
    sparks = sparks.filter(s => (s.age += dt) < s.life);
    g.lineWidth = 1.8; g.lineCap = 'round';
    for (const s of sparks) {
      s.px = s.x; s.py = s.y; const d = Math.pow(0.22, dt); s.vx *= d; s.vy = s.vy * d + 52 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      g.globalAlpha = Math.max(0, 1 - s.age / s.life); g.strokeStyle = s.c;
      g.beginPath(); g.moveTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06); g.lineTo(s.x, s.y); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    for (const l of lanterns) {
      if (!calm) l.y -= dt * 0.028 * l.z; if (l.y < -0.15) Object.assign(l, newLantern(false), { z: l.z });
      const s = (small ? 24 : 34) * l.z, x = l.x * w + Math.sin(t * 0.4 + l.p) * 20 * l.z - px * l.z * 36, y = l.y * h - py * l.z * 22;
      g.globalAlpha = 0.4 + l.z * 0.35; g.drawImage(lanternGlow, x - s * 2.2, y - s * 2.2, s * 4.4, s * 4.4);
      g.globalAlpha = 0.55 + l.z * 0.45; g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.7 + l.p) * 0.07);
      const gr = g.createLinearGradient(0, -s * 0.7, 0, s * 0.7); gr.addColorStop(0, '#c9566f'); gr.addColorStop(0.55, '#ff9f5e'); gr.addColorStop(1, '#ffe6a6');
      g.fillStyle = gr; g.beginPath(); g.moveTo(-s * 0.34, -s * 0.66); g.quadraticCurveTo(0, -s * 0.82, s * 0.34, -s * 0.66); g.quadraticCurveTo(s * 0.62, 0, s * 0.3, s * 0.58); g.lineTo(-s * 0.3, s * 0.58); g.quadraticCurveTo(-s * 0.62, 0, -s * 0.34, -s * 0.66); g.fill();
      g.fillStyle = '#fff4cc'; g.fillRect(-s * 0.18, s * 0.56, s * 0.36, s * 0.07); g.restore();
    }
    for (const q of hearts) {
      if (!calm) q.y -= dt * 0.04 * q.z; if (q.y < -0.05) { q.y = 1.05; q.x = Math.random(); }
      g.save(); g.translate(q.x * w + Math.sin(t + q.p) * 14 - px * q.z * 26, q.y * h); g.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.9 + q.p));
      g.fillStyle = q.c; g.shadowColor = q.c; g.shadowBlur = 18; heartPath(g, 6 + q.z * 8); g.restore();
    }
    g.globalAlpha = 1; raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return {
    stop: () => cancelAnimationFrame(raf),
    launch: (x, y) => launch(x, y, canvas.clientWidth, canvas.clientHeight),
  };
}
