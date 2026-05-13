import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useState } from "react";
import {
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

type CalcTab = "bmi" | "bmr" | "bf" | "calories" | "ideal" | "fat_dist";

const FAT_DISTRIBUTIONS = [
  { id: "apple", label: "Apple Shape", description: "Fat stored around abdomen", targetAreas: ["Core", "Lower Back"], exercises: ["Planks", "Russian Twists", "Mountain Climbers", "Bicycle Crunches"] },
  { id: "pear", label: "Pear Shape", description: "Fat stored around hips/thighs", targetAreas: ["Glutes", "Thighs"], exercises: ["Squats", "Lunges", "Hip Thrusts", "Step-ups"] },
  { id: "hourglass", label: "Hourglass Shape", description: "Fat around bust and hips equally", targetAreas: ["Waist", "Core"], exercises: ["Waist Circles", "Side Bends", "Oblique Crunches", "HIIT Cardio"] },
  { id: "rectangle", label: "Rectangle Shape", description: "Evenly distributed fat", targetAreas: ["Full Body"], exercises: ["Full Body HIIT", "Swimming", "Circuit Training", "Cycling"] },
  { id: "inverted_triangle", label: "Inverted Triangle", description: "Broader shoulders, slim hips", targetAreas: ["Lower Body", "Legs"], exercises: ["Deadlifts", "Squats", "Leg Press", "Calf Raises"] },
];

const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: "Sedentary",
  light: "Lightly Active",
  moderate: "Moderately Active",
  active: "Very Active",
  very_active: "Extremely Active",
};

const ACTIVITY_DESCS: Record<string, string> = {
  sedentary: "Little or no exercise",
  light: "Light exercise 1–3 days/wk",
  moderate: "Moderate exercise 3–5 days/wk",
  active: "Hard exercise 6–7 days/wk",
  very_active: "Physical job + hard exercise",
};

