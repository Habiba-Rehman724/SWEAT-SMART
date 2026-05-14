import { useLocalStorage } from "./use-local-storage";

export type Profile = {
  name: string;
  age: number;
  gender: string;
  heightCm: number;
  weightKg: number;
  activityLevel: string;
  goal: string;
  conditions: string;
  units: "metric" | "imperial";
};

export function useProfile() {
  return useLocalStorage<Profile | null>("sweatsmart_profile", null);
}
