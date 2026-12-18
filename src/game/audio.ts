let ctx: AudioContext | null = null;
let lastShot = 0;
let muted = false;

export function setMuted(next: boolean) {
  muted = next;
}

export function isMuted() {
  return muted;
}

export function unlockAudio() {
  if (muted) return;
  const Ctx = window.AudioContext;
  if (!ctx) ctx = new Ctx();
  if (ctx.state === "suspended") void ctx.resume();
}

function tone(freq: number, dur: number, gain: number, type: OscillatorType) {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur);
}

export function playCue(kind: "shot" | "death" | "order" | "win" | "loss") {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  if (kind === "shot") {
    if (now - lastShot < 0.09) return;
    lastShot = now;
    tone(520 + Math.random() * 80, 0.08, 0.03, "triangle");
    return;
  }
  if (kind === "death") {
    tone(90, 0.4, 0.06, "sine");
    tone(180, 0.25, 0.03, "triangle");
    return;
  }
  if (kind === "order") {
    tone(340, 0.07, 0.025, "sine");
    return;
  }
  if (kind === "win") {
    tone(440, 0.2, 0.04, "sine");
    tone(660, 0.35, 0.03, "sine");
    return;
  }
  tone(140, 0.45, 0.05, "sine");
}
