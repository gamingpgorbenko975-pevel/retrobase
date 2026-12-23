import { useState, type RefObject } from "react";
import { ClipboardList, Send, ArrowLeft, BadgeCheck } from "lucide-react";
import { Btn, Field } from "./ui";
import { sound } from "../lib/sound";

type FieldDef = [string, string, string, string, boolean, number];

const FIELDS: FieldDef[] = [
  ["lastName", "Фамилия", "text", "family-name", true, 100],
  ["firstName", "Имя", "text", "given-name", true, 100],
  ["middleName", "Отчество", "text", "additional-name", false, 100],
  ["birthDate", "Дата рождения", "date", "bday", false, 10],
  ["phone", "Телефон", "tel", "tel", true, 30],
  ["email", "Email", "email", "email", true, 120],
  ["city", "Город", "text", "address-level2", false, 100],
  ["address", "Адрес", "text", "street-address", false, 300],
];

const REQUIRED_COUNT = FIELDS.filter((f) => f[4]).length + 1; // + согласие

export function FormStep({
  number,
  formRef,
  onSubmit,
  onReset,
  busy,
}: {
  number: string;
  formRef: RefObject<HTMLFormElement | null>;
  onSubmit: (data: Record<string, string>) => void;
  onReset: () => void;
  busy: boolean;
}) {
  const [filled, setFilled] = useState(0);

  function recount(form: HTMLFormElement) {
    const data = new FormData(form);
    let n = 0;
    for (const [name, , , , required] of FIELDS) {
      if (required && String(data.get(name) || "").trim()) n++;
    }
    if (data.get("consent") === "on") n++;
    setFilled(n);
  }

  return (
    <form
      ref={formRef}
      className="fade-up space-y-4"
      onInput={(e) => recount(e.currentTarget)}
      onChange={(e) => recount(e.currentTarget)}
      onKeyDown={(e) => {
        const t = e.target as HTMLElement;
        if (t.tagName === "INPUT" && (e.key.length === 1 || e.key === "Backspace")) sound.key();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        data.consent = data.consent === "on" ? "on" : "";
        onSubmit(data);
      }}
    >
      <p className="note note-ok">
        <BadgeCheck size={15} className="mt-0.5 flex-none" />
        <span className="tag flex-none"> OK&gt;</span>
        <span>
          Купон № <b className="text-[var(--phos-bright)]">{number}</b> активирован ✓
        </span>
      </p>

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="pixel glow flex items-center gap-2 text-[0.82rem] text-[var(--phos-bright)] sm:text-[0.95rem]">
            <ClipboardList size={16} className="flex-none" /> АНКЕТА
          </h2>
          <p className="mt-2 text-[0.82rem] text-[var(--phos-muted)]">
            Поля со звёздочкой обязательны.
          </p>
        </div>
        <div className="text-right">
          <div className="pixel text-[0.55rem] text-[var(--phos)]">
            {String(filled).padStart(2, "0")}/{String(REQUIRED_COUNT).padStart(2, "0")}
          </div>
          <div className="mt-1 flex gap-[3px]">
            {Array.from({ length: REQUIRED_COUNT }, (_, i) => (
              <span
                key={i}
                className="h-1.5 w-4"
                style={{
                  background: i < filled ? "var(--phos)" : "rgb(var(--phos-rgb) / .16)",
                  boxShadow: i < filled ? "0 0 8px rgb(var(--phos-rgb) / .6)" : "none",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map(([name, title, type, autocomplete, required, max]) => (
          <Field
            key={name}
            label={title}
            required={required}
            htmlFor={`f-${name}`}
            className={name === "address" ? "sm:col-span-2" : undefined}
          >
            <input
              id={`f-${name}`}
              className="input"
              name={name}
              type={type}
              autoComplete={autocomplete}
              required={required}
              maxLength={max}
            />
          </Field>
        ))}
      </div>

      <Field label="Комментарий" htmlFor="f-comment">
        <textarea id="f-comment" className="input" name="comment" rows={3} maxLength={1000} />
      </Field>

      <label className="flex cursor-pointer items-start gap-3 border border-[rgb(var(--phos-rgb)/0.25)] bg-black/25 p-3 text-[0.78rem] leading-relaxed text-[var(--phos-ink)] transition-colors hover:border-[rgb(var(--phos-rgb)/0.5)]">
        <input type="checkbox" name="consent" required className="check-box mt-0.5" />
        <span>
          Я согласен(на) на обработку персональных данных
          <span className="text-[var(--warn)]"> *</span>
        </span>
      </label>

      <Btn type="submit" variant="primary" className="w-full" loading={busy} icon={<Send size={15} />}>
        Отправить анкету
      </Btn>
      <Btn variant="ghost" className="w-full" icon={<ArrowLeft size={14} />} onClick={onReset}>
        Заполнить позже / другой купон
      </Btn>
    </form>
  );
}
