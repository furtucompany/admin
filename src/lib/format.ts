// Dates and labels as wako's admin shows them (Addis Ababa time, en-GB).
export type EnquiryStatus = "new" | "in_progress" | "quoted" | "won" | "lost" | "spam";

export const STATUSES: EnquiryStatus[] = ["new", "in_progress", "quoted", "won", "lost", "spam"];

export const STATUS_LABEL: Record<EnquiryStatus, string> = {
  new: "New",
  in_progress: "In progress",
  quoted: "Quoted",
  won: "Won",
  lost: "Lost",
  spam: "Spam",
};

const dtf = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" });
const tf = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Addis_Ababa" });

type When = Date | string | null | undefined;
const toDate = (d: When) => (d ? (d instanceof Date ? d : new Date(d)) : null);

export const fmtDate = (d: When) => {
  const x = toDate(d);
  return x ? dtf.format(x) : "—";
};
export const fmtDateTime = (d: When) => {
  const x = toDate(d);
  return x ? `${dtf.format(x)}, ${tf.format(x)}` : "—";
};

export function timeAgo(d: Date | string, now: number) {
  const date = toDate(d) as Date;
  const s = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days} d ago`;
  return fmtDate(date);
}
