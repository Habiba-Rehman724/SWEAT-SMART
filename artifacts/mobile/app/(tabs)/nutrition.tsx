import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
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

type Tab = "hydration" | "meals" | "ai_plan";

const WATER_AMOUNTS = [150, 250, 350, 500];

interface GeneratedPlan {
  plan: string;
  days: {
    day: string;
    totalCalories: number;
    meals: {
      type: string;
      name: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      ingredients: string[];
    }[];
  }[];
}

export default function NutritionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, addWater, logToday, getTodayLog } = useHealth();

  const [activeTab, setActiveTab] = useState<Tab>("hydration");
  const [isLoading, setIsLoading] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedPlan | null>(null);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [expandedMeal, setExpandedMeal] = useState<string | null>(null);

  const [caloriesInput, setCaloriesInput] = useState("");
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const [newRestriction, setNewRestriction] = useState("");

  const today = getTodayLog();
  const profile = data?.profile;
  const dailyWaterGoal = 2000;

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  async function handleAddWater(amount: number) {
    await addWater(amount);
  }

  async function generateMealPlan() {
    if (!profile) return;
    const isOnline = true;

    if (!isOnline) {
      Alert.alert("Internet Required", "AI meal plan generation requires an internet connection. You can use offline self-guided nutrition plans instead.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`https://${process.env.EXPO_PUBLIC_DOMAIN}/api/fitness-ai/meal-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calories: parseInt(caloriesInput) || 2000,
          goal: profile.goal.replace("_", " "),
          restrictions: [...restrictions, ...profile.dietaryRestrictions],
          healthConditions: profile.medicalConditions,
          daysCount: 7,
        }),
      });

      if (!response.ok) throw new Error("Failed to generate plan");
      const plan = await response.json();
      setGeneratedPlan(plan);
      setActiveTab("meals");
    } catch (err) {
      Alert.alert("Error", "Could not generate meal plan. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function addRestriction() {
    if (newRestriction.trim()) {
      setRestrictions((prev) => [...prev, newRestriction.trim()]);
      setNewRestriction("");
    }
  }

  function removeRestriction(item: string) {
    setRestrictions((prev) => prev.filter((r) => r !== item));
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#EA580C", "#C2410C"]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <Text style={styles.headerTitle}>Nutrition Hub</Text>
        <Text style={styles.headerSub}>Fuel your wellness journey</Text>

        <View style={styles.waterSummary}>
          <View style={styles.waterDisplay}>
            <Ionicons name="water" size={24} color="#60A5FA" />
            <Text style={styles.waterAmount}>{(today.water / 1000).toFixed(1)}L</Text>
            <Text style={styles.waterGoal}>of {dailyWaterGoal / 1000}L goal</Text>
          </View>
          <View style={[styles.waterBar, { backgroundColor: "rgba(255,255,255,0.3)" }]}>
            <View
              style={[
                styles.waterFill,
                { width: `${Math.min((today.water / dailyWaterGoal) * 100, 100)}%` as any },
              ]}
            />
          </View>
        </View>
      </LinearGradient>

      <View style={[styles.tabBar, { backgroundColor: colors.card }]}>
        {([
          { id: "hydration", label: "Hydration", icon: "water-outline" },
          { id: "meals", label: "Meal Plan", icon: "restaurant-outline" },
          { id: "ai_plan", label: "AI Generator", icon: "sparkles-outline" },
        ] as const).map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, activeTab === t.id && { borderBottomColor: colors.nutrition, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab(t.id)}
          >
            <Ionicons name={t.icon} size={18} color={activeTab === t.id ? colors.nutrition : colors.mutedForeground} />
            <Text style={[styles.tabText, { color: activeTab === t.id ? colors.nutrition : colors.mutedForeground }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.content}>
        {activeTab === "hydration" && (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Add Water</Text>
              <View style={styles.waterButtons}>
                {WATER_AMOUNTS.map((amount) => (
                  <TouchableOpacity
                    key={amount}
                    style={[styles.waterBtn, { backgroundColor: "#60A5FA22", borderColor: "#60A5FA" }]}
                    onPress={() => handleAddWater(amount)}
                  >
                    <Ionicons name="water" size={20} color="#60A5FA" />
                    <Text style={[styles.waterBtnText, { color: "#60A5FA" }]}>{amount}ml</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {today.hydrationLogs.length > 0 && (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Today's Log</Text>
                {today.hydrationLogs.map((amount, i) => (
                  <View key={i} style={[styles.logItem, { borderBottomColor: colors.border }]}>
                    <Ionicons name="water-outline" size={16} color="#60A5FA" />
                    <Text style={[styles.logText, { color: colors.foreground }]}>{amount}ml added</Text>
                    <Text style={[styles.logMeta, { color: colors.mutedForeground }]}>Entry {i + 1}</Text>
                  </View>
                ))}
                <Text style={[styles.totalLabel, { color: colors.nutrition }]}>
                  Total: {today.water}ml / {dailyWaterGoal}ml
                </Text>
              </View>
            )}

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Log Calories</Text>
              <View style={styles.calorieInput}>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  value={caloriesInput}
                  onChangeText={setCaloriesInput}
                  keyboardType="numeric"
                  placeholder="Enter calories eaten today"
                  placeholderTextColor={colors.mutedForeground}
                />
                <TouchableOpacity
                  style={[styles.logBtn, { backgroundColor: colors.nutrition }]}
                  onPress={() => {
                    if (caloriesInput) {
                      logToday({ calories: parseInt(caloriesInput) });
                      setCaloriesInput("");
                    }
                  }}
                >
                  <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {activeTab === "meals" && (
          <>
            {!generatedPlan ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Ionicons name="restaurant-outline" size={48} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Meal Plan Yet</Text>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  Use the AI Generator tab to create a personalized meal plan based on your health profile.
                </Text>
                <TouchableOpacity
                  style={[styles.emptyBtn, { backgroundColor: colors.nutrition }]}
                  onPress={() => setActiveTab("ai_plan")}
                >
                  <Text style={styles.emptyBtnText}>Generate Meal Plan</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.nutrition }]}>Your 7-Day Plan</Text>
                  <Text style={[styles.planOverview, { color: colors.foreground }]}>{generatedPlan.plan}</Text>
                </View>
                {generatedPlan.days.map((day) => (
                  <TouchableOpacity
                    key={day.day}
                    style={[styles.dayCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                    onPress={() => setExpandedDay(expandedDay === day.day ? null : day.day)}
                  >
                    <View style={styles.dayHeader}>
                      <Text style={[styles.dayName, { color: colors.foreground }]}>{day.day}</Text>
                      <View style={styles.dayMeta}>
                        <Text style={[styles.dayCalories, { color: colors.nutrition }]}>{day.totalCalories} kcal</Text>
                        <Ionicons name={expandedDay === day.day ? "chevron-up" : "chevron-down"} size={18} color={colors.mutedForeground} />
                      </View>
                    </View>
                    {expandedDay === day.day && (
                      <View style={styles.mealsContainer}>
                        {day.meals.map((meal, mi) => (
                          <TouchableOpacity
                            key={mi}
                            style={[styles.mealRow, { borderTopColor: colors.border }]}
                            onPress={() => setExpandedMeal(expandedMeal === `${day.day}-${mi}` ? null : `${day.day}-${mi}`)}
                          >
                            <View style={styles.mealHeader}>
                              <View style={[styles.mealTypeBadge, { backgroundColor: colors.nutrition + "22" }]}>
                                <Text style={[styles.mealType, { color: colors.nutrition }]}>{meal.type}</Text>
                              </View>
                              <Text style={[styles.mealName, { color: colors.foreground }]}>{meal.name}</Text>
                              <Text style={[styles.mealCal, { color: colors.mutedForeground }]}>{meal.calories} kcal</Text>
                            </View>
                            {expandedMeal === `${day.day}-${mi}` && (
                              <View style={styles.mealDetails}>
                                <View style={styles.macros}>
                                  <MacroChip label="Protein" value={`${meal.protein}g`} color="#3B82F6" />
                                  <MacroChip label="Carbs" value={`${meal.carbs}g`} color="#F59E0B" />
                                  <MacroChip label="Fat" value={`${meal.fat}g`} color="#EF4444" />
                                </View>
                                <Text style={[styles.ingredientsTitle, { color: colors.mutedForeground }]}>Ingredients:</Text>
                                {meal.ingredients.map((ing, ii) => (
                                  <Text key={ii} style={[styles.ingredient, { color: colors.foreground }]}>• {ing}</Text>
                                ))}
                              </View>
                            )}
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </>
            )}
          </>
        )}

        {activeTab === "ai_plan" && (
          <>
            <View style={[styles.onlineBadge, { backgroundColor: colors.info + "18", borderColor: colors.info }]}>
              <Ionicons name="wifi" size={16} color={colors.info} />
              <Text style={[styles.onlineBadgeText, { color: colors.info }]}>
                Requires Internet Connection
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Calorie Target</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                value={caloriesInput}
                onChangeText={setCaloriesInput}
                keyboardType="numeric"
                placeholder="Enter daily calorie goal (e.g. 2000)"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Dietary Restrictions</Text>
              <View style={styles.restrictionInput}>
                <TextInput
                  style={[styles.input, { flex: 1, backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  value={newRestriction}
                  onChangeText={setNewRestriction}
                  placeholder="e.g. gluten-free, vegan, nut allergy"
                  placeholderTextColor={colors.mutedForeground}
                  onSubmitEditing={addRestriction}
                />
                <TouchableOpacity
                  style={[styles.addBtn, { backgroundColor: colors.nutrition }]}
                  onPress={addRestriction}
                >
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <View style={styles.tagList}>
                {[...restrictions, ...(profile?.dietaryRestrictions ?? [])].map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.tag, { backgroundColor: colors.nutrition + "22" }]}
                    onPress={() => removeRestriction(r)}
                  >
                    <Text style={[styles.tagText, { color: colors.nutrition }]}>{r}</Text>
                    <Ionicons name="close" size={14} color={colors.nutrition} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {profile?.medicalConditions && profile.medicalConditions.length > 0 && (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Health Conditions (from profile)</Text>
                <View style={styles.tagList}>
                  {profile.medicalConditions.map((c) => (
                    <View key={c} style={[styles.tag, { backgroundColor: colors.warning + "22" }]}>
                      <Text style={[styles.tagText, { color: colors.warning }]}>{c}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[styles.generateBtn, { backgroundColor: colors.nutrition }, isLoading && { opacity: 0.7 }]}
              onPress={generateMealPlan}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={20} color="#FFFFFF" />
                  <Text style={styles.generateBtnText}>Generate 7-Day Meal Plan</Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function MacroChip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.macroChip, { backgroundColor: color + "18" }]}>
      <Text style={[styles.macroValue, { color }]}>{value}</Text>
      <Text style={[styles.macroLabel, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  headerSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginTop: 4 },
  waterSummary: { marginTop: 16, gap: 8 },
  waterDisplay: { flexDirection: "row", alignItems: "center", gap: 8 },
  waterAmount: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  waterGoal: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)" },
  waterBar: { height: 8, borderRadius: 4, overflow: "hidden" },
  waterFill: { height: "100%", backgroundColor: "#60A5FA", borderRadius: 4 },
  tabBar: { flexDirection: "row", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, elevation: 2 },
  tab: { flex: 1, flexDirection: "column", alignItems: "center", paddingVertical: 12, gap: 4 },
  tabText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  content: { padding: 20, gap: 16 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  waterButtons: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  waterBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  waterBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  logItem: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderBottomWidth: 1 },
  logText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  logMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  totalLabel: { fontSize: 16, fontFamily: "Inter_700Bold", marginTop: 4 },
  calorieInput: { flexDirection: "row", gap: 8 },
  input: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular", flex: 1 },
  logBtn: { width: 48, height: 48, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  emptyCard: { borderRadius: 16, padding: 32, borderWidth: 1, alignItems: "center", gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  emptyBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  planOverview: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  dayCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  dayHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16 },
  dayName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  dayMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  dayCalories: { fontSize: 14, fontFamily: "Inter_700Bold" },
  mealsContainer: { gap: 0 },
  mealRow: { padding: 14, borderTopWidth: 1, gap: 10 },
  mealHeader: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  mealTypeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  mealType: { fontSize: 11, fontFamily: "Inter_700Bold" },
  mealName: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  mealCal: { fontSize: 13, fontFamily: "Inter_400Regular" },
  mealDetails: { gap: 8, paddingTop: 4 },
  macros: { flexDirection: "row", gap: 8 },
  macroChip: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 10 },
  macroValue: { fontSize: 14, fontFamily: "Inter_700Bold" },
  macroLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  ingredientsTitle: { fontSize: 13, fontFamily: "Inter_500Medium" },
  ingredient: { fontSize: 13, fontFamily: "Inter_400Regular" },
  onlineBadge: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  onlineBadgeText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  restrictionInput: { flexDirection: "row", gap: 8 },
  addBtn: { width: 48, height: 48, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tagList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  tagText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  generateBtn: { height: 56, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  generateBtnText: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
});
