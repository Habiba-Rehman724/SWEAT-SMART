import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

type Tab = "login" | "register";

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();

  const [tab, setTab] = useState<Tab>("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin() {
    setError("");
    if (!loginForm.username || !loginForm.password) {
      setError("Please fill in all fields");
      return;
    }
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const ok = await login(loginForm.username, loginForm.password);
    setIsLoading(false);
    if (!ok) {
      setError("Invalid username or password. Please try again.");
    }
  }

  async function handleRegister() {
    setError("");
    const { name, username, email, password, confirmPassword } = registerForm;
    if (!name || !username || !email || !password) {
      setError("Please fill in all fields");
      return;
    }
    if (username.length < 3) {
      setError("Username must be at least 3 characters");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError("Username can only contain letters, numbers, and underscores");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setIsLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const ok = await register({ name, username, email, password });
    setIsLoading(false);
    if (!ok) {
      setError("Username or email already exists");
    }
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={["#00C896", "#00A87A"]}
          style={[styles.hero, { paddingTop: topPad + 40 }]}
        >
          <View style={styles.logoCircle}>
            <Ionicons name="fitness" size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.appName}>SweatSmart</Text>
          <Text style={styles.tagline}>Your personal wellness companion</Text>
        </LinearGradient>

        <View
          style={[
            styles.formContainer,
            {
              backgroundColor: colors.background,
              paddingBottom: insets.bottom + 32,
            },
          ]}
        >
          <View style={[styles.tabRow, { backgroundColor: colors.muted }]}>
            {(["login", "register"] as Tab[]).map((t) => (
              <TouchableOpacity
                key={t}
                style={[
                  styles.tabBtn,
                  tab === t && { backgroundColor: colors.card },
                ]}
                onPress={() => {
                  setTab(t);
                  setError("");
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color:
                        tab === t
                          ? colors.foreground
                          : colors.mutedForeground,
                    },
                    tab === t && styles.tabTextActive,
                  ]}
                >
                  {t === "login" ? "Sign In" : "Sign Up"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.destructive + "18" },
              ]}
            >
              <Ionicons
                name="alert-circle"
                size={16}
                color={colors.destructive}
              />
              <Text
                style={[styles.errorText, { color: colors.destructive }]}
              >
                {error}
              </Text>
            </View>
          ) : null}

          {tab === "login" ? (
            <View style={styles.form}>
              <Text style={[styles.formHeading, { color: colors.foreground }]}>
                Welcome back
              </Text>
              <Text style={[styles.formSub, { color: colors.mutedForeground }]}>
                Sign in with your username or email
              </Text>
              <InputField
                label="Username or Email"
                value={loginForm.username}
                onChangeText={(v) =>
                  setLoginForm((f) => ({ ...f, username: v }))
                }
                autoCapitalize="none"
                icon="person-outline"
                colors={colors}
              />
              <InputField
                label="Password"
                value={loginForm.password}
                onChangeText={(v) =>
                  setLoginForm((f) => ({ ...f, password: v }))
                }
                secureTextEntry={!showPassword}
                icon="lock-closed-outline"
                colors={colors}
                rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                onRightIconPress={() => setShowPassword(!showPassword)}
              />
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                ]}
                onPress={handleLogin}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Sign In</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={[styles.formHeading, { color: colors.foreground }]}>
                Create your account
              </Text>
              <Text style={[styles.formSub, { color: colors.mutedForeground }]}>
                Join SweatSmart to start your wellness journey
              </Text>
              <InputField
                label="Full Name"
                value={registerForm.name}
                onChangeText={(v) =>
                  setRegisterForm((f) => ({ ...f, name: v }))
                }
                icon="person-outline"
                colors={colors}
              />
              <InputField
                label="Username"
                value={registerForm.username}
                onChangeText={(v) =>
                  setRegisterForm((f) => ({ ...f, username: v.toLowerCase() }))
                }
                autoCapitalize="none"
                icon="at-outline"
                colors={colors}
                hint="Letters, numbers, underscores only"
              />
              <InputField
                label="Email Address"
                value={registerForm.email}
                onChangeText={(v) =>
                  setRegisterForm((f) => ({ ...f, email: v }))
                }
                autoCapitalize="none"
                keyboardType="email-address"
                icon="mail-outline"
                colors={colors}
              />
              <InputField
                label="Password"
                value={registerForm.password}
                onChangeText={(v) =>
                  setRegisterForm((f) => ({ ...f, password: v }))
                }
                secureTextEntry={!showPassword}
                icon="lock-closed-outline"
                colors={colors}
                rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                onRightIconPress={() => setShowPassword(!showPassword)}
                hint="At least 6 characters"
              />
              <InputField
                label="Confirm Password"
                value={registerForm.confirmPassword}
                onChangeText={(v) =>
                  setRegisterForm((f) => ({ ...f, confirmPassword: v }))
                }
                secureTextEntry={!showPassword}
                icon="lock-closed-outline"
                colors={colors}
              />
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { backgroundColor: colors.primary },
                ]}
                onPress={handleRegister}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Create Account</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InputField({
  label,
  value,
  onChangeText,
  secureTextEntry,
  autoCapitalize,
  keyboardType,
  icon,
  colors,
  rightIcon,
  onRightIconPress,
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences";
  keyboardType?: "default" | "email-address";
  icon: keyof typeof Ionicons.glyphMap;
  colors: any;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  hint?: string;
}) {
  return (
    <View style={styles.inputWrapper}>
      <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <View
        style={[
          styles.inputRow,
          { backgroundColor: colors.muted, borderColor: colors.border },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={colors.mutedForeground}
          style={styles.inputIcon}
        />
        <TextInput
          style={[styles.textInput, { color: colors.foreground }]}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          autoCapitalize={autoCapitalize ?? "sentences"}
          keyboardType={keyboardType ?? "default"}
          placeholderTextColor={colors.mutedForeground}
          autoCorrect={false}
        />
        {rightIcon && onRightIconPress && (
          <TouchableOpacity
            onPress={onRightIconPress}
            style={styles.rightIconBtn}
          >
            <Ionicons
              name={rightIcon}
              size={18}
              color={colors.mutedForeground}
            />
          </TouchableOpacity>
        )}
      </View>
      {hint && (
        <Text style={[styles.hintText, { color: colors.mutedForeground }]}>
          {hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  hero: { alignItems: "center", paddingBottom: 40, paddingHorizontal: 24 },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  appName: {
    fontSize: 34,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
  },
  formContainer: { flex: 1, paddingHorizontal: 24, paddingTop: 28 },
  tabRow: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 9,
  },
  tabText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  tabTextActive: { fontFamily: "Inter_700Bold" },
  formHeading: { fontSize: 22, fontFamily: "Inter_700Bold" },
  formSub: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 4, marginBottom: 8 },
  form: { gap: 16 },
  inputWrapper: { gap: 6 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  hintText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
  },
  inputIcon: { marginRight: 10 },
  textInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  rightIconBtn: { padding: 4 },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
});
