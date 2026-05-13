import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MetricCard } from "@/components/MetricCard";
import { ProgressRing } from "@/components/ProgressRing";
import { SimpleLineChart } from "@/components/SimpleLineChart";
import { useAuth } from "@/context/AuthContext";
import { useHealth } from "@/context/HealthContext";
import { useColors } from "@/hooks/useColors";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { data, getTodayLog, getRecentLogs } = useHealth();

  const today = getTodayLog();
  const recentLogs = getRecentLogs(14);

  const profile = data?.profile;

  const bmi = useMemo(() => {
    if (!profile) return 0;
    const hm = profile.height / 100;
    return +(profile.weight / (hm * hm)).toFixed(1);
  }, [profile]);

  const bmiCategory =
    bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";

  const bmr = useMemo(() => {
    if (!profile) return 0;
    const bmrVal =
      profile.gender === "female"
        ? 655 + 9.563 * profile.weight + 1.85 * profile.height - 4.676 * profile.age
        : 88.36 + 13.4 * profile.weight + 4.8 * profile.height - 5.7 * profile.age;
    const multiplier =
      { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 }[profile.activityLevel] ?? 1.55;
    return Math.round(bmrVal * multiplier);
  }, [profile]);

  const waterProgress = Math.min(today.water / 2000, 1);
  const caloriesProgress = today.calories ? Math.min(today.calories / bmr, 1) : 0;
  const sleepProgress = today.sleep ? Math.min(today.sleep / 8, 1) : 0;

  const weightData = recentLogs
    .filter((l) => l.weight)
    .map((l) => ({
      label: l.date.slice(5),
      value: l.weight!,
    }));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomPad + 120 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#00C896", "#00A87A"]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.greeting}>{greeting},</Text>
            <Text style={styles.userName}>{user?.name ?? "there"}</Text>
          </View>
          <TouchableOpacity
            style={styles.streakBadge}
            onPress={() => router.push("/(tabs)/wellness")}
          >
            <Ionicons name="flame" size={18} color="#FF7043" />
            <Text style={styles.streakText}>{data?.currentStreak ?? 0}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.ringRow}>
          <RingItem
            label="Water"
            progress={waterProgress}
            display={`${Math.round(today.water / 1000 * 10) / 10}L`}
            sublabel={`/ 2.0L`}
            color="#60A5FA"
          />
          <RingItem
            label="Calories"
            progress={caloriesProgress}
            display={today.calories ? `${today.calories}` : "0"}
            sublabel={`/ ${bmr} kcal`}
            color="#F59E0B"
          />
          <RingItem
            label="Sleep"
            progress={sleepProgress}
            display={today.sleep ? `${today.sleep}h` : "—"}
            sublabel="/ 8h"
            color="#A78BFA"
          />
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Health Metrics</Text>
        <View style={styles.metricsGrid}>
          <MetricCard
            title="BMI"
            value={bmi}
            subtitle={bmiCategory}
            icon="body-outline"
            iconColor={colors.home}
          />
          <MetricCard
            title="Target Calories"
            value={bmr}
            unit="kcal"
            subtitle="Daily TDEE"
            icon="flame-outline"
            iconColor="#F59E0B"
          />
        </View>
        <View style={styles.metricsGrid}>
          <MetricCard
            title="Weight"
            value={profile?.weight ?? 0}
            unit="kg"
            icon="scale-outline"
            iconColor={colors.calculators}
          />
          <MetricCard
            title="Workouts"
            value={data?.totalWorkouts ?? 0}
            subtitle="Total completed"
            icon="barbell-outline"
            iconColor={colors.fitness}
          />
        </View>
      </View>

      {weightData.length >= 2 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Weight Trend</Text>
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <SimpleLineChart
              data={weightData}
              color={colors.home}
              height={130}
              width={320}
              unit="kg"
            />
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Today's Activity</Text>
        {today.exercises.length === 0 ? (
          <TouchableOpacity
            style={[styles.emptyActivity, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push("/(tabs)/fitness")}
          >
            <Ionicons name="add-circle-outline" size={28} color={colors.primary} />
            <Text style={[styles.emptyActivityText, { color: colors.mutedForeground }]}>
              No exercises logged yet — tap to add
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.exerciseList}>
            {today.exercises.slice(0, 3).map((ex, i) => (
              <View
                key={i}
                style={[styles.exerciseItem, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.exerciseDot, { backgroundColor: colors.primary }]} />
                <View style={styles.exerciseInfo}>
                  <Text style={[styles.exerciseName, { color: colors.foreground }]}>{ex.name}</Text>
                  <Text style={[styles.exerciseMeta, { color: colors.mutedForeground }]}>
                    {ex.duration} min · {ex.calories} kcal
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {(data?.challenges ?? []).filter((c) => !c.completed).length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Active Challenges</Text>
          {(data?.challenges ?? [])
            .filter((c) => !c.completed)
            .slice(0, 2)
            .map((challenge) => (
              <View
                key={challenge.id}
                style={[styles.challengeCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.challengeHeader}>
                  <Text style={[styles.challengeName, { color: colors.foreground }]}>
                    {challenge.name}
                  </Text>
                  <Text style={[styles.challengeProgress, { color: colors.primary }]}>
                    {challenge.current}/{challenge.target} {challenge.unit}
                  </Text>
                </View>
                <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: colors.primary,
                        width: `${Math.min((challenge.current / challenge.target) * 100, 100)}%` as any,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
        </View>
      )}
    </ScrollView>
  );
}

function RingItem({
  label,
  progress,
  display,
  sublabel,
  color,
}: {
  label: string;
  progress: number;
  display: string;
  sublabel: string;
  color: string;
}) {
  return (
    <View style={styles.ringItem}>
      <ProgressRing
        progress={progress}
        size={72}
        strokeWidth={7}
        color={color}
        label={display}
        sublabel={sublabel}
      />
      <Text style={styles.ringLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  greeting: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
  },
  userName: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#FFFFFF",
    marginTop: 2,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  streakText: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  ringRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  ringItem: {
    alignItems: "center",
    gap: 8,
  },
  ringLabel: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  metricsGrid: {
    flexDirection: "row",
    gap: 12,
  },
  chartCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  emptyActivity: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    gap: 10,
    flexDirection: "row",
    justifyContent: "center",
  },
  emptyActivityText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  exerciseList: { gap: 8 },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  exerciseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  exerciseMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  challengeCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  challengeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  challengeName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  challengeProgress: { fontSize: 13, fontFamily: "Inter_700Bold" },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
});
