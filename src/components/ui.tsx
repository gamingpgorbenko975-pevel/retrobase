import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, Check, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import { cn } from "../utils/cn";
import { sound } from "../lib/sound";

export function Corners() {
  return (
    <>
      <span className="corner tl" />
      <span className="corner tr" />
      <span className="corner bl" />
      <span className="corner br" />
    </>
  );
}

export function Panel({
  title,
  icon,
  right,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  icon?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("panel", className)}>
      <Corners />
      {title && (
        <header className="flex items-center gap-3 border-b border-[rgb(var(--phos-rgb)/0.22)] px-3 py-2 sm:px-4">
          <h2 className="panel-title flex-1">
            {icon}
            <span className="glow-soft">{title}</span>
          </h2>
          {right}
        </header>
      )}
      <div className={cn("p-3 sm:p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

const FRAMES = ["|", "/", "—", "\\"];
export function AsciiSpinner({ className }: { className?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % FRAMES.length), 110);
    return () => clearInterval(t);
  }, []);
  return <span className={cn("pixel text-[0.7em]", className)}>{FRAMES[i]}</span>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "primary" | "ghost";
  size?: "md" | "sm";
  loading?: boolean;
  icon?: ReactNode;
};

export function Btn({
  variant = "default",
  size = "md",
  loading = false,
  icon,
  children,
  className,
  disabled,
  onClick,
  type = "button",
  ...rest
}: BtnProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "btn",
        variant === "primary" && "btn-primary",
        variant === "ghost" && "btn-ghost",
        size === "sm" && "btn-sm",
        className,
      )}
      onClick={(e) => {
        sound.click();
        onClick?.(e);
      }}
      {...rest}
    >
      {loading ? (
        <>
          <AsciiSpinner />
          <span>Подождите…</span>
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}

export function Field({
  label,
  required,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("block", className)}>
      <label htmlFor={htmlFor} className="label mb-1.5 flex items-center gap-1.5">
        <span className="text-[rgb(var(--phos-rgb)/0.55)]">&gt;</span>
        <span>{label}</span>
        {required && <span className="text-[var(--warn)]">*</span>}
        {hint && <span className="ml-auto normal-case tracking-normal text-[0.68rem]">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

export type Tone = "error" | "warn" | "ok" | "info";
export type NoteData = { text: string; tone: Tone } | null;

const NOTE_META: Record<Tone, { tag: string; icon: ReactNode }> = {
  error: { tag: "ERR>", icon: <OctagonAlert size={15} /> },
  warn: { tag: "WRN>", icon: <AlertTriangle size={15} /> },
  ok: { tag: " OK>", icon: <CheckCircle2 size={15} /> },
  info: { tag: "SYS>", icon: <Info size={15} /> },
};

export function NoteView({ note, className }: { note: NoteData; className?: string }) {
  if (!note?.text) return null;
  const meta = NOTE_META[note.tone];
  return (
    <p role="alert" className={cn("note", `note-${note.tone}`, className)}>
      <span className="mt-0.5 flex-none opacity-90">{meta.icon}</span>
      <span className="tag flex-none">{meta.tag}</span>
      <span className="flex-1">{note.text}</span>
    </p>
  );
}

export type StepName = "number" | "code" | "form" | "done";
const STEP_ORDER: StepName[] = ["number", "code", "form", "done"];
const STEP_LABELS = ["Купон", "Шифр", "Анкета"];

export function Steps({ step }: { step: StepName }) {
  const active = STEP_ORDER.indexOf(step);
  return (
    <ol className="grid grid-cols-3 gap-1.5 sm:gap-2" aria-label="Этапы активации">
      {STEP_LABELS.map((label, i) => {
        const state = i < active ? "past" : i === active ? "now" : "";
        return (
          <li
            key={label}
            className={cn(
              "step tracking-[0.06em] sm:tracking-[0.14em]",
              state,
            )}
            aria-current={i === active ? "step" : undefined}
          >
            {i < active ? (
              <Check size={12} strokeWidth={3} className="flex-none" />
            ) : (
              <span className="num flex-none">{`0${i + 1}`}</span>
            )}
            <span className="truncate">{label}</span>
            {i === active && step !== "done" && (
              <span className="ml-auto hidden h-1.5 w-1.5 flex-none animate-pulse bg-current sm:block" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      data-on={on}
      className="toggle"
      onClick={() => {
        sound.click();
        onChange(!on);
      }}
    >
      <span>{label}</span>
      <span className="flex items-center gap-1.5">
        <span className="text-[0.55rem] opacity-80">{on ? "ON" : "OFF"}</span>
        <span className="led" />
      </span>
    </button>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  const id = useRef(`rng-${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <div>
      <div className="mb-0.5 flex items-center justify-between">
        <label htmlFor={id} className="label text-[0.58rem]">
          {label}
        </label>
        <span className="pixel text-[0.5rem] text-[var(--phos)]">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
