import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";

export interface HealthProfile {
  age: number;
  weight: number;
  height: number;
  gender: "male" | "female" | "other";
  activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active";
  goal: "lose_weight" | "maintain" | "gain_muscle";
  medicalConditions: string[];
  medications: string[];
  dietaryRestrictions: string[];
  fatDistribution: "apple" | "pear" | "hourglass" | "rectangle" | "inverted_triangle" | null;
  targetAreas: string[];
}

export interface ExerciseLog {
  name: string;
  duration: number;
  calories: number;
  area: string;
}

export interface DailyLog {
  date: string;
  weight?: number;
  calories?: number;
  protein?: number;
  water: number;
  sleep?: number;
  sleepQuality?: "poor" | "fair" | "good" | "excellent";
  stressLevel?: number;
  mood?: number;
  energyLevel?: number;
  symptoms?: string[];
  dailyNotes?: string;
  exercises: ExerciseLog[];
  hydrationLogs: number[];
  mindfulnessMinutes?: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: boolean;
  earnedDate?: string;
}

export interface Challenge {
  id: string;
  name: string;
  description: string;
  target: number;
  current: number;
  unit: string;
  endDate: string;
  completed: boolean;
}

export interface HealthData {
  profile: HealthProfile;
  logs: DailyLog[];
  badges: Badge[];
  challenges: Challenge[];
  currentStreak: number;
  longestStreak: number;
  totalWorkouts: number;
}

const defaultProfile: HealthProfile = {
  age: 25,
  weight: 70,
  height: 170,
  gender: "male",
  activityLevel: "moderate",
  goal: "maintain",
  medicalConditions: [],
  medications: [],
  dietaryRestrictions: [],
  fatDistribution: null,
  targetAreas: [],
};

const defaultBadges: Badge[] = [
  { id: "first_login", name: "First Step", description: "Joined SweatSmart", icon: "star", earned: true, earnedDate: new Date().toISOString() },
  { id: "streak_7", name: "Week Warrior", description: "7 day streak", icon: "flame", earned: false },
  { id: "streak_30", name: "Monthly Master", description: "30 day streak", icon: "trophy", earned: false },
  { id: "workouts_10", name: "Fitness Fan", description: "Completed 10 workouts", icon: "fitness", earned: false },
  { id: "workouts_50", name: "Iron Will", description: "Completed 50 workouts", icon: "barbell", earned: false },
  { id: "water_goal", name: "Hydration Hero", description: "Hit water goal 7 days", icon: "water", earned: false },
  { id: "sleep_goal", name: "Sleep Champion", description: "8hrs sleep 5 days", icon: "moon", earned: false },
  { id: "mindful", name: "Inner Peace", description: "10 mindfulness sessions", icon: "leaf", earned: false },
];

const defaultChallenges: Challenge[] = [
  {
    id: "c1",
    name: "10K Steps Challenge",
    description: "Walk 10,000 steps daily for a week",
    target: 7,
    current: 0,
    unit: "days",
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    completed: false,
  },
  {
    id: "c2",
    name: "Hydration Challenge",
    description: "Drink 8 glasses of water daily for 5 days",
    target: 5,
    current: 0,
    unit: "days",
    endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    completed: false,
  },
  {
    id: "c3",
    name: "30-Day Fitness",
    description: "Exercise at least 30 minutes daily",
    target: 30,
    current: 0,
    unit: "days",
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    completed: false,
  },
];

interface HealthContextValue {
  data: HealthData | null;
  isLoading: boolean;
  updateProfile: (profile: Partial<HealthProfile>) => Promise<void>;
  logToday: (log: Partial<DailyLog>) => Promise<void>;
  addWater: (amount: number) => Promise<void>;
  addExercise: (exercise: ExerciseLog) => Promise<void>;
  getTodayLog: () => DailyLog;
  getRecentLogs: (days: number) => DailyLog[];
  updateChallenge: (challengeId: string, progress: number) => Promise<void>;
}

const HealthContext = createContext<HealthContextValue>({
  data: null,
  isLoading: true,
  updateProfile: async () => {},
  logToday: async () => {},
  addWater: async () => {},
  addExercise: async () => {},
  getTodayLog: () => ({ date: "", water: 0, exercises: [], hydrationLogs: [] }),
  getRecentLogs: () => [],
  updateChallenge: async () => {},
});

function getHealthKey(userId: string) {
  return `sweatsmart_health_${userId}`;
}

