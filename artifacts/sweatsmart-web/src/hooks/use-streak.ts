import { useLocalStorage } from "./use-local-storage";

export type Streak = {
  lastDate: string | null;
  count: number;
};

export function useStreak() {
  return useLocalStorage<Streak>("sweatsmart_streak", { lastDate: null, count: 0 });
}
