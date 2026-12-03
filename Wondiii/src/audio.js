// All music and effects are synthesised with Web Audio, so there are no files to load or license.
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const BEAT = 0.6;
// [MIDI note (0 = rest), length in beats]
const TUNE = [
  [74,.75],[74,.25], [76,1],[74,1],[79,1], [78,2],
  [74,.75],[74,.25], [76,1],[74,1],[81,1], [79,2],
  [74,.75],[74,.25], [86,1],[83,1],[79,1], [78,1],[76,1],
  [84,.75],[84,.25], [83,1],[79,1],[81,1], [79,3], [0,2],
];
const G_ = [43,59,62,67], D_ = [50,57,60,66], C_ = [48,55,60,64];
// keyed by the beat they start on: [notes, length in beats]
const CHORDS = { 1: [G_,3], 4: [D_,3], 7: [D_,3], 10: [G_,3], 13: [G_,3], 16: [C_,3], 19: [G_,2], 21: [D_,1], 22: [G_,3] };
class Sound {
  ctx = null; musicOn = true; sfxOn = true; muted = false; timer = null; step = 0; next = 0;
  // Must be called from a click or tap.
  start() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const c = this.ctx = new AC();
        this.master = c.createGain(); this.music = c.createGain(); this.sfx = c.createGain();
        const comp = c.createDynamicsCompressor();
        this.master.connect(comp); comp.connect(c.destination);
        // soft echo for a music-box shimmer
        const delay = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter();
        delay.delayTime.value = 0.39; fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 2600;
        this.echo = c.createGain(); this.echo.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(this.music);
        this.music.connect(this.master); this.sfx.connect(this.master);
        this.music.gain.value = 0; this.apply();
        document.addEventListener('visibilitychange', () => { document.hidden ? c.suspend() : c.resume(); });
      }
      this.ctx.resume();
      if (!this.timer) { this.next = this.ctx.currentTime + 0.1; this.timer = setInterval(() => this.schedule(), 200); }
    } catch (e) { console.warn('Audio unavailable', e); }
  }
  apply() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, t, 0.05);
    this.music.gain.setTargetAtTime(this.musicOn ? (this.ducked ? 0.06 : 0.55) : 0, t, 0.4);
    this.sfx.gain.setTargetAtTime(this.sfxOn ? 0.8 : 0, t, 0.03);
  }
  duck(on) { this.ducked = on; this.apply(); }
  set(k, v) { this[k] = v; this.apply(); }
  tone(f, at, dur, vol, { type = 'sine', out = this.sfx, attack = 0.01, to, echo } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(out); if (echo) g.connect(this.echo);
    o.start(at); o.stop(at + dur + 0.05);
  }
  noise(at, dur, vol, from, to, type = 'bandpass') {
    const c = this.ctx, len = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = type; f.Q.value = 0.9;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(at);
  }
  // "Happy Birthday to You" as a gentle music-box waltz: melody over a soft pad.
  schedule() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + 0.05;
    while (this.next < this.ctx.currentTime + 0.6) {
      const [n, beats] = TUNE[this.step], t = this.next, at = TUNE.slice(0, this.step).reduce((sum, e) => sum + e[1], 0);
      const chord = CHORDS[at];
      if (chord) chord[0].forEach((m, i) => this.tone(hz(m), t + i * 0.03, chord[1] * BEAT * 1.15, 0.04, { out: this.music, attack: 0.35, type: i ? 'sine' : 'triangle' }));
      if (n) {
        this.tone(hz(n), t, Math.max(0.7, beats * BEAT * 1.5), 0.1, { out: this.music, echo: true });
        this.tone(hz(n + 12), t, 0.45, 0.018, { out: this.music });
      }
      this.next += beats * BEAT; this.step = (this.step + 1) % TUNE.length;
    }
  }
  play(name) {
    if (!this.ctx || this.muted || !this.sfxOn) return;
    const t = this.ctx.currentTime;
    const chime = (notes, gap, vol, dur = 1.1) => notes.forEach((n, i) => this.tone(hz(n), t + i * gap, dur, vol, { echo: false }));
    if (name === 'tap') { this.tone(hz(88), t, 0.18, 0.09); this.tone(hz(95), t + 0.03, 0.2, 0.05); }
    if (name === 'sparkle') chime([86, 90, 93, 98], 0.055, 0.07, 0.6);
    if (name === 'open') {
      for (let i = 0; i < 8; i++) this.noise(t + i * 0.085, 0.07, 0.12, 300 + i * 60, 200);
      this.tone(180, t + 0.68, 0.5, 0.35, { to: 60 });
      this.noise(t + 0.7, 1.3, 0.28, 500, 7000);
      [74, 78, 81, 86, 90, 93, 98].forEach((n, i) => this.tone(hz(n), t + 0.75 + i * 0.075, 1.7, 0.11));
    }
    if (name === 'blow') this.noise(t, 1.5, 0.45, 900, 260, 'lowpass');
    if (name === 'celebrate') { [74, 78, 81, 86].forEach(n => this.tone(hz(n), t, 2.2, 0.09, { type: 'triangle' })); chime([86, 90, 93, 98, 102], 0.09, 0.07); }
    if (name === 'firework') { this.tone(110, t, 0.35, 0.13, { to: 45 }); this.noise(t + 0.02, 0.7, 0.07, 3500, 900); }
  }
}
export const sound = new Sound();
