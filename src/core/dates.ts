export const day = (s: string) => Date.parse(s + "T00:00:00Z") / 86400000;
export const nights = (a: string, b: string) => day(b) - day(a);
export const addDays = (s: string, n: number) =>
  new Date((day(s) + n) * 86400000).toISOString().slice(0, 10);
export const formatDate = (s: string) =>
  new Date(s + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
