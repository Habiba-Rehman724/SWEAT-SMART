import { useLocalStorage } from "./use-local-storage";

export function useWater() {
  return useLocalStorage<Record<string, number>>("sweatsmart_water", {});
}
