import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  createdAt: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

interface RegisterData {
  username: string;
  email: string;
  name: string;
  password: string;
}

interface StoredUser extends User {
  passwordHash: string;
}

const USERS_KEY = "fitlife_users";
const CURRENT_USER_KEY = "fitlife_current_user";

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  login: async () => false,
  register: async () => false,
  logout: async () => {},
  updateProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  async function loadCurrentUser() {
    try {
      const userId = await AsyncStorage.getItem(CURRENT_USER_KEY);
      if (userId) {
        const usersJson = await AsyncStorage.getItem(USERS_KEY);
        const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
        const found = users.find((u) => u.id === userId);
        if (found) {
          const { passwordHash: _ph, ...userWithoutPass } = found;
          setUser(userWithoutPass);
        }
      }
    } catch (e) {
      console.error("Load user error:", e);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(username: string, password: string): Promise<boolean> {
    try {
      const usersJson = await AsyncStorage.getItem(USERS_KEY);
      const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
      const found = users.find(
        (u) =>
          (u.username === username || u.email === username) &&
          u.passwordHash === simpleHash(password)
      );
      if (!found) return false;
      const { passwordHash: _ph, ...userWithoutPass } = found;
      setUser(userWithoutPass);
      await AsyncStorage.setItem(CURRENT_USER_KEY, found.id);
      return true;
    } catch {
      return false;
    }
  }

  async function register(data: RegisterData): Promise<boolean> {
    try {
      const usersJson = await AsyncStorage.getItem(USERS_KEY);
      const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
      const exists = users.find(
        (u) => u.username === data.username || u.email === data.email
      );
      if (exists) return false;

      const id =
        Date.now().toString() + Math.random().toString(36).substr(2, 6);
      const newUser: StoredUser = {
        id,
        username: data.username,
        email: data.email,
        name: data.name,
        createdAt: new Date().toISOString(),
        passwordHash: simpleHash(data.password),
      };
      users.push(newUser);
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
      const { passwordHash: _ph, ...userWithoutPass } = newUser;
      setUser(userWithoutPass);
      await AsyncStorage.setItem(CURRENT_USER_KEY, id);
      return true;
    } catch {
      return false;
    }
  }

  async function logout() {
    setUser(null);
    await AsyncStorage.removeItem(CURRENT_USER_KEY);
  }

  async function updateProfile(data: Partial<User>) {
    if (!user) return;
    try {
      const usersJson = await AsyncStorage.getItem(USERS_KEY);
      const users: StoredUser[] = usersJson ? JSON.parse(usersJson) : [];
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx !== -1) {
        users[idx] = { ...users[idx], ...data };
        await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
        setUser({ ...user, ...data });
      }
    } catch (e) {
      console.error("Update profile error:", e);
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
