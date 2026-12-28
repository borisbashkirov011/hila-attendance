// Yearly turnover limit for an osek patur. Update when the Tax Authority publishes a new year.
const LIMITS: Record<number, number> = { 2025: 120000, 2026: 122833 };
const LATEST_YEAR = Math.max(...Object.keys(LIMITS).map(Number));

export function osekPaturLimit(year: number): number {
  return LIMITS[year] ?? LIMITS[LATEST_YEAR];
}

// False when the year's own limit is not known yet and the latest one is used instead.
export function isOsekPaturLimitKnown(year: number): boolean {
  return year in LIMITS;
}
