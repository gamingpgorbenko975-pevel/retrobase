import { useEffect, useState } from "react";
import { Terminal, Volume2, VolumeX, Wifi, WifiOff, FlaskConical } from "lucide-react";
import type { Mode } from "../lib/api";
import { cn } from "../utils/cn";
import { sound } from "../lib/sound";

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now.toLocaleTimeString("ru-RU", { hour12: false });
}

export function TopBar({
  mode,
  online,
  soundOn,
  onToggleSound,
  session,
}: {
  mode: Mode;
  online: boolean;
  soundOn: boolean;
  onToggleSound: () => void;
  session: string;
}) {
  const clock = useClock();
  const link =
    mode === "server"
      ? online
        ? { text: "КАНАЛ: СЕРВЕР", color: "var(--ok)", icon: <Wifi size={12} /> }
        : { text: "НЕТ СЕТИ", color: "var(--err)", icon: <WifiOff size={12} /> }
      : mode === "demo"
        ? { text: "ЛОКАЛЬНЫЙ СТЕНД", color: "var(--warn)", icon: <FlaskConical size={12} /> }
        : { text: "НЕТ ПОДКЛЮЧЕНИЯ", color: "var(--err)", icon: <WifiOff size={12} /> };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-[rgb(var(--phos-rgb)/0.25)] pb-2 text-[0.6rem] font-semibold tracking-[0.16em] text-[var(--phos-muted)] uppercase">
      <span className="flex items-center gap-1.5 text-[var(--phos)]">
        <Terminal size={12} />
        RETROBASE OS v1.3
      </span>
      <span className="hidden sm:inline">SES#{session}</span>
      <span className="flex items-center gap-1.5" style={{ color: link.color }}>
        {link.icon}
        {link.text}
        <span
          className="h-1.5 w-1.5 animate-pulse"
          style={{ background: link.color, boxShadow: `0 0 8px ${link.color}` }}
        />
      </span>
      <span className="ml-auto flex items-center gap-3">
        <span className="pixel hidden text-[0.55rem] text-[var(--phos)] glow-soft sm:inline">{clock}</span>
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundOn}
          title={soundOn ? "Выключить звук" : "Включить звук"}
          className={cn(
            "flex items-center gap-1.5 border px-2 py-1 transition-colors",
            soundOn
              ? "border-[rgb(var(--phos-rgb)/0.6)] text-[var(--phos)] hover:bg-[rgb(var(--phos-rgb)/0.15)]"
              : "border-[rgb(var(--phos-rgb)/0.25)] text-[var(--phos-muted)] hover:text-[var(--phos-ink)]",
          )}
        >
          {soundOn ? <Volume2 size={12} /> : <VolumeX size={12} />}
          <span>{soundOn ? "ЗВУК ВКЛ" : "ЗВУК ВЫКЛ"}</span>
        </button>
      </span>
    </div>
  );
}

export function PixelTicket({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 6h56v9a4 4 0 0 0 0 8v11H4V23a4 4 0 0 0 0-8z" />
        <path d="M40 6v28" strokeDasharray="3 3" />
      </g>
      <g fill="currentColor">
        <rect x="12" y="13" width="5" height="5" />
        <rect x="26" y="22" width="5" height="5" />
        <rect x="24" y="12" width="4" height="4" />
        <rect x="20" y="16" width="4" height="4" />
        <rect x="16" y="20" width="4" height="4" />
        <rect x="12" y="24" width="4" height="4" />
        <rect x="46" y="14" width="3" height="12" />
        <rect x="51" y="14" width="2" height="12" />
        <rect x="55" y="14" width="3" height="12" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h1
          className="logo glitch text-[clamp(1.45rem,6.6vw,3.4rem)]"
          data-text="RETROBASE"
        >
          RETROBASE
        </h1>
        <p className="label mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.62rem] sm:text-[0.7rem]">
          <span className="text-[var(--phos-ink)]">Терминал активации купонов</span>
          <span className="opacity-60">// один купон — одна активация</span>
          <span className="cursor-block" aria-hidden="true" />
        </p>
      </div>
      <PixelTicket className="hidden h-14 w-22 flex-none -rotate-6 text-[var(--phos)] opacity-80 drop-shadow-[0_0_10px_rgb(var(--phos-rgb)/0.6)] sm:block" />
    </div>
  );
}

const TICKER = [
  "ОДИН КУПОН — ОДНА АКТИВАЦИЯ",
  "ШИФР: 13 СИМВОЛОВ",
  "QR / ШТРИХ-КОД / ФОТО / ВРУЧНУЮ",
  "3 НЕВЕРНЫХ ШИФРА = БЛОКИРОВКА 15 МИН",
  "RETROBASE TERMINAL SYSTEMS © 1987—2026",
];

export function Ticker() {
  return (
    <div className="ticker py-1 text-[0.58rem] font-semibold tracking-[0.22em] text-[rgb(var(--phos-rgb)/0.55)] uppercase">
      <div className="ticker-track">
        {[...TICKER, ...TICKER].map((t, i) => (
          <span key={i} className="flex items-center gap-3">
            <span className="text-[var(--phos)]">◆</span>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

const BOOT_LINES = [
  "RETROBASE BIOS v1.3   (C) 1987—2026 RETROBASE SYSTEMS",
  "CPU  Z80A @ 4.77 MHZ .................. OK",
  "MEMORY TEST  640K ..................... OK",
  "PHOSPHOR CALIBRATION .................. OK",
  "CRT DEGAUSS COIL ...................... OK",
  "LOADING COUPON.SYS .................... OK",
  "MOUNTING /dev/coupon .................. OK",
  "",
  "READY.",
];

export function Boot({ onDone }: { onDone: () => void }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const timers: number[] = [];
    BOOT_LINES.forEach((_, i) => {
      timers.push(window.setTimeout(() => setCount(i + 1), 110 * (i + 1)));
    });
    timers.push(window.setTimeout(onDone, 110 * BOOT_LINES.length + 620));
    const skip = () => onDone();
    window.addEventListener("keydown", skip);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
    };
  }, [onDone]);

  return (
    <div className="boot" onClick={onDone} role="presentation">
      {BOOT_LINES.slice(0, count).map((line, i) => (
        <div key={i} className="boot-line glow-soft">
          {line || "\u00a0"}
          {i === count - 1 && <span className="cursor-block ml-1" />}
        </div>
      ))}
      <div className="mt-4 text-[0.6rem] tracking-[0.2em] text-[rgb(var(--phos-rgb)/0.5)] uppercase">
        <span className="animate-pulse">нажмите любую клавишу, чтобы пропустить</span>
      </div>
    </div>
  );
}

export function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 26 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      color: ["var(--phos)", "var(--warn)", "var(--info)", "var(--phos-bright)"][i % 4],
      size: 4 + Math.round(Math.random() * 5),
    })),
  );
  useEffect(() => {
    sound.success();
  }, []);
  return (
    <div className="pixel-confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            background: p.color,
            width: p.size,
            height: p.size,
            boxShadow: `0 0 8px ${p.color}`,
          }}
        />
      ))}
    </div>
  );
}
