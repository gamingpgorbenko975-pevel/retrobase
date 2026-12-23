import { ArrowRight, CheckCheck } from "lucide-react";
import { Btn, Corners } from "./ui";
import { Confetti } from "./Chrome";

export function DoneStep({
  number,
  text,
  onReset,
  stamp,
}: {
  number: string;
  text: string;
  onReset: () => void;
  stamp: string;
}) {
  return (
    <div className="fade-up relative space-y-4">
      <Confetti />
      <div className="text-center">
        <div className="pixel glow text-[clamp(1.1rem,5vw,1.9rem)] text-[var(--phos-bright)]">
          ГОТОВО ✓
        </div>
        <p className="mt-3 text-[0.85rem] text-[var(--phos-ink)]">{text}</p>
      </div>

      <div className="receipt mx-auto max-w-md">
        <Corners />
        <div className="flex items-center justify-between text-[0.58rem] font-bold tracking-[0.2em] text-[var(--phos-muted)] uppercase">
          <span>RETROBASE RECEIPT</span>
          <span className="flex items-center gap-1 text-[var(--ok)]">
            <CheckCheck size={12} /> принято
          </span>
        </div>
        <div className="divider my-3" />
        <dl className="space-y-1.5 text-[0.72rem]">
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--phos-muted)]">КУПОН</dt>
            <dd className="pixel text-[0.62rem] text-[var(--phos-bright)]">{number}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--phos-muted)]">ВРЕМЯ</dt>
            <dd className="text-[var(--phos-ink)]">{stamp}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--phos-muted)]">СТАТУС</dt>
            <dd className="text-[var(--ok)]">АКТИВИРОВАН + АНКЕТА</dd>
          </div>
        </dl>
        <div className="barcode mt-4" aria-hidden="true" />
        <p className="mt-2 text-center text-[0.55rem] tracking-[0.3em] text-[rgb(var(--phos-rgb)/0.6)]">
          {number.replace(/[^A-Z0-9]/g, "").padEnd(12, "0")}
        </p>
      </div>

      <Btn variant="primary" className="w-full" icon={<ArrowRight size={15} />} onClick={onReset}>
        Следующий купон
      </Btn>
    </div>
  );
}
