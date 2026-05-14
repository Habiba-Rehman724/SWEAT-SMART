import { useLocalStorage } from "./use-local-storage";

export type WeightLog = {
  date: string;
  weightKg: number;
};

export function useWeightLog() {
  return useLocalStorage<WeightLog[]>("sweatsmart_weight_log", []);
}
