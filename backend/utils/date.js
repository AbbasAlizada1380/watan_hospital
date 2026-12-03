/** YYYY-MM-DD in the server's local timezone (not UTC). */
export const isoDate = (d = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const today = () => isoDate(new Date());
