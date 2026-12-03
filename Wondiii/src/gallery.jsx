import { useEffect, useRef, useState } from 'react';
import { PHOTOS } from './photos.js';
import { sound } from './audio.js';
import { Left, Right, Heading } from './icons.jsx';
import { NAME } from './config.js';

const alt = (p, i) => p.caption || `Photo ${i + 1} of ${NAME}`;

export default function Gallery({ Reveal }) {
  const [at, setAt] = useState(null);
  const dialog = useRef(null), swipe = useRef(null);
  const isOpen = at !== null;
  useEffect(() => {
    const d = dialog.current;
    if (isOpen && !d.open) d.showModal ? d.showModal() : d.setAttribute('open', '');
    document.documentElement.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.documentElement.style.overflow = ''; };
  }, [isOpen]);
  const close = () => { const d = dialog.current; d.close ? d.close() : d.removeAttribute('open'); setAt(null); sound.play('tap'); };
  const move = k => { setAt(v => (v + k + PHOTOS.length) % PHOTOS.length); sound.play('tap'); };
  const tilt = e => {
    if (e.pointerType === 'touch') return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 12}deg`);
    el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
  };
  const level = e => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg'); };
  return (
    <section id="photos" className="photos-sec">
      <Reveal><Heading icon="flower">Beautiful You</Heading></Reveal>
      <div className="photo-row">
        {PHOTOS.map((p, i) => (
          <Reveal key={i} delay={i * 140} className="photo-slot">
            <div className="photo-float" style={{ '--d': `${i * -1.7}s`, '--lean': `${[-2.5, 1.5, 3, -1.5, 2][i % 5]}deg` }}>
              <button className="photo" onPointerMove={tilt} onPointerLeave={level} onClick={() => { setAt(i); sound.play('sparkle'); }} aria-label={`Open ${alt(p, i)}`}>
                <img src={p.src} alt={alt(p, i)} style={{ objectPosition: p.focus }} />
                {p.caption && <span className="photo-caption script">{p.caption}</span>}
              </button>
            </div>
          </Reveal>
        ))}
      </div>
      <p className="hint">Tap a photo to see it up close, then swipe for the next</p>
      <dialog ref={dialog} className="viewer" aria-label="Photo viewer" onClose={() => setAt(null)}
        onKeyDown={e => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); }}
        onClick={e => { if (e.target === e.currentTarget) close(); }}>
        {isOpen && (
          <div className="viewer-body">
            <img src={PHOTOS[at].src} alt={alt(PHOTOS[at], at)} draggable="false"
              onPointerDown={e => { swipe.current = e.clientX; }}
              onPointerUp={e => { const d = e.clientX - swipe.current; if (Math.abs(d) > 45) move(d < 0 ? 1 : -1); }} />
            {PHOTOS[at].caption && <p className="script viewer-caption">{PHOTOS[at].caption}</p>}
            <div className="viewer-controls">
              <button className="round" onClick={() => move(-1)} aria-label="Previous photo"><Left /></button>
              <button className="btn quiet" onClick={close}>Close</button>
              <button className="round" onClick={() => move(1)} aria-label="Next photo"><Right /></button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