function getTodayDateStr() {
  return new Date().toISOString().split("T")[0];
}

export function HealthProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [data, setData] = useState<HealthData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadData(user.id);
    } else {
      setData(null);
      setIsLoading(false);
    }
  }, [user]);

  async function loadData(userId: string) {
    setIsLoading(true);
    try {
      const key = getHealthKey(userId);
      const json = await AsyncStorage.getItem(key);
      if (json) {
        setData(JSON.parse(json));
      } else {
        const initial: HealthData = {
          profile: defaultProfile,
          logs: [],
          badges: defaultBadges,
          challenges: defaultChallenges,
          currentStreak: 0,
          longestStreak: 0,
          totalWorkouts: 0,
        };
        setData(initial);
        await AsyncStorage.setItem(key, JSON.stringify(initial));
      }
    } catch (e) {
      console.error("Load health data error:", e);
    } finally {
      setIsLoading(false);
    }
  }

  async function saveData(newData: HealthData) {
    if (!user) return;
    try {
      await AsyncStorage.setItem(getHealthKey(user.id), JSON.stringify(newData));
      setData(newData);
    } catch (e) {
      console.error("Save health data error:", e);
    }
  }

  async function updateProfile(profile: Partial<HealthProfile>) {
    if (!data) return;
    const newData = { ...data, profile: { ...data.profile, ...profile } };
    await saveData(newData);
  }

  function getTodayLog(): DailyLog {
    if (!data) return { date: getTodayDateStr(), water: 0, exercises: [], hydrationLogs: [] };
    const today = getTodayDateStr();
    return data.logs.find((l) => l.date === today) ?? { date: today, water: 0, exercises: [], hydrationLogs: [] };
  }

  function getRecentLogs(days: number): DailyLog[] {
    if (!data) return [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return data.logs
      .filter((l) => new Date(l.date) >= cutoff)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  async function logToday(log: Partial<DailyLog>) {
    if (!data) return;
    const today = getTodayDateStr();
    const existing = data.logs.find((l) => l.date === today) ?? {
      date: today,
      water: 0,
      exercises: [],
      hydrationLogs: [],
    };
    const updated = { ...existing, ...log };
    const logs = data.logs.filter((l) => l.date !== today);
    logs.push(updated);

    let streak = data.currentStreak;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yd = yesterday.toISOString().split("T")[0];
    if (!data.logs.find((l) => l.date === yd)) streak = 1;
    else streak = data.currentStreak + 1;

    const newData = {
      ...data,
      logs,
      currentStreak: streak,
      longestStreak: Math.max(streak, data.longestStreak),
    };
    await saveData(newData);
  }

  async function addWater(amount: number) {
    if (!data) return;
    const today = getTodayDateStr();
    const existing = data.logs.find((l) => l.date === today) ?? {
      date: today,
      water: 0,
      exercises: [],
      hydrationLogs: [],
    };
    const updated = {
      ...existing,
      water: existing.water + amount,
      hydrationLogs: [...existing.hydrationLogs, amount],
    };
    const logs = data.logs.filter((l) => l.date !== today);
    logs.push(updated);
    await saveData({ ...data, logs });
  }

  async function addExercise(exercise: ExerciseLog) {
    if (!data) return;
    const today = getTodayDateStr();
    const existing = data.logs.find((l) => l.date === today) ?? {
      date: today,
      water: 0,
      exercises: [],
      hydrationLogs: [],
    };
    const updated = {
      ...existing,
      exercises: [...existing.exercises, exercise],
    };
    const logs = data.logs.filter((l) => l.date !== today);
    logs.push(updated);
    const newData = {
      ...data,
      logs,
      totalWorkouts: data.totalWorkouts + 1,
    };
    await saveData(newData);
  }

  const updateChallenge = useCallback(
    async (challengeId: string, progress: number) => {
      if (!data) return;
      const challenges = data.challenges.map((c) => {
        if (c.id !== challengeId) return c;
        const current = Math.min(c.current + progress, c.target);
        return { ...c, current, completed: current >= c.target };
      });
      await saveData({ ...data, challenges });
    },
    [data]
  );

  return (
    <HealthContext.Provider
      value={{
        data,
        isLoading,
        updateProfile,
        logToday,
        addWater,
        addExercise,
        getTodayLog,
        getRecentLogs,
        updateChallenge,
      }}
    >
      {children}
    </HealthContext.Provider>
  );
}

export function useHealth() {
  return useContext(HealthContext);
}
