const longDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export const isDate = (value: string) => /^\d{4}-\d\d-\d\d/.test(value);

/** Formats a Notion date. Noon avoids shifting the day across time zones. */
export const formatDate = (value?: string) =>
  value ? longDate.format(new Date(value.slice(0, 10) + "T12:00:00")) : "—";

/** Whether a Notion date is before today in the user's time zone. */
export function isPast(value: string, now = new Date()) {
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  return value.slice(0, 10) < today;
}

export function formatAge(timestamp: number, now = Date.now()) {
  const minutes = Math.floor((now - timestamp) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + " min ago";
  const hours = Math.floor(minutes / 60);
  return hours < 24
    ? hours + " hr ago"
    : formatDate(new Date(timestamp).toISOString());
}
