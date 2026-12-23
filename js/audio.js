/* Audio 100% synthétisé avec WebAudio — aucun fichier son */
const Audio = (() => {
  let ctx = null, master = null, verb = null, droneGain = null, muted = false;
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatonique

  function impulse(seconds, decay) {
    const rate = ctx.sampleRate, len = rate * seconds;
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.7;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    verb = ctx.createConvolver();
    verb.buffer = impulse(3.2, 2.6);
    const vg = ctx.createGain();
    vg.gain.value = 0.35;
    verb.connect(vg).connect(master);
    startDrone();
  }

  function startDrone() {
    droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    droneGain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 4);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 3;
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 0.05;
    lfoG.gain.value = 260;
    lfo.connect(lfoG).connect(lp.frequency);
    lfo.start();
    [55, 82.41, 110.3, 164.4].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i % 2 ? 'sawtooth' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (i - 1.5) * 7;
      const g = ctx.createGain();
      g.gain.value = i % 2 ? 0.12 : 0.3;
      o.connect(g).connect(lp);
      o.start();
    });
    lp.connect(droneGain);
    droneGain.connect(master);
    droneGain.connect(verb);
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  function tone(freq, type, peak, dur, when, wet) {
    if (!ctx) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    env(g, t, 0.008, peak, dur);
    o.connect(g);
    g.connect(master);
    if (wet !== false) g.connect(verb);
    o.start(t);
    o.stop(t + dur + 0.1);
  }

  function noise(dur, f0, f1, peak, q) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = ctx.sampleRate * dur;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q || 1.2;
    bp.frequency.setValueAtTime(f0, t);
    bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    env(g, t, 0.02, peak, dur);
    src.connect(bp).connect(g);
    g.connect(master);
    g.connect(verb);
    src.start(t);
  }

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  return {
    init,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.05);
      return muted;
    },
    launch(power) {
      noise(0.5, 300, 2400 + power * 2000, 0.35, 0.8);
      tone(midi(45), 'sine', 0.25, 0.35, 0, false);
    },
    tension(power) {
      // petit clic dont la hauteur suit la tension de la fronde
      tone(200 + power * 500, 'sine', 0.03, 0.04, 0, false);
    },
    shard(i) {
      const base = 69;
      const n = base + SCALE[Math.min(SCALE.length - 1, i * 2)];
      tone(midi(n), 'sine', 0.22, 1.4);
      tone(midi(n + 12), 'triangle', 0.08, 0.9, 0.02);
      tone(midi(n + 19), 'sine', 0.04, 1.2, 0.05);
    },
    crash() {
      noise(0.9, 900, 60, 0.6, 0.7);
      tone(midi(33), 'sawtooth', 0.12, 0.5, 0, false);
    },
    horizon() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(380, t);
      o.frequency.exponentialRampToValueAtTime(28, t + 1.4);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3000, t);
      lp.frequency.exponentialRampToValueAtTime(80, t + 1.4);
      const g = ctx.createGain();
      env(g, t, 0.02, 0.25, 1.4);
      o.connect(lp).connect(g);
      g.connect(master);
      g.connect(verb);
      o.start(t);
      o.stop(t + 1.6);
    },
    fizzle() { noise(1.2, 2000, 200, 0.12, 2); },
    win(stars) {
      const chord = [60, 64, 67, 71, 74, 79, 83, 86];
      const n = 4 + stars;
      for (let i = 0; i < n; i++) tone(midi(chord[i] + 12), 'sine', 0.16, 1.8, i * 0.09);
      for (let i = 0; i < 3; i++) tone(midi(chord[i]), 'triangle', 0.08, 2.5, 0.05);
    },
    click() { tone(midi(81), 'sine', 0.06, 0.12, 0, false); },
    hover() { tone(midi(88), 'sine', 0.015, 0.06, 0, false); },
  };
})();
