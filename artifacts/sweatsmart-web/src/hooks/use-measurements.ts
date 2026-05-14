import { useLocalStorage } from "./use-local-storage";

export type Measurements = {
  date: string;
  waistCm?: number;
  hipCm?: number;
  chestCm?: number;
  armCm?: number;
};

export function useMeasurements() {
  return useLocalStorage<Measurements[]>("sweatsmart_measurements", []);
}
