import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Renderer } from './engine.js';
import { giftScene, cakeScene } from './scenes.js';
import { sound } from './audio.js';
import { burst, setBurstCanvas, startSky, reduced } from './fx.js';
import { Music, Bell, Speaker, Muted, Left, Right, Pause, Play, Down, Star, Ico, Heading } from './icons.jsx';
import Gallery from './gallery.jsx';
import Moments from './moments.jsx';
import { NAME, BIRTHDAY, DATE_LABEL, LETTER, QUALITIES, WISHES } from './config.js';

function useInView(ref, threshold = 0.3) {
  const [v, setV] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) { setV(true); return; }
    const o = new IntersectionObserver(([e]) => setV(e.isIntersecting), { threshold });
    o.observe(ref.current); return () => o.disconnect();
  }, []);
  return v;
}
// Gentle entrance that never hides content from anyone: only transforms and a soft fade once seen.
function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useRef(null); const seen = useRef(false);
  const v = useInView(ref, 0.12); if (v) seen.current = true;
  return <Tag ref={ref} className={`reveal ${seen.current ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}

/* ---------- 3D stage with CSS fallback ---------- */
function Stage({ scene, state, fallback, label, drag = false, className }) {
  const canvas = useRef(null); const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = canvas.current; const forced = location.hash === '#no3d';
    const R = forced ? null : Renderer.create(el);
    if (!R) { setFailed(true); return; }
    let update;
    try { update = scene(R, state); } catch (e) { console.warn(e); setFailed(true); return; }
    const pointer = { x: 0, y: 0 }, target = { x: 0, y: 0 };
    const move = e => { if (e.pointerType === 'touch') return; target.x = (e.clientX / innerWidth - 0.5) * 1; target.y = (e.clientY / innerHeight - 0.5) * 1; };
    let last = null;
    const down = e => { if (!drag) return; last = e.clientX; state.dragging = true; state.velocity = 0; el.setPointerCapture?.(e.pointerId); };
    const dragMove = e => { if (last === null) return; const d = (e.clientX - last) * 0.011; last = e.clientX; state.spin += d; state.velocity = d * 0.5; };
    const up = () => { last = null; state.dragging = false; };
    const lost = e => { e.preventDefault(); setFailed(true); };
    addEventListener('pointermove', move); el.addEventListener('pointerdown', down); el.addEventListener('pointermove', dragMove);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('webglcontextlost', lost);
    let raf = 0, visible = true, t = 0, prev = null;
    const calm = reduced(); state.calm = calm;
    const loop = now => {
      const dt = prev === null ? 0.016 : Math.min(0.05, (now - prev) / 1000); prev = now; t += dt;
      pointer.x += (target.x - pointer.x) * 0.06; pointer.y += (target.y - pointer.y) * 0.06;
      update(t, dt, pointer); R.render(); raf = requestAnimationFrame(loop);
    };
    const run = () => { if (visible && !raf) { prev = null; raf = requestAnimationFrame(loop); } else if (!visible) { cancelAnimationFrame(raf); raf = 0; } };
    const io = window.IntersectionObserver ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }) : null;
    io?.observe(el); run();
    return () => {
      cancelAnimationFrame(raf); io?.disconnect(); removeEventListener('pointermove', move);
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', dragMove); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('webglcontextlost', lost);
    };
  }, []);
  const key = e => { if (!drag) return; if (e.key === 'ArrowLeft') state.velocity -= 0.05; if (e.key === 'ArrowRight') state.velocity += 0.05; };
  return (
    <div className={`stage ${className}`}>
      {failed ? fallback : <canvas ref={canvas} className={drag ? 'grab' : ''} role="img" aria-label={label} tabIndex={drag ? 0 : -1} onKeyDown={key} />}
    </div>
  );
}
const FlatGift = ({ open }) => (
  <div className={`flat-gift ${open ? 'open' : ''}`} role="img" aria-label="A wrapped birthday gift"><div className="fg-glow" /><div className="fg-lid"><i /><b /></div><div className="fg-box"><i /></div></div>
);
const FlatCake = ({ wished }) => (
  <div className={`flat-cake ${wished ? 'wished' : ''}`} role="img" aria-label="A three tier birthday cake">
    <div className="fc-candles">{[0,1,2,3,4].map(i => <span key={i} style={{ '--i': i }}><i /></span>)}</div>
    <div className="fc-tier t3" /><div className="fc-tier t2" /><div className="fc-tier t1" /><div className="fc-stand" />
  </div>
);

/* ---------- sections ---------- */
function Intro({ onOpened }) {
  const [phase, setPhase] = useState(0); const [opening, setOpening] = useState(false);
  const state = useRef({ opening: false, spin: 0, velocity: 0 }).current;
  const timers = useRef([]);
  useEffect(() => { const a = setTimeout(() => setPhase(1), reduced() ? 300 : 2300); return () => { clearTimeout(a); timers.current.forEach(clearTimeout); }; }, []);
  const open = () => {
    if (opening) return; setOpening(true); setPhase(1); state.opening = true;
    sound.start(); sound.play('open');
    const at = (ms, fn) => timers.current.push(setTimeout(fn, ms));
    const pop = (k, n, p) => burst(innerWidth * k, innerHeight * 0.55, n, p);
    at(820, () => pop(0.5, 240, 1.15)); at(1350, () => { pop(0.2, 70, 0.8); pop(0.8, 70, 0.8); }); at(1800, () => { pop(0.5, 100, 0.9); sound.play('celebrate'); });
    at(3300, onOpened);
  };
  return (
    <section className={`intro ${opening ? 'opening' : ''}`} aria-label="Your birthday gift">
      <div className="intro-copy">
        <p className="whisper">Someone Special Deserves Something Special…</p>
        <h1 className={`intro-title ${phase ? 'show' : ''}`}><span>Happy Birthday,</span> <span className="foil">{NAME}!</span> <span className="emo"><Ico n="cake" /><Ico n="sparkles" /></span></h1>
      </div>
      <div className="rays" aria-hidden="true" />
      <Stage className="gift-stage" scene={giftScene} state={state} fallback={<FlatGift open={opening} />} label="A floating pink gift box tied with a gold ribbon" />
      <div className="intro-actions">
        <button className="btn primary pulse" onClick={open} disabled={opening}>{opening ? 'Opening your surprise…' : <>Open Your Birthday Surprise <Ico n="gift" /></>}</button>
        <p className="hint">Best with sound on. You can mute it at any time.</p>
      </div>
      <div className="flash" />
    </section>
  );
}

function Hero() {
  const [wished, setWished] = useState(false); const [showMsg, setShowMsg] = useState(false);
  const state = useRef({ wished: false, spin: -0.2, velocity: 0 }).current;
  const timer = useRef(0); useEffect(() => () => clearTimeout(timer.current), []);
  const wish = (e) => {
    const next = !wished; setWished(next); state.wished = next; clearTimeout(timer.current);
    if (next) {
      sound.play('blow'); const r = e.currentTarget.getBoundingClientRect();
      timer.current = setTimeout(() => { setShowMsg(true); sound.play('celebrate'); burst(r.left + r.width / 2, r.top, 90, 0.8); }, 2000);
    } else { setShowMsg(false); sound.play('sparkle'); }
  };
  return (
    <section id="cake" className={`hero ${wished ? 'dim' : ''}`}>
      <div className="bokeh" aria-hidden="true">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ left: `${(k * 47.3) % 96}%`, top: `${(k * 29.9) % 90}%`, '--s': `${22 + (k % 5) * 18}px`, '--d': `${-k * 1.3}s` }} />)}</div>
      <header className="hero-copy">
        <h2 className="script huge">Happy Birthday, <span className="foil">{NAME}</span> <Ico n="heart" fill className="beat" /></h2>
        <p className="lede">Today is all about celebrating the beautiful soul that you are.</p>
      </header>
      <Stage className="cake-stage" drag scene={cakeScene} state={state} fallback={<FlatCake wished={wished} />} label="A three tier birthday cake with lit candles. Drag or use arrow keys to turn it." />
      <p className="hint">Drag the cake to turn it</p>
      <div className="wish-area">
        <p className={`wish-msg script ${showMsg ? 'show' : ''}`} aria-live="polite">{showMsg ? 'May every beautiful wish in your heart find its way to you.' : ''}</p>
        <button className="btn primary" onClick={wish}>{wished ? <>Light the candles again <Ico n="flame" /></> : <>Make a Wish <Ico n="wand" /></>}</button>
      </div>
      <a className="scroll-cue" href="#letter" onClick={e => { e.preventDefault(); go('letter'); }}>Your letter is waiting <Down /></a>
    </section>
  );
}

// "{heart}" in the letter text becomes an icon, and types in like a single character.
const chars = LETTER.map(p => p.split(/(\{\w+\})/).flatMap(t => /^\{\w+\}$/.test(t) ? [{ icon: t.slice(1, -1) }] : Array.from(t)));
const show = list => list.map((c, k) => typeof c === 'string' ? c : <Ico key={k} n={c.icon} fill={c.icon === 'heart'} />);
const TOTAL = chars.reduce((n, p) => n + p.length, 0);
function Letter() {
  const ref = useRef(null); const inView = useInView(ref, 0.25);
  const [n, setN] = useState(reduced() ? TOTAL : 0); const [started, setStarted] = useState(false);
  useEffect(() => { if (inView) setStarted(true); }, [inView]);
  useEffect(() => {
    if (!started || !inView || n >= TOTAL) return;
    const id = setInterval(() => setN(v => Math.min(TOTAL, v + 2)), 52); return () => clearInterval(id);
  }, [started, inView, n >= TOTAL]);
  let left = n;
  return (
    <section id="letter" className="letter-sec">
      <Reveal><Heading icon="mail">A Little Message For You</Heading></Reveal>
      <div className={`letter-wrap ${started ? 'open' : ''}`} ref={ref}>
        <article className="letter">
          <div className="seal" aria-hidden="true">W·G</div>
          {[0, 1, 2, 3].map(k => <span key={k} className={`corner c${k}`} aria-hidden="true"><Ico n="flower" /></span>)}
          <div className="sr">{LETTER.map((p, i) => <p key={i}>{p.replace(/ ?\{\w+\}/g, '')}</p>)}</div>
          <div aria-hidden="true">
            {chars.map((p, i) => {
              const take = Math.max(0, Math.min(p.length, left)); left -= p.length;
              const kind = i === 0 ? 'salute script' : i === chars.length - 1 ? 'signature script' : i === chars.length - 2 ? 'love script' : i === chars.length - 3 ? 'sign' : '';
              return <p key={i} className={kind}>
                <span>{show(p.slice(0, take))}</span>{take > 0 && take < p.length && <i className="caret" />}<span className="ghost">{show(p.slice(take))}</span></p>;
            })}
          </div>
        </article>
      </div>
      <button className="btn quiet" onClick={() => { sound.play('tap'); setStarted(true); setN(n >= TOTAL ? 0 : TOTAL); }}>{n >= TOTAL ? 'Read it again, slowly' : 'Show the whole letter'}</button>
    </section>
  );
}

function Card({ q, i }) {
  const [on, setOn] = useState(false); const ref = useRef(null);
  const tilt = e => {
    if (e.pointerType === 'touch') return;
    const r = ref.current.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--rx', `${-y * 16}deg`); ref.current.style.setProperty('--ry', `${x * 18}deg`);
    ref.current.style.setProperty('--gx', `${(x + 0.5) * 100}%`); ref.current.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  };
  const reset = () => { ref.current.style.setProperty('--rx', '0deg'); ref.current.style.setProperty('--ry', '0deg'); };
  return (
    <Reveal delay={(i % 3) * 110} className="card-slot">
      <button ref={ref} className={`card ${on ? 'on' : ''}`} style={{ '--hue': q.hue, '--d': `${i * -0.8}s` }} aria-pressed={on}
        onPointerMove={tilt} onPointerLeave={reset}
        onClick={e => { const next = !on; setOn(next); sound.play(next ? 'sparkle' : 'tap'); if (next) { const r = e.currentTarget.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 80, 28, 0.45); } }}>
        <span className="orb" aria-hidden="true"><span className="ring" /><span className="ring two" /><span className="face"><Ico n={q.icon} /></span></span>
        <span className="card-title">{q.title}</span>
        <span className="card-note">{q.note}</span>
        <span className="card-hint" aria-hidden="true">Tap to read</span>
      </button>
    </Reveal>
  );
}
const Cards = () => (
  <section id="special" className="cards-sec">
    <Reveal><Heading icon="sparkles">Things That Make You Special</Heading></Reveal>
    <div className="cards">{QUALITIES.map((q, i) => <Card key={q.title} q={q} i={i} />)}</div>
  </section>
);

const SKY = [[9,70],[24,28],[41,58],[57,18],[75,48],[91,14]];
function Wishes() {
  const ref = useRef(null); const inView = useInView(ref, 0.45);
  const [i, setI] = useState(0); const [playing, setPlaying] = useState(true); const [max, setMax] = useState(0);
  useEffect(() => {
    if (!inView || !playing) return;
    const id = setTimeout(() => setI(v => (v + 1) % WISHES.length), 4600); return () => clearTimeout(id);
  }, [i, inView, playing]);
  useEffect(() => { setMax(m => Math.max(m, i)); }, [i]);
  const to = k => { setI((k + WISHES.length) % WISHES.length); sound.play('sparkle'); };
  return (
    <section id="wishes" className="wishes-sec" ref={ref}>
      <div className="starfield" aria-hidden="true">{Array.from({ length: 34 }, (_, k) => <span key={k} style={{ left: `${(k * 61.8) % 100}%`, top: `${(k * 37.3) % 100}%`, '--s': `${6 + (k % 5) * 4}px`, '--d': `${-(k % 9)}s` }}><Star size="100%" /></span>)}</div>
      <Reveal><Heading icon="star">My Wishes For You</Heading></Reveal>
      <div className="constellation">
        <svg viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
          {SKY.slice(1).map(([x, y], k) => <line key={k} x1={SKY[k][0]} y1={SKY[k][1]} x2={x} y2={y} className={k < max ? 'lit' : ''} vectorEffect="non-scaling-stroke" />)}
        </svg>
        {SKY.map(([x, y], k) => <button key={k} className={`node ${k === i ? 'now' : ''} ${k <= max ? 'lit' : ''}`} style={{ left: `${x}%`, top: `${y / 80 * 100}%` }} onClick={() => to(k)} aria-label={`Show wish ${k + 1}`}><Star size={k === i ? 30 : 18} /></button>)}
      </div>
      <div className="wish-stage" aria-live={playing ? 'off' : 'polite'}>
        {WISHES.map((w, k) => <p key={w} className={`wish-line script ${k === i ? 'show' : ''}`} aria-hidden={k !== i}>{w}</p>)}
      </div>
      <div className="wish-controls">
        <button className="round" onClick={() => to(i - 1)} aria-label="Previous wish"><Left /></button>
        <button className="round" onClick={() => { setPlaying(!playing); sound.play('tap'); }} aria-label={playing ? 'Pause wishes' : 'Play wishes'}>{playing ? <Pause /> : <Play />}</button>
        <button className="round" onClick={() => to(i + 1)} aria-label="Next wish"><Right /></button>
      </div>
    </section>
  );
}

// No countdown: on or before the birthday it says "Today is the day", and afterwards it says the good wishes are still hers.
export const afterBirthday = now => now >= new Date(BIRTHDAY.year, BIRTHDAY.month, BIRTHDAY.day + 1);
function DateSection() {
  const after = afterBirthday(new Date());
  return (
    <section id="date" className="date-sec">
      <Reveal className="date-medal">
        <div className="halo" aria-hidden="true" />
        <p className="date-over">The day the world got {NAME}</p>
        <h2 className="date-big script foil-dark">{DATE_LABEL}</h2>
        <p className="date-emoji" aria-hidden="true"><Ico n="party" /></p>
        <p className="date-year">{BIRTHDAY.day} December {BIRTHDAY.year}</p>
      </Reveal>
      <div className="celebrate">
        <p>{after ? 'Birthday celebration mode: the love and good wishes are still yours to keep.' : 'Today is the day. Let’s celebrate you!'}</p>
        <button className="btn gold" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); sound.play('celebrate'); burst(r.left + r.width / 2, r.top, 170); }}>Celebrate <Ico n="party" /></button>
      </div>
    </section>
  );
}

function Finale({ onReplay }) {
  const sec = useRef(null), canvas = useRef(null), sky = useRef(null);
  const inView = useInView(sec, 0.2); const pointer = useRef({ x: 0, y: 0 }).current; const visibleRef = useRef(false);
  visibleRef.current = inView;
  useEffect(() => {
    if (!inView) return;
    sky.current = startSky(canvas.current, { pointer, onFirework: () => visibleRef.current && sound.play('firework') });
    return () => { sky.current?.stop(); sky.current = null; };
  }, [inView]);
  return (
    <section id="finale" className="finale" ref={sec}
      onPointerMove={e => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }}
      onClick={e => { if (e.target.closest('button')) return; const r = canvas.current.getBoundingClientRect(); sky.current?.launch(e.clientX - r.left, e.clientY - r.top); }}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="moon" aria-hidden="true" />
      <div className="finale-copy">
        <h2 className="script huge">To Someone Truly Wonderful — <span className="foil">{NAME}</span> <Ico n="heart" fill className="beat" /></h2>
        <p className="lede">May your life be as beautiful as the joy you bring into the lives of others. Happy Birthday once again! <Ico n="cake" /><Ico n="sparkles" /></p>
        <button className="btn primary" onClick={onReplay}>Replay Your Surprise <Ico n="gift" /></button>
        <p className="hint">Tap the sky to send up a firework</p>
      </div>
    </section>
  );
}

const go = id => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
const NAV = [['cake', 'Birthday cake'], ['letter', 'Your letter'], ['photos', 'Beautiful you'], ['moments', 'Moving moments'], ['special', 'What makes you special'], ['wishes', 'Wishes'], ['date', 'Your day'], ['finale', 'Final surprise']];
function Dots() {
  const [active, setActive] = useState('cake');
  useEffect(() => {
    const on = () => { let cur = 'cake'; for (const [id] of NAV) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < innerHeight * 0.5) cur = id; } setActive(cur); };
    addEventListener('scroll', on, { passive: true }); on(); return () => removeEventListener('scroll', on);
  }, []);
  return <nav className="dots" aria-label="Sections">{NAV.map(([id, label]) => <button key={id} className={active === id ? 'on' : ''} aria-current={active === id} aria-label={label} onClick={() => { sound.play('tap'); go(id); }}><span>{label}</span></button>)}</nav>;
}

function SoundBar() {
  const [s, set] = useState({ musicOn: true, sfxOn: true, muted: false });
  const [started, setStarted] = useState(!!sound.ctx);
  useEffect(() => { const t = setInterval(() => { if (sound.ctx) { setStarted(true); clearInterval(t); } }, 300); return () => clearInterval(t); }, []);
  const toggle = k => {
    const first = !sound.ctx; sound.start();
    // Before anything has played, tapping music or sound means "turn it on".
    const v = first && k !== 'muted' ? true : !s[k];
    sound.set(k, v); set({ ...s, [k]: v }); if (k !== 'muted' || !v) sound.play('tap');
  };
  const B = ({ k, on, label, children }) => <button className={`snd ${on ? 'on' : ''}`} aria-pressed={on} aria-label={label} title={label} onClick={() => toggle(k)}>{children}</button>;
  return (
    <div className="soundbar" role="group" aria-label="Sound controls">
      <B k="musicOn" on={started && s.musicOn && !s.muted} label="Background music"><Music /><em>Music</em></B>
      <B k="sfxOn" on={s.sfxOn && !s.muted} label="Sound effects"><Bell /><em>Effects</em></B>
      <B k="muted" on={s.muted} label={s.muted ? 'Unmute all sound' : 'Mute all sound'}>{s.muted ? <Muted /> : <Speaker />}</B>
    </div>
  );
}

function App() {
  const [opened, setOpened] = useState(false); const [run, setRun] = useState(0); const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  const burstRef = useCallback(el => setBurstCanvas(el), []);
  const replay = () => {
    if (leaving) return; sound.play('sparkle'); setLeaving(true);
    timer.current = setTimeout(() => { window.scrollTo({ top: 0, behavior: 'auto' }); setOpened(false); setRun(r => r + 1); setLeaving(false); }, 900);
  };
  return (
    <>
      <div className="aura" aria-hidden="true">{Array.from({ length: 28 }, (_, k) => <i key={k} style={{ left: `${(k * 53.7) % 100}%`, '--s': `${2 + (k % 4) * 1.6}px`, '--t': `${14 + (k % 7) * 3}s`, '--d': `${-(k * 2.3)}s` }} />)}</div>
      <SoundBar />
      <main key={run}>
        {!opened ? <Intro onOpened={() => { window.scrollTo(0, 0); setOpened(true); }} /> : (
          <div className="journey"><Hero /><Letter /><Gallery Reveal={Reveal} /><Moments Reveal={Reveal} /><Cards /><Wishes /><DateSection /><Finale onReplay={replay} /><Dots /></div>
        )}
      </main>
      <div className={`veil ${leaving ? 'on' : ''}`} aria-hidden="true" />
      <canvas className="burst" ref={burstRef} aria-hidden="true" />
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
