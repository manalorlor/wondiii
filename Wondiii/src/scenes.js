import { G, Node, mat, hex } from './engine.js';

const ease = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const outBack = t => 1 + 2.4*Math.pow(t-1,3) + 1.4*Math.pow(t-1,2);

const gold = mat('#f2d093', { metal: 0.72, rough: 0.25 });
const floor = mat('#000000', { shadowOnly: true });

/* ================= GIFT BOX ================= */
export function giftScene(R, state) {
  R.camera = { eye: [0, 3.5, 8.4], target: [0, 1.2, 0], fov: 0.62 };
  const paper = mat('#ee9fbe', { color2: '#ffe3b5', pattern: 2, rough: 0.38 });
  const lining = mat('#7d4f9e', { rough: 0.7 });
  const lidPaper = mat('#f4b3cd', { color2: '#ffe9c4', pattern: 2, rough: 0.34 });
  R.root.add({ mesh: G.lathe([[3.6,0],[0,0]]), mat: floor, p: [0,-0.12,0] });
  const gift = R.root.add({});
  const S = 2, H = 1.55, T = 0.09;
  gift.add({ mesh: G.roundedBox(S, T, S, 0.03), mat: lining, p: [0, T/2, 0] });
  const wall = G.roundedBox(S, H, T, 0.04), strap = G.roundedBox(0.34, H+0.012, 0.035, 0.012), inner = G.roundedBox(S-0.2, H-0.1, 0.02, 0.008);
  const hinges = [0,1,2,3].map(i => {
    const spin = gift.add({ r: [0, i*Math.PI/2, 0] });
    const hinge = spin.add({ p: [0, 0, S/2 - T/2] });
    hinge.add({ mesh: wall, mat: paper, p: [0, H/2, 0] });
    hinge.add({ mesh: inner, mat: lining, p: [0, H/2, -T/2 - 0.008] });
    hinge.add({ mesh: strap, mat: gold, p: [0, H/2, T/2 + 0.008] });
    return hinge;
  });
  const lid = gift.add({ p: [0, H + 0.14, 0] });
  lid.add({ mesh: G.roundedBox(S+0.22, 0.38, S+0.22, 0.07), mat: lidPaper });
  lid.add({ mesh: G.roundedBox(0.36, 0.4, S+0.25, 0.03), mat: gold });
  lid.add({ mesh: G.roundedBox(S+0.25, 0.4, 0.36, 0.03), mat: gold });
  const bow = lid.add({ p: [0, 0.2, 0], r: [0, -0.55, 0], s: [1.12, 1.12, 1.12] });
  const loop = G.torus(0.36, 0.1, 48, 12, 1.9), small = G.torus(0.25, 0.075, 40, 10, 1.9);
  for (const d of [-1, 1]) {
    bow.add({ mesh: loop, mat: gold, p: [d*0.47, 0.27, 0], r: [-0.3, 0, d*0.34], s: [1.2, 0.66, 1] });
    bow.add({ mesh: small, mat: gold, p: [d*0.27, 0.13, 0.2], r: [-1.0, 0, d*0.12], s: [1.1, 0.6, 1] });
    bow.add({ mesh: G.roundedBox(0.7, 0.045, 0.22, 0.02), mat: gold, p: [d*0.5, 0.045, 0.34], r: [0.06, d*-0.62, d*-0.05] });
  }
  bow.add({ mesh: G.sphere(0.18), mat: gold, p: [0, 0.14, 0.02], s: [1.1, 0.85, 1] });

  const core = gift.add({ mesh: G.heart(0.46), mat: mat('#ffd9e8', { emit: 1.25 }), p: [0, 0.6, 0], cast: false });
  core.visible = false;

  const orbit = [];
  const heartGeo = G.heart(0.13), orb = G.sphere(0.055, 12, 8);
  for (let i = 0; i < 10; i++) {
    const m = i % 2 ? mat(['#ffb8d2','#cdb4ff'][(i>>1)%2], { rough: 0.25, emit: 0.25 }) : gold;
    orbit.push({ n: R.root.add({ mesh: i % 2 ? heartGeo : orb, mat: m, cast: false }), a: i/10*Math.PI*2, r: 2 + (i%3)*0.24, y: 0.5 + (i*0.77)%2.5 });
  }
  const glow = { p: [0, 1.1, 0], w: 3.3, c: hex('#b77bff'), a: 0.22, soft: 1.8 };
  const beams = [0,1,2].map(i => ({ p: [0, 2.2, 0], w: 0.5 + i*0.55, h: 3.2 + i*0.3, c: hex(['#fff3d0','#ffc4df','#cdb0ff'][i]), a: 0, soft: 1.5 }));
  const twinkles = Array.from({ length: 18 }, (_, i) => ({ p: [0,0,0], w: 0.07, c: hex(i%2 ? '#ffe7b0' : '#ffd0ec'), a: 0.8, soft: 1.6, seed: i*1.618 }));
  R.sprites = [glow, ...beams, ...twinkles];

  let openedAt = null, yaw = 0.62;
  return (t, dt, pointer) => {
    if (state.opening && openedAt === null) openedAt = t;
    const o = openedAt === null ? 0 : t - openedAt;
    yaw += dt * 0.22 * (openedAt === null ? 1 : Math.max(0, 1 - o));
    const shake = o > 0 && o < 0.7 ? Math.sin(o*55) * 0.06 * (o/0.7) : 0;
    gift.r = [pointer.y*0.07, Math.sin(yaw*1.4)*0.42 + 0.5 + pointer.x*0.25, shake];
    gift.p = [0, 0.22 + Math.sin(t*1.5)*0.13 * clamp(1 - o*2), 0];
    const burst = clamp((o - 0.7)/1.1);
    const squash = o > 0 && o < 0.7 ? 1 - Math.sin(o/0.7*Math.PI)*0.07 : 1;
    gift.s = [2-squash, squash, 2-squash];
    lid.p = [-burst*0.7, H + 0.14 + outBack(clamp(burst*1.1))*2.7, -burst*1.5];
    lid.r = [-ease(burst)*1.1, ease(burst)*2.4, ease(burst)*0.5];
    hinges.forEach((h, i) => { h.r = [outBack(clamp((o - 0.82 - i*0.06)/0.8)) * 1.5, 0, 0]; });
    core.visible = burst > 0;
    core.p = [0, 0.6 + ease(clamp((o-0.8)/1.4))*1.35, 0];
    core.r = [0, t*2.2, 0];
    const cs = outBack(clamp((o-0.75)/0.9)); core.s = [cs,cs,cs];
    glow.a = 0.18 + Math.sin(t*2)*0.05 + burst*0.35; glow.w = 3.3 + burst*1.2;
    beams.forEach((b, i) => { b.a = burst * (0.55 - i*0.13) * clamp(1 - (o-2.4)/1.2); });
    R.point = { p: [0, 1 + burst, 0], c: [burst*2.2, burst*1.3, burst*1.5] };
    orbit.forEach((q, i) => {
      const a = q.a + t*0.28, spread = 1 + ease(burst)*1.5;
      q.n.p = [Math.cos(a)*q.r*spread, q.y + Math.sin(t*1.3 + i)*0.18 + burst*0.8, Math.sin(a)*q.r*spread];
      q.n.r = [0, t + i, Math.sin(t+i)*0.3];
    });
    twinkles.forEach((s) => {
      const a = s.seed*3 + t*0.15;
      s.p = [Math.cos(a)*(1.4 + (s.seed%1.2)), (s.seed*0.77 + t*0.12) % 3.6, Math.sin(a)*1.7];
      s.a = Math.pow(Math.abs(Math.sin(t*1.4 + s.seed*2)), 4)*0.9;
    });
  };
}

