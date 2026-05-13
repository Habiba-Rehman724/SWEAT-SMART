import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHealth } from "@/context/HealthContext";
import { useColors } from "@/hooks/useColors";

type Tab = "library" | "workout" | "ai_workout" | "log";

interface GeneratedWorkout {
  plan: string;
  exercises: {
    name: string;
    sets?: number;
    reps?: string;
    duration?: string;
    targetArea: string;
    instructions: string;
  }[];
}

const EXERCISE_LIBRARY = {
  "Core": [
    { name: "Plank", duration: "30-60s", calories: 5, instructions: "Hold straight body position on forearms" },
    { name: "Crunches", reps: "15-20", calories: 8, instructions: "Curl upper body toward knees" },
    { name: "Mountain Climbers", duration: "30s", calories: 10, instructions: "Alternate driving knees to chest in plank" },
    { name: "Russian Twists", reps: "20", calories: 8, instructions: "Rotate torso side to side while seated" },
  ],
  "Upper Body": [
    { name: "Push-ups", reps: "10-15", calories: 8, instructions: "Lower chest to floor, push back up" },
    { name: "Dips", reps: "10-12", calories: 6, instructions: "Use chair edge, lower and raise body" },
    { name: "Superman", reps: "15", calories: 5, instructions: "Lie face down, lift arms and legs simultaneously" },
  ],
  "Lower Body": [
    { name: "Squats", reps: "15-20", calories: 10, instructions: "Feet shoulder-width, lower until thighs parallel to floor" },
    { name: "Lunges", reps: "10 each leg", calories: 8, instructions: "Step forward, lower back knee toward floor" },
    { name: "Glute Bridges", reps: "15-20", calories: 6, instructions: "Lie on back, push hips up, squeeze glutes" },
    { name: "Calf Raises", reps: "20-25", calories: 5, instructions: "Rise onto toes, lower slowly" },
  ],
  "Cardio": [
    { name: "Jumping Jacks", duration: "45s", calories: 12, instructions: "Jump feet out while raising arms overhead" },
    { name: "High Knees", duration: "30s", calories: 10, instructions: "Run in place, driving knees to hip height" },
    { name: "Burpees", reps: "8-10", calories: 15, instructions: "Squat, jump feet back, do push-up, jump up" },
  ],
  "Mindful": [
    { name: "Cat-Cow Stretch", duration: "60s", calories: 3, instructions: "Alternate arching and rounding your back on hands and knees" },
    { name: "Child's Pose", duration: "60s", calories: 2, instructions: "Kneel, sit on heels, reach arms forward on floor" },
    { name: "Hip Circles", reps: "10 each way", calories: 3, instructions: "Stand and rotate hips in large circles" },
  ],
};

const FITNESS_LEVELS = ["Beginner", "Intermediate", "Advanced"];
const GOALS = ["Weight Loss", "Muscle Gain", "Endurance", "Flexibility", "General Fitness"];

