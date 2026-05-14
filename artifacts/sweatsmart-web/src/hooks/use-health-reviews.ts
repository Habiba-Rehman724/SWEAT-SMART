import { useLocalStorage } from "./use-local-storage";

export type HealthReview = {
  id: string;
  date: string;
  energyLevel: number;
  symptoms: string[];
  notes: string;
};

export function useHealthReviews() {
  return useLocalStorage<HealthReview[]>("sweatsmart_health_reviews", []);
}
