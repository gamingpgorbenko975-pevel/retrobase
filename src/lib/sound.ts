/** Мини-синтезатор терминала: короткие «писклявые» сигналы на Web Audio. */
type Ctx = AudioContext & { webkitAudioContext?: never };

let ctx: Ctx | null = null;
let master: GainNode | null = null;
let enabled = true;
let lastKey = 0;

function ensure(): Ctx | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC() as Ctx;
    master = ctx.createGain();
    master.gain.value = 0.14;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "square",
  gain = 0.5,
  delay = 0,
  slideTo?: number,
) {
  if (!enabled) return;
  const c = ensure();
  if (!c || !master) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sound = {
  setEnabled(v: boolean) {
    enabled = v;
    if (v) ensure();
  },
  isEnabled: () => enabled,
  unlock() {
    if (enabled) ensure();
  },
  key() {
    const now = performance.now();
    if (now - lastKey < 45) return;
    lastKey = now;
    tone(1500 + Math.random() * 250, 0.02, "square", 0.12);
  },
  click() {
    tone(720, 0.05, "square", 0.3);
    tone(1080, 0.03, "square", 0.12, 0.03);
  },
  hover() {
    tone(2100, 0.012, "sine", 0.05);
  },
  scan() {
    tone(880, 0.09, "square", 0.28, 0, 1560);
  },
  success() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.11, "square", 0.3, i * 0.075));
  },
  error() {
    tone(196, 0.16, "sawtooth", 0.3);
    tone(147, 0.22, "sawtooth", 0.26, 0.12);
  },
  warn() {
    tone(440, 0.08, "triangle", 0.28);
    tone(330, 0.1, "triangle", 0.24, 0.09);
  },
  boot() {
    tone(220, 0.12, "sine", 0.22, 0, 660);
    tone(1320, 0.06, "square", 0.16, 0.14);
  },
  power(off: boolean) {
    if (off) tone(900, 0.28, "sine", 0.3, 0, 60);
    else tone(80, 0.3, "sine", 0.3, 0, 1200);
  },
  degauss() {
    tone(60, 0.55, "sine", 0.5, 0, 42);
    tone(120, 0.5, "triangle", 0.18, 0.02, 55);
  },
};
