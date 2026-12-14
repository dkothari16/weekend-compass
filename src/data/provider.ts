import rows from "./pune.json";
import type { Place } from "../planner/planner";
export interface PlaceProvider {
  listPlaces(): Promise<Place[]>;
}
// A remote provider can implement this same interface using a server-side adapter.
export const demoProvider: PlaceProvider = {
  async listPlaces() {
    return rows as Place[];
  },
};

export const serverProvider: PlaceProvider = {
  async listPlaces() {
    const response = await fetch("/api/places");
    if (!response.ok) throw new Error("Places unavailable");
    const data = await response.json();
    if (!data.demo || !Array.isArray(data.places))
      throw new Error("Invalid dataset");
    return data.places;
  },
};