/* ================= CAKE ================= */
export function cakeScene(R, state) {
  R.camera = { eye: [0, 4.2, 8.7], target: [0, 1.9, 0], fov: 0.54 };
  R.root.add({ mesh: G.lathe([[3.6,0],[0,0]]), mat: floor, p: [0,0.005,0] });
  const cake = R.root.add({});
  // stand
  cake.add({ mesh: G.lathe([[0,0.01],[1.02,0.01],[1.04,0.07],[0.55,0.14],[0.28,0.3],[0.34,0.44],[0.9,0.49],[2.02,0.52],[2.08,0.57],[2.02,0.62],[0,0.62]], 72), mat: gold });
  const tiers = [
    { r: 1.65, h: 0.88, y: 0.62, body: '#f9e4d4', drip: '#eda6c3' },
    { r: 1.2, h: 0.78, y: 1.5, body: '#efadc9', drip: '#fff1e6' },
    { r: 0.8, h: 0.68, y: 2.28, body: '#c3a8ee', drip: '#fff3ea' },
  ];
  const pearl = G.sphere(0.058, 12, 9), pearlMat = mat('#fff4e6', { metal: 0.35, rough: 0.2 });
  tiers.forEach((q, i) => {
    cake.add({ mesh: G.tier(q.r, q.h), mat: mat(q.body, { rough: 0.62 }), p: [0, q.y, 0] });
    cake.add({ mesh: G.drips(q.r, [26,19,14][i], q.h*0.42), mat: mat(q.drip, { rough: 0.32 }), p: [0, q.y + q.h - 0.03, 0] });
    cake.add({ mesh: G.torus(q.r + 0.004, 0.035, 90, 8), mat: gold, p: [0, q.y + q.h*0.22, 0], r: [Math.PI/2,0,0] });
    const n = [52, 38, 26][i];
    for (let k = 0; k < n; k++) { const a = k/n*Math.PI*2; cake.add({ mesh: pearl, mat: pearlMat, p: [Math.cos(a)*(q.r+0.02), q.y+0.05, Math.sin(a)*(q.r+0.02)] }); }
  });
  // sugar flowers cascading down one side
  const petal = G.sphere(1, 14, 10), bud = G.sphere(0.055, 10, 8), leaf = mat('#b9c9a6', { rough: 0.6 });
  const flower = (x, y, z, size, color) => {
    const yawF = Math.atan2(x, z);
    const f = cake.add({ p: [x, y, z], r: [-0.65, yawF, 0], s: [size,size,size] });
    const m = mat(color, { rough: 0.45 });
    for (let k = 0; k < 6; k++) { const a = k/6*Math.PI*2; f.add({ mesh: petal, mat: m, p: [Math.cos(a)*0.13, Math.sin(a)*0.13, 0], r: [0,0,a], s: [0.14, 0.095, 0.045] }); }
    f.add({ mesh: bud, mat: gold, p: [0,0,0.06] });
    f.add({ mesh: petal, mat: leaf, p: [0.2,-0.17,-0.04], r: [0,0,-0.7], s: [0.17,0.07,0.025] });
  };
  const at = (a, r, y, s, c) => flower(Math.sin(a)*r, y, Math.cos(a)*r, s, c);
  at(0.5, 0.82, 2.98, 1.05, '#ffd9e6'); at(0.92, 0.85, 2.82, 0.75, '#fff0dc'); at(0.2, 1.08, 2.34, 0.8, '#d8c4ff');
  at(-0.12, 1.25, 2.2, 1.1, '#ffc1d8'); at(-0.45, 1.27, 1.9, 0.72, '#fff0dc'); at(-0.72, 1.7, 1.52, 1.15, '#ffd9e6');
  at(-1.02, 1.71, 1.22, 0.82, '#d8c4ff'); at(-0.45, 1.72, 1.42, 0.65, '#fff0dc'); at(2.7, 1.74, 0.78, 1.0, '#ffc1d8'); at(3.1, 1.25, 1.62, 0.85, '#fff0dc');
  // gold hearts around the base tier
  const heartGeo = G.heart(0.12);
  for (let k = 0; k < 10; k++) { const a = k/10*Math.PI*2 + 0.3; cake.add({ mesh: heartGeo, mat: gold, p: [Math.sin(a)*1.675, 1.11, Math.cos(a)*1.675], r: [0, a, 0] }); }

  // candles
  const stick = G.lathe([[0.058,0],[0.058,0.52],[0.045,0.535],[0,0.535]], 20), wick = G.lathe([[0.012,0],[0.008,0.09],[0,0.092]], 8);
  const flameGeo = G.lathe([[0,0],[0.045,0.015],[0.068,0.062],[0.06,0.11],[0.032,0.175],[0.012,0.225],[0,0.25]], 20);
  const spots = [[0,0], ...Array.from({length:6},(_,i)=>[Math.cos(i/6*Math.PI*2+0.2)*0.47, Math.sin(i/6*Math.PI*2+0.2)*0.47])];
  const candles = spots.map(([x,z], i) => {
    const y = 2.96, tall = i === 0 ? 1.18 : 1;
    cake.add({ mesh: stick, mat: mat(['#f08db4','#a98be6','#e5b569'][i%3], { color2: '#fff6ee', pattern: 1, rough: 0.35 }), p: [x,y,z], s: [1,tall,1] });
    const top = y + 0.535*tall;
    cake.add({ mesh: wick, mat: mat('#3a2233'), p: [x,top,z] });
    const outer = cake.add({ mesh: flameGeo, mat: mat('#ffae45', { emit: 1.25 }), p: [x, top+0.07, z], cast: false });
    const halo = { p: [0,0,0], w: 0.36, c: hex('#ffa24a'), a: 0.55, soft: 2.1 };
    const heart = { p: [0,0,0], w: 0.065, h: 0.11, c: hex('#fff6c8'), a: 0.95, soft: 0.8 };
    const smoke = Array.from({length:5},()=>({ p: [0,0,0], w: 0.1, c: hex('#c9bdd6'), a: 0, soft: 1.2, smoke: true }));
    const ember = { p: [0,0,0], w: 0.045, c: hex('#ff7a3a'), a: 0, soft: 1 };
    return { x, z, y: top + 0.07, outer, halo, heart, smoke, ember, lit: 1, outAt: null, seed: i*2.39 };
  });
  const aura = { p: [0, 3.6, 0], w: 1.15, c: hex('#ff9f6b'), a: 0.2, soft: 2 };
  const sky = Array.from({length: 46}, (_, i) => ({ p: [0,0,0], w: 0.05 + (i%4)*0.018, c: hex(['#ffe3a1','#ffc0da','#d7c2ff','#ffffff'][i%4]), a: 0, soft: 1.3, seed: i*0.6180339 % 1 }));
  R.sprites = [aura, ...candles.flatMap(c => [...c.smoke, c.halo, c.heart, c.ember]), ...sky];

  // floating decorations
  const floaters = [];
  const fh = G.heart(0.17), fo = G.sphere(0.085, 14, 10), ring = G.torus(0.13, 0.022, 30, 8);
  for (let i = 0; i < 12; i++) {
    const kind = i % 3;
    const m = kind === 0 ? mat(i%2 ? '#f39cc0' : '#b896f2', { rough: 0.22, emit: 0.12 }) : kind === 1 ? gold : pearlMat;
    floaters.push({ n: R.root.add({ mesh: [fh, ring, fo][kind], mat: m, cast: false }), a: i/12*Math.PI*2, r: 2.35 + (i%2)*0.32, y: 1 + (i*1.13)%2.9 });
  }

  let yaw = 0, wishAt = null, lastWish = false;
  return (t, dt, pointer) => {
    if (state.wished !== lastWish) {
      lastWish = state.wished;
      wishAt = state.wished ? t : null;
      candles.forEach((c, i) => { c.outAt = state.wished ? t + 0.7 + i*0.17 : null; });
    }
    if (!state.dragging) { state.spin += state.velocity; state.velocity *= Math.pow(0.04, dt); state.spin += dt*0.07*(state.calm ? 0 : 1); }
    yaw += (state.spin + pointer.x*0.55 - yaw) * Math.min(1, dt*7);
    cake.r = [pointer.y*0.035, yaw, 0];
    const wind = wishAt === null ? 0 : clamp((t-wishAt)/0.4) * clamp(1 - (t-wishAt-1.7)/0.8);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    let litSum = 0;
    candles.forEach((c) => {
      const since = c.outAt === null ? -1 : t - c.outAt;
      c.lit = since < 0 ? Math.min(1, c.lit + dt*2.5) : Math.max(0, c.lit - dt*7);
      litSum += c.lit;
      const flick = 1 + Math.sin(t*13 + c.seed)*0.07 + Math.sin(t*23 + c.seed*3)*0.05;
      const k = c.lit;
      c.outer.visible = k > 0.02;
      c.outer.s = [k*(1 - wind*0.2), k*flick*(1 - wind*0.3), k];
      // lean in world space, converted into the rotating cake's frame
      const lean = Math.sin(t*3.1 + c.seed)*0.05 + wind*(1.05 + Math.sin(t*40 + c.seed)*0.25);
      c.outer.r = [sy*-lean*1, 0, -cy*lean];
      const wx = c.x*cy + c.z*sy, wz = -c.x*sy + c.z*cy;
      c.halo.p = [wx + lean*0.1, c.y + 0.11, wz]; c.halo.a = 0.5*k*flick; c.halo.w = 0.34*flick;
      c.heart.p = [wx + lean*0.07, c.y + 0.07*flick, wz + 0.02]; c.heart.a = 0.95*k;
      c.ember.p = [wx, c.y - 0.01, wz]; c.ember.a = since > 0 ? clamp(1 - since/1.1) : 0;
      c.smoke.forEach((s, j) => {
        const age = since - j*0.28;
        const life = age > 0 && age < 2.2 ? age/2.2 : -1;
        s.a = life < 0 ? 0 : Math.sin(life*Math.PI)*0.28;
        s.p = [wx + Math.sin(life*5 + c.seed + j)*0.12*life + life*0.25, c.y + life*1.15, wz];
        s.w = 0.05 + Math.max(0, life)*0.22;
      });
    });
    const power = litSum / candles.length;
    aura.a = 0.2*power; R.point = { p: [0, 3.75, 0], c: [1.5*power, 0.82*power, 0.42*power] };
    sky.forEach((s, i) => {
      const age = wishAt === null ? -1 : t - wishAt - 1.1 - s.seed*1.6;
      const life = age > 0 && age < 3.2 ? age/3.2 : -1;
      s.a = life < 0 ? 0 : Math.sin(life*Math.PI)*0.95;
      const a = i*2.4 + life*2, rad = 0.25 + life*(0.5 + s.seed*1.7);
      s.p = [Math.cos(a)*rad, 3.5 + Math.max(0, life)*(1.2 + s.seed*1.1), Math.sin(a)*rad*0.6];
    });
    floaters.forEach((f, i) => {
      const a = f.a + t*0.13;
      f.n.p = [Math.cos(a)*f.r, f.y + Math.sin(t*0.9 + i)*0.2, Math.sin(a)*f.r*0.75 - 0.3];
      f.n.r = [Math.sin(t*0.6 + i)*0.4, t*0.7 + i, Math.sin(t*0.5 + i)*0.25];
    });
  };
}
