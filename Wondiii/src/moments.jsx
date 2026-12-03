import { useEffect, useRef, useState } from 'react';
import { VIDEOS } from './videos.js';
import { sound } from './audio.js';
import { Play, Heading } from './icons.jsx';

const HEART = 'M0.5,0.96 C0.12,0.68 0,0.42 0,0.28 C0,0.1 0.12,0 0.27,0 C0.38,0 0.46,0.06 0.5,0.15 C0.54,0.06 0.62,0 0.73,0 C0.88,0 1,0.1 1,0.28 C1,0.42 0.88,0.68 0.5,0.96 Z';

function Tile({ v, i, playing, onToggle, onEnd, onHide }) {
  const vid = useRef(null), box = useRef(null);
  useEffect(() => {
    const el = vid.current; if (!el) return;
    if (playing) { el.muted = sound.muted; const p = el.play(); p?.catch?.(() => onEnd()); }
    else { el.pause(); }
  }, [playing]);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) onHide(); }, { threshold: 0.15 });
    o.observe(box.current); return () => o.disconnect();
  }, []);
  return (
    <div className={`moment f-${v.frame} ${playing ? 'playing' : ''}`} style={{ '--lean': `${[-2.5, 2, -1.5, 2.5][i % 4]}deg`, '--d': `${i * -1.9}s` }} ref={box}>
      <div className="moment-float">
        <button className="moment-hit" onClick={onToggle} aria-label={`${playing ? 'Pause' : 'Play'} ${v.label}`} aria-pressed={playing}>
          <span className="frame-art">
            <span className="screen">
              <video ref={vid} src={v.src} poster={v.poster} playsInline preload="metadata" style={{ objectPosition: v.focus }}
                onEnded={e => { e.currentTarget.currentTime = 0; onEnd(); }} />
              <span className="play-badge" aria-hidden="true"><Play size={30} /></span>
            </span>
            {v.frame === 'heart' && <svg className="heart-line" viewBox="0 0 1 1" aria-hidden="true"><path d={HEART} fill="none" vectorEffect="non-scaling-stroke" /></svg>}
          </span>
        </button>
      </div>
    </div>
  );
}

export default function Moments({ Reveal }) {
  const [now, setNow] = useState(null);
  useEffect(() => { sound.duck(now !== null); return () => sound.duck(false); }, [now]);
  return (
    <section id="moments" className="moments-sec">
      <Reveal><Heading icon="film">Moving Moments</Heading></Reveal>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs><clipPath id="heart-clip" clipPathUnits="objectBoundingBox"><path d={HEART} /></clipPath></defs></svg>
      <div className="moment-row">
        {VIDEOS.map((v, i) => (
          <Reveal key={v.src} delay={i * 120} className="moment-slot">
            <Tile v={v} i={i} playing={now === i}
              onToggle={() => { sound.play('tap'); setNow(now === i ? null : i); }}
              onEnd={() => setNow(c => (c === i ? null : c))}
              onHide={() => setNow(c => (c === i ? null : c))} />
          </Reveal>
        ))}
      </div>
      <p className="hint">Tap a frame to play it. The music softens while a video plays.</p>
    </section>
  );
}
