import { useLocalStorage } from "./use-local-storage";

export function useChallenges() {
  return useLocalStorage<Record<string, Record<string, boolean>>>("sweatsmart_challenges", {});
}
