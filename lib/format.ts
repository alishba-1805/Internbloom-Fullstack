export function formatStipend(stipend: number) {
  if (stipend === 0) return "Unpaid";
  return `PKR ${stipend.toLocaleString("en-PK")} / month`;
}

export function displayDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi",
  }).format(date);
}
