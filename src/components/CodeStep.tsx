import { useEffect, useRef } from "react";
import { KeyRound, ShieldCheck, ArrowLeft, Wand2 } from "lucide-react";
import { Btn, Field } from "./ui";
import { CODE_LENGTH, normalizeCode } from "../lib/normalize";
import { sound } from "../lib/sound";
import { cn } from "../utils/cn";

export function CodeStep({
  number,
  code,
  onCodeChange,
  onSubmit,
  onReset,
  busy,
  demoCode,
}: {
  number: string;
  code: string;
  onCodeChange: (v: string) => void;
  onSubmit: () => void;
  onReset: () => void;
  busy: boolean;
  demoCode?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const normalized = normalizeCode(code);
  const length = normalized.length;
  const ready = length === CODE_LENGTH;

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <form
      className="fade-up space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSubmit();
      }}
    >
      <p className="note note-ok">
        <ShieldCheck size={15} className="mt-0.5 flex-none" />
        <span className="tag flex-none"> OK&gt;</span>
        <span>
          Купон № <b className="text-[var(--phos-bright)]">{number}</b> есть в списке ✓
        </span>
      </p>

      <div>
        <h2 className="pixel glow text-[0.82rem] text-[var(--phos-bright)] sm:text-[0.95rem]">
          ВВЕДИТЕ ШИФР ИЗ 13 СИМВОЛОВ
        </h2>
        <p className="mt-2 text-[0.82rem] leading-relaxed text-[var(--phos-muted)]">
          После верного шифра купон считается активированным — повторно использовать его будет
          нельзя.
        </p>
      </div>

      <Field
        label="Секретный шифр"
        htmlFor="code"
        hint={
          <span className={cn("pixel text-[0.55rem]", ready ? "text-[var(--ok)]" : "text-[var(--phos)]")}>
            {String(length).padStart(2, "0")}/{CODE_LENGTH}
          </span>
        }
      >
        <input
          id="code"
          ref={ref}
          className="input input-big uppercase"
          maxLength={20}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="•••••••••••••"
          value={code}
          onChange={(e) => onCodeChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key.length === 1 || e.key === "Backspace") sound.key();
          }}
        />
      </Field>

      <div className="grid grid-cols-13 gap-1" aria-hidden="true">
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <div
            key={i}
            className={cn("cell", i < length && "filled", i === length && !ready && "active")}
          >
            {normalized[i] ?? ""}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 text-[0.6rem] tracking-[0.14em] text-[var(--phos-muted)] uppercase">
        <span>Регистр и пробелы не важны</span>
        <span className={cn(ready ? "text-[var(--ok)]" : "text-[var(--warn)]")}>
          {ready ? "ГОТОВ К АКТИВАЦИИ" : `ОСТАЛОСЬ СИМВОЛОВ: ${CODE_LENGTH - length}`}
        </span>
      </div>

      {demoCode && (
        <div className="flex flex-wrap items-center gap-2 border border-dashed border-[rgb(255_176_0/0.5)] bg-[rgb(255_176_0/0.07)] px-3 py-2 text-[0.68rem] text-[#ffe4ad]">
          <Wand2 size={13} className="flex-none" />
          <span>
            Демо-шифр: <b className="pixel text-[0.6rem]">{demoCode}</b>
          </span>
          <Btn
            size="sm"
            className="ml-auto"
            onClick={() => {
              onCodeChange(demoCode);
              ref.current?.focus();
            }}
          >
            Вставить
          </Btn>
        </div>
      )}

      <Btn
        type="submit"
        variant="primary"
        className="w-full"
        loading={busy}
        disabled={!ready}
        icon={<KeyRound size={15} />}
      >
        Активировать купон
      </Btn>
      <Btn variant="ghost" className="w-full" icon={<ArrowLeft size={14} />} onClick={onReset}>
        Другой купон
      </Btn>
    </form>
  );
}
