const USAGE_TIME_ZONE = 'America/Los_Angeles';
const usageDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: USAGE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** `YYYY-MM-DD` for the operator's reference time zone. */
export function pacificDateKey(date = new Date()): string {
  const parts = usageDateFormatter.formatToParts(date);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}
