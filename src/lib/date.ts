/** YYYY-MM-DD in the phone's own time zone (toISOString would give the UTC
 *  date, which is still "yesterday" in India before 5:30 am). */
export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
