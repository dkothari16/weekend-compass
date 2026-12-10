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
