import { useLocalStorage } from "./use-local-storage";

export function useBadges() {
  return useLocalStorage<Record<string, boolean>>("sweatsmart_badges", {});
}
