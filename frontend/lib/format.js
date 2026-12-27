const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const calendar = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "just now", "5 minutes ago", "yesterday", then a plain date. */
export function formatTime(value) {
  const date = new Date(value);
  const minutes = Math.round((date - Date.now()) / 60_000);

  if (minutes > -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -60 * 24) return relative.format(Math.round(minutes / 60), "hour");
  if (minutes > -60 * 24 * 7) {
    return relative.format(Math.round(minutes / 60 / 24), "day");
  }
  return calendar.format(date);
}
