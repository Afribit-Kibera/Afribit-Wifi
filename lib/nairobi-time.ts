// Admin forms use <input type="datetime-local">, which sends wall-clock time with no zone,
// e.g. "2026-11-30T11:58". The server runs in UTC, so new Date() on that value is three
// hours late for Kibera. Mesh operates on Nairobi time (EAT, UTC+3, no daylight saving).
const LOCAL_DATETIME = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(:\d{2}(\.\d{1,3})?)?$/;

export function parseNairobiDateTime(value: string | undefined | null): Date | null {
  const text = value?.trim();
  if (!text) return null;
  const local = LOCAL_DATETIME.exec(text);
  const date = new Date(local ? `${local[1]}${local[2] ?? ":00"}+03:00` : text);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid date and time");
  return date;
}
