/**
 * Formatters. Indian numbering is not a cosmetic choice here — a turnover
 * certificate reads "₹42,00,00,000" and the officer compares it by eye against
 * an ITR. Rendering it as "420,000,000" would break that comparison.
 */

/** 42000000 → "42,00,00,000" (lakh/crore grouping). */
export function inrGroup(value: number): string {
  const neg = value < 0;
  const digits = Math.abs(Math.trunc(value)).toString();
  if (digits.length <= 3) return (neg ? '-' : '') + digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}${grouped},${last3}`;
}

/** 42000000 → "₹42,00,00,000". */
export function inr(value: number): string {
  return `₹${inrGroup(value)}`;
}

/** 42000000 → "₹42.0 crore"; 420000 → "₹4.2 lakh". */
export function inrScale(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(2).replace(/\.00$/, '')} crore`;
  if (abs >= 1_00_000) return `₹${(value / 1_00_000).toFixed(2).replace(/\.00$/, '')} lakh`;
  return inr(value);
}

const IST = 'Asia/Kolkata';

/** "14 Sep 2026 10:42:11 IST" — the form an audit trail needs. */
export function istTimestamp(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: IST,
  });
  const time = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: IST,
  });
  return `${date} ${time} IST`;
}

/** "14 Sep 2026". */
export function istDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: IST,
  });
}

/** 161000 → "2m 41s". Run elapsed time, as the run-status strip reads it. */
export function elapsed(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

/** Hashes are shown truncated but never invented: head…tail of the real value. */
export function shortHash(hash: string, head = 8, tail = 4): string {
  if (hash.length <= head + tail + 1) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}

/** 0.62 → "0.62". Forensic probabilities are two-decimal, never percentages:
 *  a percentage reads as a verdict, a probability reads as a measurement. */
export function probability(p: number): string {
  return p.toFixed(2);
}

/** +0.24 → "+0.24" — SHAP and detector contributions carry their sign. */
export function signed(value: number, digits = 2): string {
  const s = value.toFixed(digits);
  return value > 0 ? `+${s}` : s;
}

export function percent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}
