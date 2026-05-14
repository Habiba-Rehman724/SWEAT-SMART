import { useLocalStorage } from "./use-local-storage";

export type Workout = {
  id: string;
  date: string;
  name: string;
  duration: number;
  type: string;
  exercises?: any[];
};

export function useWorkouts() {
  return useLocalStorage<Workout[]>("sweatsmart_workouts", []);
}
