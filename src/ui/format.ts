export const money = (value: number) =>
  "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function duration(minutes: number) {
  if (minutes < 60) return minutes + " min";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours + " hr" + (rest ? " " + rest + " min" : "");
}
export const people = (group: number) =>
  group + (group === 1 ? " person" : " people");
