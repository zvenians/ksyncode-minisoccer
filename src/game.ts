export type Game = {
  id: string;
  day: string;
  court: number;
  hr: number;
  duration: number;
  price: number;
  players: number;
  status: string;
};
export type Data = {
  fields: { base: number; note: string }[];
  slots: number[][];
  admin: boolean;
  mine: Game[];
  desk: Game[];
  log: { id: number; game: string; at_time: string; action: string }[];
};
export const date = (days = 0) =>
  new Date(Date.now() + 28800000 + days * 86400000).toISOString().slice(0, 10);
export const clock = (h: number) => String(h).padStart(2, "0") + ".00";
export const money = (x: number) => "Rp" + Math.ceil(x).toLocaleString("id-ID");
export const label = (d: string) =>
  new Date(d + "T12:00").toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const field = (c: number) => (c === 1 ? "Lapangan 01" : "Lapangan 02");
export const format = (c: number) =>
  c === 1 ? "7 vs 7 · 50 × 30 m" : "8 vs 8 · 60 × 40 m";
export const desc = (g: Game) =>
  [
    field(g.court),
    label(g.day),
    clock(g.hr) + "–" + clock(g.hr + g.duration) + " WITA",
  ].join(" · ");
export function save(name: string, body: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([body], {
      type: name.endsWith("ics") ? "text/calendar" : "text/csv",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function calendar(g: Game) {
  const time = (h: number) =>
    new Date(g.day + "T" + String(h).padStart(2, "0") + ":00:00+08:00")
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(".000", "");
  save(
    "main.ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ksyncode//Minisoccer//ID",
      "BEGIN:VEVENT",
      "UID:" + g.id + "@ksyncode",
      "DTSTAMP:" +
        new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
        "Z",
      "DTSTART:" + time(g.hr),
      "DTEND:" + time(g.hr + g.duration),
      "SUMMARY:Demo minisoccer ksyncode " + field(g.court),
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n"),
  );
}
export function costs(base: number, day: string, hr: number, duration: number) {
  return range(duration).reduce(
    (x, i) =>
      x +
      base +
      (hr + i >= 17 ? 150000 : 0) +
      ([6, 0].includes(new Date(day).getUTCDay()) ? 50000 : 0),
    0,
  );
}