export default function CalculatorsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, updateProfile } = useHealth();

  const [activeTab, setActiveTab] = useState<CalcTab>("bmi");

  const profile = data?.profile;
  const [weight, setWeight] = useState(profile?.weight?.toString() ?? "70");
  const [height, setHeight] = useState(profile?.height?.toString() ?? "170");
  const [age, setAge] = useState(profile?.age?.toString() ?? "25");
  const [gender, setGender] = useState<"male" | "female">(profile?.gender === "female" ? "female" : "male");
  const [waist, setWaist] = useState("");
  const [neck, setNeck] = useState("");
  const [hip, setHip] = useState("");
  const [activityLevel, setActivityLevel] = useState(profile?.activityLevel ?? "moderate");
  const [selectedFatDist, setSelectedFatDist] = useState<string | null>(profile?.fatDistribution ?? null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const bmi = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height) / 100;
    if (!w || !h) return null;
    return +(w / (h * h)).toFixed(1);
  }, [weight, height]);

  const bmiCategory =
    !bmi ? "" : bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal weight" : bmi < 30 ? "Overweight" : "Obese";

  const bmiColor =
    !bmi ? colors.primary : bmi < 18.5 ? colors.info : bmi < 25 ? colors.success : bmi < 30 ? colors.warning : colors.destructive;

  const bmr = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height);
    const a = parseFloat(age);
    if (!w || !h || !a) return null;
    return gender === "female"
      ? +((10 * w) + (6.25 * h) - (5 * a) - 161).toFixed(0)
      : +((10 * w) + (6.25 * h) - (5 * a) + 5).toFixed(0);
  }, [weight, height, age, gender]);

  const activityMultiplier =
    { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 }[activityLevel] ?? 1.55;

  const tdee = bmr ? Math.round(bmr * activityMultiplier) : null;

  const bodyFat = useMemo(() => {
    const w = parseFloat(waist);
    const n = parseFloat(neck);
    const h = parseFloat(height);
    if (!w || !n || !h) return null;
    if (gender === "male") {
      const val = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
      return +val.toFixed(1);
    }
    const hp = parseFloat(hip);
    if (!hp) return null;
    const val = 495 / (1.29579 - 0.35004 * Math.log10(w + hp - n) + 0.22100 * Math.log10(h)) - 450;
    return +val.toFixed(1);
  }, [waist, neck, hip, height, gender]);

  const bodyFatCategory = useMemo(() => {
    if (bodyFat === null) return "";
    if (gender === "male") {
      if (bodyFat < 6) return "Essential Fat";
      if (bodyFat < 14) return "Athletic";
      if (bodyFat < 18) return "Fitness";
      if (bodyFat < 25) return "Average";
      return "Obese";
    } else {
      if (bodyFat < 14) return "Essential Fat";
      if (bodyFat < 21) return "Athletic";
      if (bodyFat < 25) return "Fitness";
      if (bodyFat < 32) return "Average";
      return "Obese";
    }
  }, [bodyFat, gender]);

  const idealWeights = useMemo(() => {
    const h = parseFloat(height);
    if (!h) return null;
    const inches = h / 2.54;
    const extraInches = Math.max(0, inches - 60);
    const brocaKg = gender === "male"
      ? +(h - 100).toFixed(1)
      : +(h - 105).toFixed(1);
    const hamwiKg = gender === "male"
      ? +(48 + 2.7 * extraInches).toFixed(1)
      : +(45.5 + 2.2 * extraInches).toFixed(1);
    const devineKg = gender === "male"
      ? +(50 + 2.3 * extraInches).toFixed(1)
      : +(45.5 + 2.3 * extraInches).toFixed(1);
    return { broca: brocaKg, hamwi: hamwiKg, devine: devineKg };
  }, [height, gender]);

  async function saveProfile() {
    await updateProfile({
      weight: parseFloat(weight) || profile?.weight,
      height: parseFloat(height) || profile?.height,
      age: parseInt(age) || profile?.age,
      gender: gender,
      activityLevel: activityLevel as any,
      fatDistribution: selectedFatDist as any,
    });
  }

  const selectedDistData = FAT_DISTRIBUTIONS.find((f) => f.id === selectedFatDist);

  const TABS: { id: CalcTab; label: string; icon: string }[] = [
    { id: "bmi", label: "BMI", icon: "body" },
    { id: "bmr", label: "Calories", icon: "flame" },
    { id: "bf", label: "Body Fat", icon: "analytics" },
    { id: "ideal", label: "Ideal Wt", icon: "scale" },
    { id: "fat_dist", label: "Body Shape", icon: "fitness" },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#2563EB", "#1D4ED8"]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <Text style={styles.headerTitle}>Health Calculators</Text>
        <Text style={styles.headerSub}>Understand your body metrics</Text>
      </LinearGradient>

      <View style={[styles.tabContainer, { backgroundColor: colors.card }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {TABS.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[
                styles.tab,
                activeTab === t.id && { backgroundColor: colors.calculators },
              ]}
              onPress={() => setActiveTab(t.id)}
            >
              <Ionicons
                name={t.icon as any}
                size={16}
                color={activeTab === t.id ? "#FFFFFF" : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === t.id ? "#FFFFFF" : colors.mutedForeground },
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.content}>
        <GenderSelector gender={gender} setGender={setGender} colors={colors} />

        {activeTab !== "fat_dist" && (
          <View style={[styles.inputsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <CalcInput label="Weight (kg)" value={weight} onChange={setWeight} />
            <CalcInput label="Height (cm)" value={height} onChange={setHeight} />
            <CalcInput label="Age (years)" value={age} onChange={setAge} />
          </View>
        )}

        {activeTab === "bmi" && bmi !== null && (
          <ResultCard title="Body Mass Index (BMI)" color={colors.calculators}>
            <View style={styles.bmiResult}>
              <Text style={[styles.bigValue, { color: bmiColor }]}>{bmi}</Text>
              <View style={[styles.bmiCatBadge, { backgroundColor: bmiColor + "22" }]}>
                <Text style={[styles.bmiCatText, { color: bmiColor }]}>{bmiCategory}</Text>
              </View>
            </View>
            <View style={[styles.bmiScale, { backgroundColor: colors.muted }]}>
              <View style={[styles.bmiSegment, { backgroundColor: colors.info }]} />
              <View style={[styles.bmiSegment, { backgroundColor: colors.success }]} />
              <View style={[styles.bmiSegment, { backgroundColor: colors.warning }]} />
              <View style={[styles.bmiSegment, { backgroundColor: colors.destructive }]} />
            </View>
            <View style={styles.bmiLabels}>
              {["< 18.5\nUnderweight", "18.5–24.9\nNormal", "25–29.9\nOverweight", "≥ 30\nObese"].map((l) => (
                <Text key={l} style={[styles.bmiLabel, { color: colors.mutedForeground }]}>{l}</Text>
              ))}
            </View>
            <InfoBox text="Formula: weight(kg) ÷ height(m)². BMI is a screening tool, not a diagnostic measure. Consult a healthcare provider for a complete assessment." colors={colors} />
          </ResultCard>
        )}

        {activeTab === "bmr" && (
          <>
            <View style={[styles.inputsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.inputLabel, { color: colors.foreground }]}>Activity Level</Text>
              {(["sedentary", "light", "moderate", "active", "very_active"] as const).map((a) => (
                <TouchableOpacity
                  key={a}
                  style={[
                    styles.activityBtn,
                    { borderColor: colors.border, backgroundColor: colors.muted },
                    activityLevel === a && { backgroundColor: colors.calculators + "18", borderColor: colors.calculators },
                  ]}
                  onPress={() => setActivityLevel(a)}
                >
                  <View style={styles.activityBtnContent}>
                    <Text
                      style={[
                        styles.activityBtnText,
                        { color: activityLevel === a ? colors.calculators : colors.foreground },
                      ]}
                    >
                      {ACTIVITY_LABELS[a]}
                    </Text>
                    <Text style={[styles.activityBtnDesc, { color: colors.mutedForeground }]}>
                      {ACTIVITY_DESCS[a]}
                    </Text>
                  </View>
                  {activityLevel === a && (
                    <Ionicons name="checkmark-circle" size={20} color={colors.calculators} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
            {bmr && tdee && (
              <ResultCard title="Metabolism (Mifflin-St Jeor)" color={colors.calculators}>
                <View style={styles.twoColResults}>
                  <SubResult label="BMR" value={`${bmr}`} unit="kcal/day" color={colors.calculators} />
                  <SubResult label="TDEE" value={`${tdee}`} unit="kcal/day" color="#F59E0B" />
                </View>
                <View style={styles.calGoals}>
                  <CalGoalRow label="Weight Loss (−500 kcal)" value={tdee - 500} color={colors.success} />
                  <CalGoalRow label="Maintain Weight" value={tdee} color={colors.calculators} />
                  <CalGoalRow label="Muscle Gain (+300 kcal)" value={tdee + 300} color={colors.warning} />
                </View>
                <InfoBox text="BMR = resting calories. TDEE = total daily energy including activity. Adjust by ±500 kcal/day to lose or gain ~0.5 kg/week." colors={colors} />
              </ResultCard>
            )}
          </>
        )}

        {activeTab === "bf" && (
          <>
            <View style={[styles.inputsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
                Measure at the widest point
              </Text>
              <CalcInput label="Waist (cm)" value={waist} onChange={setWaist} />
              <CalcInput label="Neck (cm)" value={neck} onChange={setNeck} />
              {gender === "female" && (
                <CalcInput label="Hip (cm)" value={hip} onChange={setHip} />
              )}
            </View>
            {bodyFat !== null && (
              <ResultCard title="Body Fat % (U.S. Navy Method)" color={colors.calculators}>
                <View style={styles.bfRow}>
                  <Text style={[styles.bigValue, { color: colors.calculators }]}>{bodyFat}%</Text>
                  <View style={[styles.bmiCatBadge, { backgroundColor: colors.calculators + "22" }]}>
                    <Text style={[styles.bmiCatText, { color: colors.calculators }]}>{bodyFatCategory}</Text>
                  </View>
                </View>
                <View style={styles.bfRanges}>
                  {(gender === "male"
                    ? [["Essential", "2–5%"], ["Athletic", "6–13%"], ["Fitness", "14–17%"], ["Average", "18–24%"], ["Obese", "25%+"]]
                    : [["Essential", "10–13%"], ["Athletic", "14–20%"], ["Fitness", "21–24%"], ["Average", "25–31%"], ["Obese", "32%+"]]
                  ).map(([label, range]) => (
                    <View key={label} style={styles.bfRangeRow}>
                      <Text style={[styles.bfRangeLabel, { color: colors.mutedForeground }]}>{label}</Text>
                      <Text style={[styles.bfRangeVal, { color: colors.foreground }]}>{range}</Text>
                    </View>
                  ))}
                </View>
                <InfoBox text="Uses the U.S. Navy circumference method. Results are estimates. DEXA scan is gold standard." colors={colors} />
              </ResultCard>
            )}
          </>
        )}

        {activeTab === "ideal" && idealWeights && (
          <ResultCard title="Ideal Weight Estimates" color={colors.calculators}>
            <SubResult label="Broca Index" value={`${idealWeights.broca}`} unit="kg" color={colors.calculators} />
            <SubResult label="Hamwi Formula" value={`${idealWeights.hamwi}`} unit="kg" color="#7C3AED" />
            <SubResult label="Devine Formula" value={`${idealWeights.devine}`} unit="kg" color="#EA580C" />
            <View style={[styles.formulaList, { borderTopColor: colors.border }]}>
              <Text style={[styles.formulaItem, { color: colors.mutedForeground }]}>
                Broca: {gender === "male" ? "height(cm) − 100" : "height(cm) − 105"}
              </Text>
              <Text style={[styles.formulaItem, { color: colors.mutedForeground }]}>
                Hamwi: {gender === "male" ? "48 + 2.7 × (height in − 60)" : "45.5 + 2.2 × (height in − 60)"}
              </Text>
              <Text style={[styles.formulaItem, { color: colors.mutedForeground }]}>
                Devine: {gender === "male" ? "50 + 2.3 × (height in − 60)" : "45.5 + 2.3 × (height in − 60)"}
              </Text>
            </View>
            <InfoBox text="These are estimates. Ideal weight varies based on muscle mass, bone density, and individual factors." colors={colors} />
          </ResultCard>
        )}

        {activeTab === "fat_dist" && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
              Select your body shape for targeted exercise recommendations
            </Text>
            {FAT_DISTRIBUTIONS.map((fd) => (
              <TouchableOpacity
                key={fd.id}
                style={[
                  styles.fatDistCard,
                  { backgroundColor: colors.card, borderColor: selectedFatDist === fd.id ? colors.calculators : colors.border },
                  selectedFatDist === fd.id && { borderWidth: 2 },
                ]}
                onPress={() => setSelectedFatDist(fd.id)}
              >
                <View style={styles.fatDistHeader}>
                  <View>
                    <Text style={[styles.fatDistName, { color: colors.foreground }]}>{fd.label}</Text>
                    <Text style={[styles.fatDistDesc, { color: colors.mutedForeground }]}>{fd.description}</Text>
                  </View>
                  {selectedFatDist === fd.id && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.calculators} />
                  )}
                </View>
                {selectedFatDist === fd.id && (
                  <View style={styles.exercises}>
                    <Text style={[styles.exercisesTitle, { color: colors.calculators }]}>
                      Recommended exercises:
                    </Text>
                    {fd.exercises.map((e) => (
                      <Text key={e} style={[styles.exerciseItem, { color: colors.foreground }]}>
                        • {e}
                      </Text>
                    ))}
                  </View>
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.calculators }]}
              onPress={saveProfile}
            >
              <Text style={styles.saveBtnText}>Save Profile</Text>
            </TouchableOpacity>
          </>
        )}

        {activeTab !== "fat_dist" && (
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: colors.calculators }]}
            onPress={saveProfile}
          >
            <Text style={styles.saveBtnText}>Save to Profile</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

function GenderSelector({
  gender,
  setGender,
  colors,
}: {
  gender: "male" | "female";
  setGender: (g: "male" | "female") => void;
  colors: any;
}) {
  return (
    <View style={styles.genderRow}>
      {(["male", "female"] as const).map((g) => (
        <TouchableOpacity
          key={g}
          style={[
            styles.genderBtn,
            { borderColor: colors.border },
            gender === g && { backgroundColor: colors.calculators, borderColor: colors.calculators },
          ]}
          onPress={() => setGender(g)}
        >
          <Ionicons
            name={g === "male" ? "male" : "female"}
            size={18}
            color={gender === g ? "#FFFFFF" : colors.mutedForeground}
          />
          <Text style={[styles.genderText, { color: gender === g ? "#FFFFFF" : colors.foreground }]}>
            {g === "male" ? "Male" : "Female"}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function CalcInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const colors = useColors();
  return (
    <View style={styles.inputField}>
      <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        style={[styles.numInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        placeholderTextColor={colors.mutedForeground}
      />
    </View>
  );
}

function ResultCard({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.resultCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.resultTitle, { color }]}>{title}</Text>
      {children}
    </View>
  );
}

function SubResult({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.subResultRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.subResultLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={styles.subResultValue}>
        <Text style={[styles.subResultNum, { color }]}>{value}</Text>
        <Text style={[styles.subResultUnit, { color: colors.mutedForeground }]}>{unit}</Text>
      </View>
    </View>
  );
}

function CalGoalRow({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.calGoalRow, { backgroundColor: color + "14" }]}>
      <Text style={[styles.calGoalLabel, { color: colors.foreground }]}>{label}</Text>
      <Text style={[styles.calGoalValue, { color }]}>{value} kcal</Text>
    </View>
  );
}

function InfoBox({ text, colors }: { text: string; colors: any }) {
  return (
    <View style={[styles.infoBox, { backgroundColor: colors.info + "14" }]}>
      <Ionicons name="information-circle-outline" size={16} color={colors.info} />
      <Text style={[styles.infoText, { color: colors.info }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  headerSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginTop: 4 },
  tabContainer: { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 3 },
  tabScroll: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  tab: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  content: { padding: 20, gap: 16 },
  genderRow: { flexDirection: "row", gap: 12 },
  genderBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
  genderText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  inputsCard: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 14 },
  inputField: { gap: 6 },
  inputLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  numInput: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 16, fontFamily: "Inter_400Regular" },
  activityBtn: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1.5, gap: 10 },
  activityBtnContent: { flex: 1 },
  activityBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  activityBtnDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  resultCard: { borderRadius: 16, padding: 20, borderWidth: 1, gap: 16 },
  resultTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  bigValue: { fontSize: 52, fontFamily: "Inter_700Bold" },
  bfRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  bmiResult: { flexDirection: "row", alignItems: "center", gap: 16 },
  bmiCatBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  bmiCatText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  bmiScale: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden" },
  bmiSegment: { flex: 1 },
  bmiLabels: { flexDirection: "row", justifyContent: "space-between" },
  bmiLabel: { fontSize: 9, fontFamily: "Inter_400Regular", textAlign: "center", flex: 1 },
  twoColResults: { flexDirection: "row", justifyContent: "space-around" },
  subResultRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: 0.5 },
  subResultLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  subResultValue: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  subResultNum: { fontSize: 22, fontFamily: "Inter_700Bold" },
  subResultUnit: { fontSize: 12, fontFamily: "Inter_400Regular" },
  calGoals: { gap: 8 },
  calGoalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, borderRadius: 10 },
  calGoalLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  calGoalValue: { fontSize: 15, fontFamily: "Inter_700Bold" },
  bfRanges: { gap: 6 },
  bfRangeRow: { flexDirection: "row", justifyContent: "space-between" },
  bfRangeLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  bfRangeVal: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  formulaList: { borderTopWidth: 1, paddingTop: 12, gap: 4 },
  formulaItem: { fontSize: 11, fontFamily: "Inter_400Regular" },
  infoBox: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 10, alignItems: "flex-start" },
  infoText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  sectionLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  fatDistCard: { borderRadius: 14, padding: 16, borderWidth: 1, gap: 12 },
  fatDistHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  fatDistName: { fontSize: 15, fontFamily: "Inter_700Bold" },
  fatDistDesc: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  exercises: { gap: 6 },
  exercisesTitle: { fontSize: 13, fontFamily: "Inter_700Bold" },
  exerciseItem: { fontSize: 14, fontFamily: "Inter_400Regular" },
  saveBtn: { height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  saveBtnText: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
});
