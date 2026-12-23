import type { Reply } from "./api";

/**
 * Локальный стенд вместо Google Apps Script. Повторяет те же статусы ответа,
 * чтобы весь сценарий (проверка → шифр → анкета) работал без сервера.
 */
const DEMO_KEY = "retrobase-demo-state";
export const DEMO_FLAG = "retrobase-demo-enabled";
const MAX_ATTEMPTS = 3;
const LOCK_MINUTES = 15;

export type DemoCoupon = { number: string; code: string; label: string };

export const DEMO_COUPONS: DemoCoupon[] = [
  { number: "RB-0001", code: "RETROBASE2077", label: "свободен" },
  { number: "RB-0002", code: "GREENSCREEN13", label: "свободен" },
  { number: "RB-2077", code: "PHOSPHOR-GLOW", label: "свободен" },
  { number: "RB-0003", code: "ALREADY-USED1", label: "уже активирован" },
];

type DemoState = {
  activated: Record<string, { token: string; submitted: boolean; at: number }>;
  attempts: Record<string, number>;
  locks: Record<string, number>;
};

function seed(): DemoState {
  return {
    activated: { "RB-0003": { token: "demo-used", submitted: true, at: Date.now() - 86400000 } },
    attempts: {},
    locks: {},
  };
}

function read(): DemoState {
  try {
    const raw = JSON.parse(localStorage.getItem(DEMO_KEY) || "null");
    if (raw && raw.activated) return { ...seed(), ...raw, activated: { ...seed().activated, ...raw.activated } };
  } catch {
    /* повреждённое состояние — начинаем заново */
  }
  return seed();
}

function write(s: DemoState) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function resetDemo() {
  write(seed());
}

export function demoStatus(number: string): "free" | "activated" | "locked" | "unknown" {
  const s = read();
  const known = DEMO_COUPONS.some((c) => c.number === number);
  if (!known) return "unknown";
  if ((s.locks[number] || 0) > Date.now()) return "locked";
  if (s.activated[number]) return "activated";
  return "free";
}

export function demoCodeFor(number: string): string | undefined {
  return DEMO_COUPONS.find((c) => c.number === number)?.code;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const norm = (v: unknown) => String(v ?? "").trim().toUpperCase();

export async function demoApi(action: string, data: Record<string, unknown>): Promise<Reply> {
  await wait(420 + Math.random() * 380);
  const s = read();
  const number = norm(data.number);

  if (action === "check") {
    if (!DEMO_COUPONS.some((c) => c.number === number)) return { status: "not_found", number };
    const lock = s.locks[number] || 0;
    if (lock > Date.now()) {
      return { status: "locked", number, minutes: Math.max(1, Math.ceil((lock - Date.now()) / 60000)) };
    }
    const rec = s.activated[number];
    if (rec) {
      if (data.token && data.token === rec.token && !rec.submitted) return { status: "resume", number };
      return { status: "activated", number };
    }
    return { status: "ok", number };
  }

  if (action === "activate") {
    const coupon = DEMO_COUPONS.find((c) => c.number === number);
    if (!coupon) return { status: "not_found", number };
    const lock = s.locks[number] || 0;
    if (lock > Date.now()) {
      return { status: "locked", number, minutes: Math.max(1, Math.ceil((lock - Date.now()) / 60000)) };
    }
    if (s.activated[number]) return { status: "activated", number };
    if (norm(data.code) !== coupon.code) {
      const used = (s.attempts[number] || 0) + 1;
      s.attempts[number] = used;
      if (used >= MAX_ATTEMPTS) {
        s.locks[number] = Date.now() + LOCK_MINUTES * 60000;
        s.attempts[number] = 0;
        write(s);
        return { status: "locked", number, minutes: LOCK_MINUTES };
      }
      write(s);
      return { status: "wrong_code", number, attemptsLeft: MAX_ATTEMPTS - used };
    }
    const token = "demo-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    s.activated[number] = { token, submitted: false, at: Date.now() };
    s.attempts[number] = 0;
    write(s);
    return { status: "ok", number, token };
  }

  if (action === "submit") {
    const entry = Object.entries(s.activated).find(([, v]) => v.token === data.token);
    if (!entry) {
      return { status: "error", message: "Сессия активации истекла. Проверьте купон ещё раз.", expired: true };
    }
    entry[1].submitted = true;
    write(s);
    return { status: "ok", number: entry[0] };
  }

  return { status: "error", message: "Неизвестное действие: " + action };
}
