import gallery from "../data/gallery.json";
type Shot = { label: string; src: string };
const trips: Record<number, Shot[]> = gallery.trips;
const cafes: Record<string, Shot[]> = gallery.cafes;
const primary: Record<string, number> = {
  A2: 8,
  A3: 9,
  A4: 1,
  A6: 14,
  A7: 15,
  A8: 16,
  A9: 17,
  A10: 18,
  A11: 19,
  A13: 20,
  A14: 21,
  A15: 22,
  B4: 7,
  B5: 10,
  B6: 11,
  B7: 6,
  B9: 4,
  B10: 5,
  B11: 13,
  B12: 12,
  X1: 2,
};
export function stopPhoto(id: string) {
  return cafes[id]?.[0] ?? trips[primary[id]]?.[0];
}
