import { useLocalStorage } from "./use-local-storage";

export function useBreathingSessions() {
  return useLocalStorage<number>("sweatsmart_breathing_sessions", 0);
}
