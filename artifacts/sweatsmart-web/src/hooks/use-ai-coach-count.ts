import { useLocalStorage } from "./use-local-storage";

export function useAICoachCount() {
  return useLocalStorage<number>("sweatsmart_ai_coach_count", 0);
}
