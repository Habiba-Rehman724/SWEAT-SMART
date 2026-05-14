import { useLocalStorage } from "./use-local-storage";

export type FoodItem = { name: string; calories: number };

export function useFood() {
  return useLocalStorage<Record<string, FoodItem[]>>("sweatsmart_food", {});
}
