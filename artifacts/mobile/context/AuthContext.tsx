import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface User {
  id: string;
  name: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

const GUEST_USER_KEY = "sweatsmart_guest_user";
const DEFAULT_GUEST: User = { id: "guest", name: "SweatSmart User" };

const AuthContext = createContext<AuthContextValue>({
  user: DEFAULT_GUEST,
  isLoading: false,
  updateProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadOrCreateGuest();
  }, []);

  async function loadOrCreateGuest() {
    try {
      const stored = await AsyncStorage.getItem(GUEST_USER_KEY);
      if (stored) {
        setUser(JSON.parse(stored));
      } else {
        await AsyncStorage.setItem(GUEST_USER_KEY, JSON.stringify(DEFAULT_GUEST));
        setUser(DEFAULT_GUEST);
      }
    } catch {
      setUser(DEFAULT_GUEST);
    } finally {
      setIsLoading(false);
    }
  }

  async function updateProfile(data: Partial<User>) {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    try {
      await AsyncStorage.setItem(GUEST_USER_KEY, JSON.stringify(updated));
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
