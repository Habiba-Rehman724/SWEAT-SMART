import { useLocalStorage } from "./use-local-storage";

export type MealPlan = {
  date: string;
  plan: any; // We can type this better later
};

export function useMealPlans() {
  return useLocalStorage<MealPlan[]>("sweatsmart_meal_plans", []);
}
