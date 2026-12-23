import { useEffect, useRef } from "react";
import {
  Activity,
  Monitor,
  FlaskConical,
  PlugZap,
  RotateCcw,
  Waves,
  ListChecks,
  ArrowRight,
  Server,
} from "lucide-react";
import { Btn, Panel, Range, Toggle } from "./ui";
import { PHOSPHORS, type CrtSettings, type Phosphor } from "../lib/crt";
import { DEMO_COUPONS, demoStatus } from "../lib/demo";
import type { Mode } from "../lib/api";
import type { Pending } from "../lib/storage";
import { cn } from "../utils/cn";

export type LogKind = "sys" | "ok" | "err" | "scan" | "warn";
export type LogEntry = { id: number; time: string; kind: LogKind; text: string };

const TAG: Record<LogKind, { label: string; color: string }> = {
  sys: { label: "SYS", color: "var(--phos-muted)" },
  ok: { label: " OK", color: "var(--ok)" },
  err: { label: "ERR", color: "var(--err)" },
  scan: { label: "SCN", color: "var(--info)" },
  warn: { label: "WRN", color: "var(--warn)" },
};

export function SystemLog({ log }: { log: LogEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log]);
  return (
    <Panel title="Системный журнал" icon={<Activity size={12} />} bodyClassName="p-2.5 sm:p-3">
      <div ref={ref} className="log space-y-0.5">
        {log.map((e) => (
          <div key={e.id} className="log-line">
            <span className="log-time">{e.time}</span>
            <span className="font-bold" style={{ color: TAG[e.kind].color }}>
              [{TAG[e.kind].label}]
            </span>
            <span className="min-w-0 flex-1 break-words text-[var(--phos-ink)]">{e.text}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function MonitorPanel({
  crt,
  onChange,
  onReset,
  onDegauss,
}: {
  crt: CrtSettings;
  onChange: (patch: Partial<CrtSettings>) => void;
  onReset: () => void;
  onDegauss: () => void;
}) {
  return (
    <Panel title="Монитор · CRT" icon={<Monitor size={12} />} bodyClassName="space-y-3 p-3">
      <div>
        <p className="label mb-1.5 text-[0.58rem]">Люминофор</p>
        <div className="flex gap-1.5">
          {(Object.keys(PHOSPHORS) as Phosphor[]).map((p) => (
            <button
              key={p}
              type="button"
              className="swatch"
              data-on={crt.phosphor === p}
              onClick={() => onChange({ phosphor: p })}
              title={PHOSPHORS[p].label}
            >
              <i style={{ background: PHOSPHORS[p].vars["--phos"], color: PHOSPHORS[p].vars["--phos"] }} />
              {PHOSPHORS[p].label}
            </button>
          ))}
        </div>
      </div>

      <Range
        label="Яркость"
        value={crt.brightness}
        min={0.6}
        max={1.4}
        step={0.05}
        display={`${Math.round(crt.brightness * 100)}%`}
        onChange={(v) => onChange({ brightness: v })}
      />
      <Range
        label="Скан-линии"
        value={crt.scanlines}
        min={0}
        max={1}
        step={0.05}
        display={`${Math.round(crt.scanlines * 100)}%`}
        onChange={(v) => onChange({ scanlines: v })}
      />
      <Range
        label="Свечение"
        value={crt.glow}
        min={0}
        max={1.5}
        step={0.05}
        display={`${Math.round(crt.glow * 100)}%`}
        onChange={(v) => onChange({ glow: v })}
      />

      <div className="grid grid-cols-1 gap-1.5">
        <Toggle label="Мерцание" on={crt.flicker} onChange={(v) => onChange({ flicker: v })} />
        <Toggle label="Кривизна экрана" on={crt.curvature} onChange={(v) => onChange({ curvature: v })} />
        <Toggle label="Звук терминала" on={crt.sound} onChange={(v) => onChange({ sound: v })} />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <Btn size="sm" icon={<Waves size={12} />} onClick={onDegauss}>
          Размагнитить
        </Btn>
        <Btn size="sm" icon={<RotateCcw size={12} />} onClick={onReset}>
          Сброс
        </Btn>
      </div>
    </Panel>
  );
}

export function ConnectionPanel({
  mode,
  onStartDemo,
  onResetDemo,
  onInsert,
  demoVersion,
}: {
  mode: Mode;
  onStartDemo: () => void;
  onResetDemo: () => void;
  onInsert: (n: string) => void;
  demoVersion: number;
}) {
  if (mode === "server") {
    let host = "—";
    try {
      host = new URL(window.API_URL || "").host;
    } catch {
      /* ignore */
    }
    return (
      <Panel title="Сервер" icon={<Server size={12} />} bodyClassName="space-y-2 p-3">
        <p className="text-[0.7rem] leading-relaxed text-[var(--phos-muted)]">
          Купоны проверяются в Google Apps Script. Один купон — одна активация.
        </p>
        <p className="break-all border border-[rgb(var(--phos-rgb)/0.25)] bg-black/30 px-2 py-1.5 text-[0.66rem] text-[var(--phos)]">
          {host}
        </p>
      </Panel>
    );
  }

  if (mode === "offline") {
    return (
      <Panel title="Подключение" icon={<PlugZap size={12} />} bodyClassName="space-y-3 p-3">
        <p className="text-[0.7rem] leading-relaxed text-[var(--phos-muted)]">
          Терминал не подключён к серверу. Вставьте адрес веб-приложения Google Apps Script в
          файл <b className="text-[var(--phos)]">config.js</b>:
        </p>
        <pre className="overflow-x-auto border border-[rgb(var(--phos-rgb)/0.25)] bg-black/40 p-2 text-[0.62rem] leading-relaxed text-[var(--phos)]">
{`window.API_URL =
  "https://script.google.com/
   macros/s/…/exec";`}
        </pre>
        <Btn size="sm" variant="primary" className="w-full" icon={<FlaskConical size={12} />} onClick={onStartDemo}>
          Включить демо-режим
        </Btn>
        <p className="text-[0.62rem] leading-relaxed text-[var(--phos-muted)]">
          В демо всё считается локально в браузере — можно пройти весь сценарий без сервера.
        </p>
      </Panel>
    );
  }

  return (
    <Panel
      title="Демо-база"
      icon={<FlaskConical size={12} />}
      right={<span className="pixel text-[0.5rem] text-[var(--warn)]">LOCAL</span>}
      bodyClassName="space-y-2.5 p-3"
    >
      <p className="text-[0.68rem] leading-relaxed text-[var(--phos-muted)]">
        Локальный стенд вместо сервера. Купоны и активации хранятся только в этом браузере.
      </p>
      <ul className="space-y-1.5" data-version={demoVersion}>
        {DEMO_COUPONS.map((c) => {
          const st = demoStatus(c.number);
          const color =
            st === "free" ? "var(--ok)" : st === "locked" ? "var(--warn)" : "var(--err)";
          const label =
            st === "free" ? "свободен" : st === "locked" ? "заблокирован" : st === "activated" ? "активирован" : "нет в базе";
          return (
            <li
              key={c.number}
              className="flex items-center gap-2 border border-[rgb(var(--phos-rgb)/0.2)] bg-black/25 px-2 py-1.5"
            >
              <span
                className="h-2 w-2 flex-none"
                style={{ background: color, boxShadow: `0 0 8px ${color}` }}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.72rem] font-bold text-[var(--phos-ink)]">
                  {c.number}
                </span>
                <span className="block text-[0.58rem] tracking-[0.1em] uppercase" style={{ color }}>
                  {label}
                </span>
              </span>
              <button
                type="button"
                className="chip flex-none text-[0.6rem]"
                onClick={() => onInsert(c.number)}
                title="Подставить номер в поле"
              >
                Вставить
              </button>
            </li>
          );
        })}
      </ul>
      <Btn size="sm" className="w-full" icon={<RotateCcw size={12} />} onClick={onResetDemo}>
        Сбросить демо-базу
      </Btn>
    </Panel>
  );
}

export function PendingPanel({
  pending,
  onResume,
}: {
  pending: Pending[];
  onResume: (n: string) => void;
}) {
  if (!pending.length) return null;
  return (
    <Panel title="Ждут анкету" icon={<ListChecks size={12} />} bodyClassName="space-y-2 p-3">
      <p className="text-[0.66rem] leading-relaxed text-[var(--phos-muted)]">
        Эти купоны активированы на этом устройстве, но анкета ещё не отправлена.
      </p>
      {pending.map((p) => (
        <div key={p.number} className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-[0.72rem] text-[var(--phos-ink)]">
            {p.number}
          </span>
          <Btn size="sm" icon={<ArrowRight size={11} />} onClick={() => onResume(p.number)}>
            Продолжить
          </Btn>
        </div>
      ))}
    </Panel>
  );
}

export function HintPanel() {
  return (
    <div className={cn("panel px-3 py-2.5 text-[0.6rem] leading-relaxed tracking-[0.08em] text-[var(--phos-muted)] uppercase")}>
      <span className="text-[var(--phos)]">ENTER</span> — проверить ·{" "}
      <span className="text-[var(--phos)]">ESC</span> — закрыть камеру ·{" "}
      <span className="text-[var(--phos)]">PWR</span> — питание экрана
    </div>
  );
}
