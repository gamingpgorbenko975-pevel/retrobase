export const CODE_LENGTH = 13;

export const normalizeCode = (s: string) => s.replace(/\s+/g, "").toUpperCase();

/** Приводит номер купона (в том числе из QR-ссылки) к каноническому виду. */
export function normalizeNumber(raw: string): string {
  let v = raw.trim();
  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      v =
        u.searchParams.get("coupon") ||
        u.searchParams.get("n") ||
        u.pathname.split("/").filter(Boolean).pop() ||
        v;
    } catch {
      /* не URL — оставляем как есть */
    }
  }
  return v.replace(/\s+/g, "").replace(/^[№#]+/, "").toUpperCase();
}

/** Достаёт из OCR-текста до четырёх наиболее похожих на номер купона кандидатов. */
export function extractCandidates(text: string): string[] {
  const scores = new Map<string, number>();
  const add = (v: string, s: number) => scores.set(v, Math.max(s, scores.get(v) || 0));
  for (const rawLine of text.toUpperCase().split(/\n+/)) {
    let line = rawLine.trim();
    if (/^[\d\s-]+$/.test(line)) line = line.replace(/\s+/g, "");
    for (const t of line.match(/[A-ZА-ЯЁ0-9][A-ZА-ЯЁ0-9-]{2,}[A-ZА-ЯЁ0-9]/g) || []) {
      const digits = t.replace(/\D/g, "").length;
      if (digits < 3 || t.length > 64) continue;
      const bare = t.match(/^NO?-?(\d{3,})$/); // знак «№» читается как N или NO
      if (bare) add(bare[1], digits + 0.5);
      add(t, digits);
    }
  }
  return [...scores]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([v]) => v);
}
