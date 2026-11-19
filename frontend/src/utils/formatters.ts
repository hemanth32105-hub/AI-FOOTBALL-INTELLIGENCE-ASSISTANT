/**
 * Formats football match minutes with standard stoppage-time notation.
 * e.g., Period 1 minute 47 -> "45+2'"
 * Period 2 minute 94 -> "90+4'"
 */
export function formatMatchMinute(minute: number, period: number): string {
  if (period === 1 && minute >= 45) {
    const extra = minute - 45;
    return extra > 0 ? `45+${extra}'` : `45'`;
  }
  if (period === 2 && minute >= 90) {
    const extra = minute - 90;
    return extra > 0 ? `90+${extra}'` : `90'`;
  }
  if (period === 3 && minute >= 105) {
    const extra = minute - 105;
    return extra > 0 ? `105+${extra}'` : `105'`;
  }
  if (period === 4 && minute >= 120) {
    const extra = minute - 120;
    return extra > 0 ? `120+${extra}'` : `120'`;
  }
  return `${minute}'`;
}
