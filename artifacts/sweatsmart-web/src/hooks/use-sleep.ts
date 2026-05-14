import { useLocalStorage } from "./use-local-storage";

export type SleepLog = {
  id: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  quality: number;
  notes: string;
};

export function useSleep() {
  return useLocalStorage<SleepLog[]>("sweatsmart_sleep", []);
}
