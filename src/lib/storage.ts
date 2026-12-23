export const STORAGE_KEY = "coupon-pending";

export type Pending = { number: string; token: string };

/** Активации, по которым анкета ещё не отправлена — их можно дозаполнить на этом же устройстве. */
export function readPending(): Pending[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(v) ? v.filter((p) => p && typeof p.number === "string") : [];
  } catch {
    return [];
  }
}

export function writePending(num: string, key?: string) {
  try {
    const rest = readPending().filter((p) => p.number !== num);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(key ? [...rest, { number: num, token: key }] : rest),
    );
  } catch {
    /* приватный режим / переполнение — не критично */
  }
}
