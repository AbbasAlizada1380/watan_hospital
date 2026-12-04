const dateFmt = new Intl.DateTimeFormat("fa-AF-u-ca-persian", { year: "numeric", month: "long", day: "numeric" });
const numFmt = new Intl.NumberFormat("fa-AF", { maximumFractionDigits: 2 });

/** "2026-12-05" → "۱۴ قوس ۱۴۰۵" (Solar Hijri, Afghan month names). */
export const formatDate = (value) => {
  if (!value) return "—";
  const d = typeof value === "string" && value.length === 10 ? new Date(`${value}T12:00:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
};

export const formatNumber = (n) => numFmt.format(Number(n || 0));
export const formatMoney = (n) => `${numFmt.format(Number(n || 0))} ؋`;

/** Today in local time as YYYY-MM-DD (for date inputs). */
export const todayISO = (offsetDays = 0) => {
  const d = new Date(Date.now() + offsetDays * 864e5);
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const monthStartISO = () => todayISO().slice(0, 8) + "01";

export const ageFrom = (dob) => {
  if (!dob) return "—";
  const b = new Date(dob);
  const n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) age--;
  return age >= 0 ? `${formatNumber(age)} سال` : "—";
};
