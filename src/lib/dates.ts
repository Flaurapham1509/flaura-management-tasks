export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function dkey(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

export function today(): string {
  return dkey(new Date());
}

export function ago(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

export function addD(s: string, n: number): string {
  const d = new Date(s + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return dkey(d);
}

export function mon(s: string): string {
  const day = new Date(s + 'T00:00:00').getDay();
  return addD(s, -((day + 6) % 7));
}

/** Exact UTC day number for ISO YYYY-MM-DD strings (avoids DST fractional days). */
export function dayNum(s: string): number {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
}

export function fmtDate(s: string, opts: Intl.DateTimeFormatOptions): string {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-US', opts);
}
