// Bounces and a net, made on the spot. Off until someone asks for it.
export function createSound() {
  let ac = null, on = false, noise = null;
  function ready() {
    ac ??= new AudioContext(); if (!noise) { noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } ac.resume();
  }
  const env = (peak, len, t = ac.currentTime) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(ac.destination); return g; };
  function hiss(freq, q, peak, len, sweep) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, ac.currentTime + len); s.connect(f).connect(env(peak, len)); s.start(); s.stop(ac.currentTime + len); }
  return {
    toggle() { on = !on; if (on) { ready(); this.hit(1); } return on; },
    hit(p) {
      if (!on || !ac) return; if (p === 'net') return hiss(2600, 0.7, 0.35, 0.34, 900);
      const o = ac.createOscillator(), t = ac.currentTime, v = Math.min(0.55, 0.22 + p * 0.18); o.frequency.setValueAtTime(190 + p * 20, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.11); o.connect(env(v, 0.2)); o.start(); o.stop(t + 0.22); hiss(1500, 0.9, 0.07 * p, 0.05);
    },
  };
}