export default function FitnessScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, addExercise } = useHealth();

  const [activeTab, setActiveTab] = useState<Tab>("library");
  const [expandedArea, setExpandedArea] = useState<string | null>("Core");
  const [generatedWorkout, setGeneratedWorkout] = useState<GeneratedWorkout | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fitnessLevel, setFitnessLevel] = useState("Beginner");
  const [selectedGoal, setSelectedGoal] = useState("General Fitness");
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [activeExercise, setActiveExercise] = useState<string | null>(null);

  const [logName, setLogName] = useState("");
  const [logDuration, setLogDuration] = useState("");
  const [logCalories, setLogCalories] = useState("");
  const [logArea, setLogArea] = useState("Core");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const profile = data?.profile;

  function toggleArea(area: string) {
    setSelectedAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  }

  async function generateAIWorkout() {
    setIsLoading(true);
    try {
      const response = await fetch(`https://${process.env.EXPO_PUBLIC_DOMAIN}/api/fitness-ai/workout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fitnessLevel,
          goal: selectedGoal,
          targetAreas: selectedAreas.length ? selectedAreas : ["Full Body"],
          healthConditions: profile?.medicalConditions ?? [],
          durationMinutes: 45,
          equipment: [],
        }),
      });

      if (!response.ok) throw new Error("Failed to generate workout");
      const workout = await response.json();
      setGeneratedWorkout(workout);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Error", "Could not generate workout. Check your internet connection.");
    } finally {
      setIsLoading(false);
    }
  }

  async function logExercise(name: string, duration: number, cals: number, area: string) {
    await addExercise({ name, duration, calories: cals, area });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Logged!", `${name} added to today's workout.`);
  }

  async function handleManualLog() {
    if (!logName || !logDuration) {
      Alert.alert("Error", "Please enter exercise name and duration");
      return;
    }
    await logExercise(logName, parseInt(logDuration) || 30, parseInt(logCalories) || 100, logArea);
    setLogName(""); setLogDuration(""); setLogCalories("");
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#DC2626", "#B91C1C"]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <Text style={styles.headerTitle}>Fitness Hub</Text>
        <Text style={styles.headerSub}>Train smarter, not harder</Text>
        <View style={styles.statsRow}>
          <StatPill label="Total Workouts" value={`${data?.totalWorkouts ?? 0}`} icon="barbell" />
          <StatPill label="Streak" value={`${data?.currentStreak ?? 0} days`} icon="flame" />
        </View>
      </LinearGradient>

      <View style={[styles.tabBar, { backgroundColor: colors.card }]}>
        {([
          { id: "library", label: "Library", icon: "library-outline" },
          { id: "ai_workout", label: "AI Workout", icon: "sparkles-outline" },
          { id: "log", label: "Log Exercise", icon: "add-circle-outline" },
        ] as const).map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, activeTab === t.id && { borderBottomColor: colors.fitness, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab(t.id)}
          >
            <Ionicons name={t.icon} size={18} color={activeTab === t.id ? colors.fitness : colors.mutedForeground} />
            <Text style={[styles.tabText, { color: activeTab === t.id ? colors.fitness : colors.mutedForeground }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.content}>
        {activeTab === "library" && (
          <>
            {profile?.medicalConditions && profile.medicalConditions.length > 0 && (
              <View style={[styles.warningCard, { backgroundColor: colors.warning + "18", borderColor: colors.warning }]}>
                <Ionicons name="medkit-outline" size={18} color={colors.warning} />
                <View style={styles.warningContent}>
                  <Text style={[styles.warningTitle, { color: colors.warning }]}>Health Note</Text>
                  <Text style={[styles.warningText, { color: colors.foreground }]}>
                    Exercises shown are general. Consult your doctor for modifications with: {profile.medicalConditions.join(", ")}
                  </Text>
                </View>
              </View>
            )}
            {Object.entries(EXERCISE_LIBRARY).map(([area, exercises]) => (
              <View key={area} style={[styles.areaCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={styles.areaHeader}
                  onPress={() => setExpandedArea(expandedArea === area ? null : area)}
                >
                  <View style={styles.areaTitle}>
                    <View style={[styles.areaDot, { backgroundColor: colors.fitness }]} />
                    <Text style={[styles.areaTitleText, { color: colors.foreground }]}>{area}</Text>
                    <Text style={[styles.areaCount, { color: colors.mutedForeground }]}>{exercises.length} exercises</Text>
                  </View>
                  <Ionicons name={expandedArea === area ? "chevron-up" : "chevron-down"} size={18} color={colors.mutedForeground} />
                </TouchableOpacity>
                {expandedArea === area && (
                  <View style={styles.exercisesList}>
                    {exercises.map((ex) => (
                      <View key={ex.name} style={[styles.exerciseCard, { borderTopColor: colors.border }]}>
                        <TouchableOpacity
                          style={styles.exerciseHeader}
                          onPress={() => setActiveExercise(activeExercise === ex.name ? null : ex.name)}
                        >
                          <View style={styles.exerciseTitleRow}>
                            <Text style={[styles.exerciseName, { color: colors.foreground }]}>{ex.name}</Text>
                            {"reps" in ex && ex.reps && (
                              <Text style={[styles.exerciseMeta, { color: colors.mutedForeground }]}>{ex.reps} reps</Text>
                            )}
                            {"duration" in ex && ex.duration && (
                              <Text style={[styles.exerciseMeta, { color: colors.mutedForeground }]}>{ex.duration}</Text>
                            )}
                          </View>
                          <Text style={[styles.exerciseCal, { color: colors.fitness }]}>~{ex.calories} kcal</Text>
                        </TouchableOpacity>
                        {activeExercise === ex.name && (
                          <View style={styles.exerciseDetails}>
                            <Text style={[styles.exerciseInstructions, { color: colors.foreground }]}>{ex.instructions}</Text>
                            <TouchableOpacity
                              style={[styles.logExerciseBtn, { backgroundColor: colors.fitness }]}
                              onPress={() => logExercise(ex.name, "duration" in ex ? 1 : 10, ex.calories, area)}
                            >
                              <Ionicons name="add" size={18} color="#FFFFFF" />
                              <Text style={styles.logExerciseBtnText}>Log Exercise</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </>
        )}

        {activeTab === "ai_workout" && (
          <>
            <View style={[styles.onlineBadge, { backgroundColor: colors.info + "18", borderColor: colors.info }]}>
              <Ionicons name="wifi" size={16} color={colors.info} />
              <Text style={[styles.onlineBadgeText, { color: colors.info }]}>Requires Internet Connection</Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Fitness Level</Text>
              <View style={styles.optionRow}>
                {FITNESS_LEVELS.map((l) => (
                  <TouchableOpacity
                    key={l}
                    style={[styles.optionBtn, { borderColor: colors.border }, fitnessLevel === l && { backgroundColor: colors.fitness, borderColor: colors.fitness }]}
                    onPress={() => setFitnessLevel(l)}
                  >
                    <Text style={[styles.optionBtnText, { color: fitnessLevel === l ? "#FFFFFF" : colors.foreground }]}>{l}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Your Goal</Text>
              <View style={styles.goalGrid}>
                {GOALS.map((g) => (
                  <TouchableOpacity
                    key={g}
                    style={[styles.goalBtn, { borderColor: colors.border }, selectedGoal === g && { backgroundColor: colors.fitness + "22", borderColor: colors.fitness }]}
                    onPress={() => setSelectedGoal(g)}
                  >
                    <Text style={[styles.goalBtnText, { color: selectedGoal === g ? colors.fitness : colors.foreground }]}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Target Areas (optional)</Text>
              <View style={styles.areaChips}>
                {Object.keys(EXERCISE_LIBRARY).map((area) => (
                  <TouchableOpacity
                    key={area}
                    style={[styles.areaChip, { borderColor: colors.border }, selectedAreas.includes(area) && { backgroundColor: colors.fitness, borderColor: colors.fitness }]}
                    onPress={() => toggleArea(area)}
                  >
                    <Text style={[styles.areaChipText, { color: selectedAreas.includes(area) ? "#FFFFFF" : colors.foreground }]}>{area}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.generateBtn, { backgroundColor: colors.fitness }, isLoading && { opacity: 0.7 }]}
              onPress={generateAIWorkout}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={20} color="#FFFFFF" />
                  <Text style={styles.generateBtnText}>Generate Workout</Text>
                </>
              )}
            </TouchableOpacity>

            {generatedWorkout && (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.fitness }]}>Your Personalized Workout</Text>
                <Text style={[styles.planText, { color: colors.foreground }]}>{generatedWorkout.plan}</Text>
                {generatedWorkout.exercises.map((ex, i) => (
                  <View key={i} style={[styles.aiExercise, { borderTopColor: colors.border }]}>
                    <View style={styles.aiExerciseHeader}>
                      <View style={[styles.exNumber, { backgroundColor: colors.fitness }]}>
                        <Text style={styles.exNumberText}>{i + 1}</Text>
                      </View>
                      <View style={styles.exTitleCol}>
                        <Text style={[styles.exName, { color: colors.foreground }]}>{ex.name}</Text>
                        <View style={styles.exMetas}>
                          <View style={[styles.targetBadge, { backgroundColor: colors.fitness + "22" }]}>
                            <Text style={[styles.targetBadgeText, { color: colors.fitness }]}>{ex.targetArea}</Text>
                          </View>
                          {ex.sets && <Text style={[styles.exMeta, { color: colors.mutedForeground }]}>{ex.sets} sets</Text>}
                          {ex.reps && <Text style={[styles.exMeta, { color: colors.mutedForeground }]}>{ex.reps} reps</Text>}
                          {ex.duration && <Text style={[styles.exMeta, { color: colors.mutedForeground }]}>{ex.duration}</Text>}
                        </View>
                      </View>
                    </View>
                    <Text style={[styles.exInstructions, { color: colors.mutedForeground }]}>{ex.instructions}</Text>
                    <TouchableOpacity
                      style={[styles.logSmallBtn, { borderColor: colors.fitness }]}
                      onPress={() => logExercise(ex.name, 10, 50, ex.targetArea)}
                    >
                      <Ionicons name="checkmark" size={16} color={colors.fitness} />
                      <Text style={[styles.logSmallBtnText, { color: colors.fitness }]}>Log</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

        {activeTab === "log" && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>Log Exercise</Text>
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Exercise Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              value={logName}
              onChangeText={setLogName}
              placeholder="e.g. Running, Swimming"
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Duration (minutes)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              value={logDuration}
              onChangeText={setLogDuration}
              keyboardType="numeric"
              placeholder="30"
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Calories Burned (estimated)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              value={logCalories}
              onChangeText={setLogCalories}
              keyboardType="numeric"
              placeholder="200"
              placeholderTextColor={colors.mutedForeground}
            />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Target Area</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.areaChips}>
                {Object.keys(EXERCISE_LIBRARY).map((area) => (
                  <TouchableOpacity
                    key={area}
                    style={[styles.areaChip, { borderColor: colors.border }, logArea === area && { backgroundColor: colors.fitness, borderColor: colors.fitness }]}
                    onPress={() => setLogArea(area)}
                  >
                    <Text style={[styles.areaChipText, { color: logArea === area ? "#FFFFFF" : colors.foreground }]}>{area}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <TouchableOpacity
              style={[styles.generateBtn, { backgroundColor: colors.fitness }]}
              onPress={handleManualLog}
            >
              <Ionicons name="add-circle" size={20} color="#FFFFFF" />
              <Text style={styles.generateBtnText}>Log Exercise</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function StatPill({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <View style={styles.statPill}>
      <Ionicons name={icon as any} size={16} color="#FFFFFF" />
      <View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  headerSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginTop: 4 },
  statsRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  statPill: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  statValue: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  statLabel: { fontSize: 10, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)" },
  tabBar: { flexDirection: "row" },
  tab: { flex: 1, flexDirection: "column", alignItems: "center", paddingVertical: 12, gap: 4 },
  tabText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  content: { padding: 20, gap: 16 },
  warningCard: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  warningContent: { flex: 1 },
  warningTitle: { fontSize: 13, fontFamily: "Inter_700Bold" },
  warningText: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  areaCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  areaHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16 },
  areaTitle: { flexDirection: "row", alignItems: "center", gap: 10 },
  areaDot: { width: 10, height: 10, borderRadius: 5 },
  areaTitleText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  areaCount: { fontSize: 12, fontFamily: "Inter_400Regular" },
  exercisesList: {},
  exerciseCard: { borderTopWidth: 1 },
  exerciseHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14 },
  exerciseTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  exerciseName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  exerciseMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  exerciseCal: { fontSize: 13, fontFamily: "Inter_700Bold" },
  exerciseDetails: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
  exerciseInstructions: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  logExerciseBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, alignSelf: "flex-start" },
  logExerciseBtnText: { color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  onlineBadge: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  onlineBadgeText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  optionRow: { flexDirection: "row", gap: 10 },
  optionBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, alignItems: "center" },
  optionBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  goalGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  goalBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  goalBtnText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  areaChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  areaChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  areaChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  generateBtn: { height: 56, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  generateBtnText: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  planText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  aiExercise: { paddingTop: 14, borderTopWidth: 1, gap: 8 },
  aiExerciseHeader: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  exNumber: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  exNumberText: { color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_700Bold" },
  exTitleCol: { flex: 1, gap: 4 },
  exName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  exMetas: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  targetBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  targetBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  exMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  exInstructions: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  logSmallBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 1, alignSelf: "flex-start" },
  logSmallBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  inputLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
});
