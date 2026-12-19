// Tiny WebAudio synth: propeller hum, wind, ring chime and landing thump. No assets.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 55;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination); engine.start();
    const noise = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buf; noise.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(bp).connect(windGain).connect(ctx.destination); noise.start();
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, when = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    ensure,
    toggleMute() { muted = !muted; return muted; },
    update(throttle, speed, flying) {
      if (!ctx) return;
      const target = muted ? 0 : (flying ? 0.028 + throttle * 0.05 : 0);
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engine.frequency.setTargetAtTime(48 + throttle * 92, ctx.currentTime, 0.12);
      windGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.05, speed / 4200), ctx.currentTime, 0.2);
    },
    ring() { tone(880, 0.35); tone(1318, 0.5, 'sine', 0.14, 0.09); },
    warn() { tone(220, 0.18, 'square', 0.05); },
    thump() { tone(72, 0.4, 'sine', 0.3); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, i * 0.13)); },
  };
}
