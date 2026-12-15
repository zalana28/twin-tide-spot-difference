// Tiny WebAudio bleeps — no audio assets, everything synthesised.
let ctx = null;
let enabled = true;
export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }
function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}
export const sfx = {
  found() { tone(880, 0.14, 'sine', 0.14); tone(1318, 0.2, 'sine', 0.12, 0.09); },
  wrong() { tone(196, 0.22, 'triangle', 0.14, 0, 130); },
  hint() { tone(659, 0.12, 'sine', 0.1); tone(988, 0.16, 'sine', 0.1, 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.26, 'sine', 0.13, i * 0.13)); },
  click() { tone(520, 0.06, 'sine', 0.06); },
};
