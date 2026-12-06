/** Blank or invalid text -> undefined, else a finite non-negative number. */
export function parseNum(text: string): number | undefined {
  const t = text.trim().replace(/,/g, '');
  if (!t) return undefined;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}
