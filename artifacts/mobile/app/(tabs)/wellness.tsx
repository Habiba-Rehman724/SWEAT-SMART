import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import * as Speech from "expo-speech";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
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
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

type Tab = "sleep" | "mindful" | "badges" | "community" | "coach";

const BREATHING_PATTERNS = [
  { name: "4-7-8 Relaxing", inhale: 4, hold: 7, exhale: 8, color: "#7C3AED", description: "Reduces anxiety, aids sleep" },
  { name: "Box Breathing", inhale: 4, hold: 4, exhale: 4, color: "#2563EB", description: "Focus & stress relief" },
  { name: "Energizing", inhale: 4, hold: 0, exhale: 4, color: "#EA580C", description: "Boosts energy & alertness" },
];

const SLEEP_QUALITIES = [
  { id: "poor", label: "Poor", icon: "sad-outline", color: "#EF4444" },
  { id: "fair", label: "Fair", icon: "remove-outline", color: "#F59E0B" },
  { id: "good", label: "Good", icon: "happy-outline", color: "#3B82F6" },
  { id: "excellent", label: "Excellent", icon: "star-outline", color: "#10B981" },
];

const COMMON_SYMPTOMS = [
  "Fatigue", "Headache", "Joint Pain", "Muscle Soreness",
  "Dizziness", "Shortness of Breath", "Nausea", "Brain Fog",
  "Bloating", "Palpitations", "Low Mood", "Insomnia",
  "Back Pain", "Chest Tightness", "Dehydrated",
];

const COACH_TOPICS = [
  { id: "motivation", label: "Motivation Boost", icon: "flash" },
  { id: "nutrition", label: "Nutrition Tips", icon: "restaurant" },
  { id: "recovery", label: "Recovery Advice", icon: "bed" },
  { id: "workout", label: "Workout Tips", icon: "barbell" },
  { id: "mindset", label: "Mindset & Stress", icon: "brain" },
  { id: "general", label: "General Wellness", icon: "heart" },
];

const COMMUNITY_POSTS = [
  { user: "Alex M.", text: "Just completed my 30-day challenge! Feeling amazing. Keep going everyone!", likes: 24, time: "2h ago" },
  { user: "Sarah K.", text: "Lost 5kg in 6 weeks following the AI meal plan. It actually works!", likes: 42, time: "4h ago" },
  { user: "Jordan R.", text: "Morning workout done! Starting the day right is everything.", likes: 18, time: "6h ago" },
  { user: "Maria L.", text: "Struggled with motivation today but still showed up. Progress over perfection!", likes: 67, time: "1d ago" },
];

export default function WellnessScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { data, logToday, getTodayLog, getRecentLogs } = useHealth();

  const [activeTab, setActiveTab] = useState<Tab>("sleep");

  const [sleepHours, setSleepHours] = useState("");
  const [sleepQuality, setSleepQuality] = useState<"poor" | "fair" | "good" | "excellent" | null>(null);
  const [stressLevel, setStressLevel] = useState(5);
  const [energyLevel, setEnergyLevel] = useState(5);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [dailyNotes, setDailyNotes] = useState("");

  const [selectedBreathing, setSelectedBreathing] = useState(BREATHING_PATTERNS[0]);
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<"inhale" | "hold" | "exhale">("inhale");
  const [breathCount, setBreathCount] = useState(0);
  const [phaseSeconds, setPhaseSeconds] = useState(0);
  const breathAnim = useRef(new Animated.Value(0.6)).current;
  const breathingActiveRef = useRef(false);
  const breathAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const breathTimerRef = useRef<NodeJS.Timeout | null>(null);
  const phaseTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [coachTopic, setCoachTopic] = useState<string | null>(null);
  const [coachAdvice, setCoachAdvice] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const today = getTodayLog();
  const recentLogs = getRecentLogs(7);
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  useEffect(() => {
    return () => {
      stopBreathing();
      Speech.stop();
    };
  }, []);

  function toggleSymptom(s: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
    Haptics.selectionAsync();
  }

  function startPhaseCountdown(seconds: number) {
    if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
    setPhaseSeconds(seconds);
    let remaining = seconds;
    phaseTimerRef.current = setInterval(() => {
      remaining -= 1;
      setPhaseSeconds(remaining);
      if (remaining <= 0) {
        if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
      }
    }, 1000);
  }

  function runBreathCycle() {
    if (!breathingActiveRef.current) return;
    const { inhale, hold, exhale } = selectedBreathing;

    setBreathPhase("inhale");
    startPhaseCountdown(inhale);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    breathAnimRef.current = Animated.timing(breathAnim, {
      toValue: 1,
      duration: inhale * 1000,
      useNativeDriver: false,
    });
    breathAnimRef.current.start(({ finished }) => {
      if (!breathingActiveRef.current || !finished) return;

      if (hold > 0) {
        setBreathPhase("hold");
        startPhaseCountdown(hold);
        breathTimerRef.current = setTimeout(() => {
          if (!breathingActiveRef.current) return;
          doExhale(exhale);
        }, hold * 1000);
      } else {
        doExhale(exhale);
      }
    });
  }

  function doExhale(exhale: number) {
    if (!breathingActiveRef.current) return;
    setBreathPhase("exhale");
    startPhaseCountdown(exhale);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    breathAnimRef.current = Animated.timing(breathAnim, {
      toValue: 0.6,
      duration: exhale * 1000,
      useNativeDriver: false,
    });
    breathAnimRef.current.start(({ finished }) => {
      if (!breathingActiveRef.current || !finished) return;
      setBreathCount((c) => c + 1);
      runBreathCycle();
    });
  }

  function startBreathing() {
    breathingActiveRef.current = true;
    setBreathingActive(true);
    setBreathCount(0);
    breathAnim.setValue(0.6);
    runBreathCycle();
  }

  function stopBreathing() {
    breathingActiveRef.current = false;
    setBreathingActive(false);
    if (breathAnimRef.current) breathAnimRef.current.stop();
    if (breathTimerRef.current) clearTimeout(breathTimerRef.current);
    if (phaseTimerRef.current) clearInterval(phaseTimerRef.current);
    breathAnim.setValue(0.6);
    setPhaseSeconds(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function saveDailyReview() {
    if (!sleepHours && selectedSymptoms.length === 0 && !dailyNotes) {
      Alert.alert("Nothing to save", "Please add at least sleep hours, a symptom, or a note.");
      return;
    }
    await logToday({
      ...(sleepHours ? { sleep: parseFloat(sleepHours), sleepQuality: sleepQuality ?? undefined } : {}),
      stressLevel,
      energyLevel,
      symptoms: selectedSymptoms,
      dailyNotes: dailyNotes.trim(),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Saved!", "Your daily review has been recorded.");
  }

  async function getCoachAdvice() {
    if (!coachTopic) {
      Alert.alert("Pick a Topic", "Please select a topic first.");
      return;
    }
    setCoachLoading(true);
    setCoachAdvice("");
    try {
      const profile = data?.profile;
      const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "";
      const base = domain ? `https://${domain}` : "";
      const res = await fetch(`${base}/api/fitness-ai/health-advice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: coachTopic,
          userProfile: {
            age: profile?.age,
            gender: profile?.gender,
            weight: profile?.weight,
            height: profile?.height,
            goal: profile?.goal,
            activityLevel: profile?.activityLevel,
            medicalConditions: profile?.medicalConditions,
            todaySymptoms: selectedSymptoms,
          },
        }),
      });
      const json = await res.json();
      const advice = json.advice ?? json.message ?? "Could not generate advice.";
      setCoachAdvice(advice);
    } catch {
      setCoachAdvice("Could not reach AI coach. Please check your internet connection.");
    } finally {
      setCoachLoading(false);
    }
  }

  async function toggleSpeech() {
    const speaking = await Speech.isSpeakingAsync();
    if (speaking) {
      await Speech.stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      Speech.speak(coachAdvice, {
        language: "en-US",
        pitch: 1.0,
        rate: 0.9,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    }
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  const phaseLabel = breathPhase.charAt(0).toUpperCase() + breathPhase.slice(1);
  const phaseColor = breathPhase === "inhale" ? "#00C896" : breathPhase === "hold" ? "#F59E0B" : "#7C3AED";

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#7C3AED", "#6D28D9"]}
        style={[styles.header, { paddingTop: topPad + 16 }]}
      >
        <Text style={styles.headerTitle}>Wellness Center</Text>
        <Text style={styles.headerSub}>Mind, body, and soul in balance</Text>
        <View style={styles.streakRow}>
          <View style={styles.streakPill}>
            <Ionicons name="flame" size={18} color="#FF7043" />
            <Text style={styles.streakText}>{data?.currentStreak ?? 0} day streak</Text>
          </View>
          <View style={styles.streakPill}>
            <Ionicons name="trophy" size={18} color="#F59E0B" />
            <Text style={styles.streakText}>{data?.badges?.filter((b) => b.earned).length ?? 1} badges</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.tabBarScroll, { backgroundColor: colors.card }]}
        contentContainerStyle={styles.tabBarContent}
      >
        {([
          { id: "sleep", label: "Sleep & Review", icon: "moon-outline" },
          { id: "mindful", label: "Breathing", icon: "leaf-outline" },
          { id: "coach", label: "AI Coach", icon: "chatbubble-ellipses-outline" },
          { id: "badges", label: "Badges", icon: "trophy-outline" },
          { id: "community", label: "Community", icon: "people-outline" },
        ] as const).map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, activeTab === t.id && { borderBottomColor: colors.wellness, borderBottomWidth: 2 }]}
            onPress={() => setActiveTab(t.id)}
          >
            <Ionicons name={t.icon} size={16} color={activeTab === t.id ? colors.wellness : colors.mutedForeground} />
            <Text style={[styles.tabText, { color: activeTab === t.id ? colors.wellness : colors.mutedForeground }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.content}>

        {activeTab === "sleep" && (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Sleep Tracker</Text>
              <View style={styles.sleepInputRow}>
                <TextInput
                  style={[styles.sleepInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  value={sleepHours}
                  onChangeText={setSleepHours}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.mutedForeground}
                />
                <Text style={[styles.hoursLabel, { color: colors.foreground }]}>hours slept</Text>
              </View>
              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Sleep Quality</Text>
              <View style={styles.qualityRow}>
                {SLEEP_QUALITIES.map((q) => (
                  <TouchableOpacity
                    key={q.id}
                    style={[
                      styles.qualityBtn,
                      { borderColor: q.color + "44" },
                      sleepQuality === q.id && { backgroundColor: q.color, borderColor: q.color },
                    ]}
                    onPress={() => setSleepQuality(q.id as any)}
                  >
                    <Ionicons name={q.icon as any} size={18} color={sleepQuality === q.id ? "#FFFFFF" : q.color} />
                    <Text style={[styles.qualityLabel, { color: sleepQuality === q.id ? "#FFFFFF" : q.color }]}>
                      {q.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardTitleRow}>
                <Ionicons name="clipboard-outline" size={20} color={colors.wellness} />
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Daily Health Review</Text>
              </View>
              <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>
                Note anything unusual you felt today — symptoms, changes, or observations.
              </Text>

              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Energy Level: {energyLevel}/10</Text>
              <View style={styles.sliderContainer}>
                {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                  <TouchableOpacity
                    key={n}
                    style={[styles.sliderDot, { backgroundColor: n <= energyLevel ? "#F59E0B" : colors.muted }]}
                    onPress={() => setEnergyLevel(n)}
                  />
                ))}
              </View>

              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Stress Level: {stressLevel}/10</Text>
              <View style={styles.sliderContainer}>
                {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                  <TouchableOpacity
                    key={n}
                    style={[styles.sliderDot, { backgroundColor: n <= stressLevel ? colors.wellness : colors.muted }]}
                    onPress={() => setStressLevel(n)}
                  />
                ))}
              </View>

              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
                Any symptoms or abnormalities?
              </Text>
              <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>
                Tap all that apply. Leave blank if feeling well.
              </Text>
              <View style={styles.symptomsGrid}>
                {COMMON_SYMPTOMS.map((s) => (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.symptomChip,
                      { borderColor: colors.border, backgroundColor: colors.muted },
                      selectedSymptoms.includes(s) && { backgroundColor: colors.destructive + "18", borderColor: colors.destructive },
                    ]}
                    onPress={() => toggleSymptom(s)}
                  >
                    {selectedSymptoms.includes(s) && (
                      <Ionicons name="checkmark-circle" size={12} color={colors.destructive} />
                    )}
                    <Text style={[
                      styles.symptomChipText,
                      { color: selectedSymptoms.includes(s) ? colors.destructive : colors.foreground },
                    ]}>
                      {s}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Notes & Observations</Text>
              <TextInput
                style={[styles.notesInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                value={dailyNotes}
                onChangeText={setDailyNotes}
                placeholder="Describe how you felt today — any pain, unusual feelings, mood changes, or health observations..."
                placeholderTextColor={colors.mutedForeground}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              {selectedSymptoms.length > 0 && (
                <View style={[styles.symptomWarning, { backgroundColor: colors.warning + "14", borderColor: colors.warning }]}>
                  <Ionicons name="alert-circle-outline" size={16} color={colors.warning} />
                  <Text style={[styles.symptomWarningText, { color: colors.foreground }]}>
                    If symptoms are severe or persistent, please consult a healthcare professional.
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.wellness }]}
                onPress={saveDailyReview}
              >
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Save Daily Review</Text>
              </TouchableOpacity>
            </View>

            {recentLogs.filter((l) => l.sleep).length > 0 && (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Sleep History (7 Days)</Text>
                {recentLogs
                  .filter((l) => l.sleep)
                  .slice(-7)
                  .reverse()
                  .map((log) => {
                    const quality = SLEEP_QUALITIES.find((q) => q.id === log.sleepQuality);
                    const hasSymptoms = (log.symptoms ?? []).length > 0;
                    return (
                      <View key={log.date} style={[styles.sleepHistoryRow, { borderBottomColor: colors.border }]}>
                        <View style={styles.sleepHistoryLeft}>
                          <Text style={[styles.sleepHistoryDate, { color: colors.mutedForeground }]}>
                            {formatDate(log.date)}
                          </Text>
                          {log.dailyNotes ? (
                            <Text style={[styles.sleepHistoryNote, { color: colors.mutedForeground }]} numberOfLines={1}>
                              "{log.dailyNotes}"
                            </Text>
                          ) : null}
                          {hasSymptoms && (
                            <View style={styles.symptomTagRow}>
                              {(log.symptoms ?? []).slice(0, 3).map((s) => (
                                <View key={s} style={[styles.symptomTag, { backgroundColor: colors.destructive + "18" }]}>
                                  <Text style={[styles.symptomTagText, { color: colors.destructive }]}>{s}</Text>
                                </View>
                              ))}
                              {(log.symptoms ?? []).length > 3 && (
                                <Text style={[styles.moreSymptoms, { color: colors.mutedForeground }]}>
                                  +{(log.symptoms ?? []).length - 3} more
                                </Text>
                              )}
                            </View>
                          )}
                        </View>
                        <View style={styles.sleepHistoryRight}>
                          <View style={styles.sleepHoursRow}>
                            <Ionicons name="moon" size={14} color={colors.wellness} />
                            <Text style={[styles.sleepHistoryHours, { color: colors.foreground }]}>
                              {log.sleep}h
                            </Text>
                          </View>
                          {quality && (
                            <View style={[styles.qualityDot, { backgroundColor: quality.color + "22" }]}>
                              <Text style={[styles.qualityDotText, { color: quality.color }]}>{quality.label}</Text>
                            </View>
                          )}
                          {log.energyLevel && (
                            <Text style={[styles.energyText, { color: "#F59E0B" }]}>
                              ⚡ {log.energyLevel}/10
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
              </View>
            )}
          </>
        )}

        {activeTab === "mindful" && (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Breathing Exercise</Text>
              <View style={styles.patternsRow}>
                {BREATHING_PATTERNS.map((p) => (
                  <TouchableOpacity
                    key={p.name}
                    style={[
                      styles.patternCard,
                      { borderColor: selectedBreathing.name === p.name ? p.color : colors.border },
                      selectedBreathing.name === p.name && { backgroundColor: p.color + "11" },
                    ]}
                    onPress={() => {
                      setSelectedBreathing(p);
                      if (breathingActive) stopBreathing();
                    }}
                  >
                    <Text style={[styles.patternName, { color: colors.foreground }]}>{p.name}</Text>
                    <Text style={[styles.patternDesc, { color: colors.mutedForeground }]}>{p.description}</Text>
                    <Text style={[styles.patternTiming, { color: p.color }]}>
                      {p.inhale}s · {p.hold > 0 ? `${p.hold}s · ` : ""}{p.exhale}s
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.breathCenter}>
                <Animated.View
                  style={[
                    styles.breathCircle,
                    {
                      backgroundColor: (breathingActive ? phaseColor : colors.wellness) + "22",
                      borderColor: breathingActive ? phaseColor : colors.wellness,
                      transform: [{ scale: breathAnim }],
                    },
                  ]}
                >
                  <View style={[styles.breathInner, { backgroundColor: breathingActive ? phaseColor : colors.wellness }]}>
                    <Text style={styles.breathPhaseText}>
                      {breathingActive ? phaseLabel : "Ready"}
                    </Text>
                    {breathingActive && phaseSeconds > 0 && (
                      <Text style={styles.breathSecondsText}>{phaseSeconds}s</Text>
                    )}
                  </View>
                </Animated.View>

                <View style={styles.phaseIndicators}>
                  {[
                    { label: "Inhale", active: breathPhase === "inhale" },
                    ...(selectedBreathing.hold > 0 ? [{ label: "Hold", active: breathPhase === "hold" }] : []),
                    { label: "Exhale", active: breathPhase === "exhale" },
                  ].map((p) => (
                    <View
                      key={p.label}
                      style={[
                        styles.phaseIndicator,
                        { backgroundColor: p.active && breathingActive ? phaseColor : colors.muted },
                      ]}
                    >
                      <Text style={[styles.phaseIndicatorText, { color: p.active && breathingActive ? "#FFFFFF" : colors.mutedForeground }]}>
                        {p.label}
                      </Text>
                    </View>
                  ))}
                </View>

                {breathingActive && (
                  <Text style={[styles.breathCount, { color: colors.mutedForeground }]}>
                    Cycle {breathCount + 1}
                  </Text>
                )}
              </View>

              <TouchableOpacity
                style={[styles.breathBtn, { backgroundColor: breathingActive ? colors.destructive : colors.wellness }]}
                onPress={breathingActive ? stopBreathing : startBreathing}
              >
                <Ionicons name={breathingActive ? "stop" : "play"} size={20} color="#FFFFFF" />
                <Text style={styles.breathBtnText}>{breathingActive ? "Stop" : "Start Breathing"}</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Mindfulness Tips</Text>
              {[
                { icon: "leaf", tip: "Take 3 deep breaths when feeling overwhelmed" },
                { icon: "sunny", tip: "Spend 10 minutes in morning sunlight to reset your circadian rhythm" },
                { icon: "journal", tip: "Write 3 things you are grateful for each evening" },
                { icon: "walk", tip: "A 5-minute walk can reset your mood instantly" },
                { icon: "musical-notes", tip: "Calming music for 15 minutes can lower cortisol levels" },
              ].map((tip, i) => (
                <View key={i} style={[styles.tipRow, { borderTopColor: colors.border }]}>
                  <View style={[styles.tipIcon, { backgroundColor: colors.wellness + "22" }]}>
                    <Ionicons name={tip.icon as any} size={18} color={colors.wellness} />
                  </View>
                  <Text style={[styles.tipText, { color: colors.foreground }]}>{tip.tip}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {activeTab === "coach" && (
          <>
            <View style={[styles.coachHeader, { backgroundColor: colors.wellness + "14", borderColor: colors.wellness }]}>
              <Ionicons name="mic" size={22} color={colors.wellness} />
              <View style={styles.coachHeaderText}>
                <Text style={[styles.coachHeaderTitle, { color: colors.foreground }]}>AI Wellness Coach</Text>
                <Text style={[styles.coachHeaderSub, { color: colors.mutedForeground }]}>
                  Personalized advice · spoken aloud · requires internet
                </Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Choose a Topic</Text>
              <View style={styles.topicsGrid}>
                {COACH_TOPICS.map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.topicBtn,
                      { borderColor: colors.border, backgroundColor: colors.muted },
                      coachTopic === t.id && { backgroundColor: colors.wellness + "18", borderColor: colors.wellness },
                    ]}
                    onPress={() => { setCoachTopic(t.id); setCoachAdvice(""); Haptics.selectionAsync(); }}
                  >
                    <Ionicons name={t.icon as any} size={20} color={coachTopic === t.id ? colors.wellness : colors.mutedForeground} />
                    <Text style={[styles.topicLabel, { color: coachTopic === t.id ? colors.wellness : colors.foreground }]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[
                  styles.coachBtn,
                  { backgroundColor: coachLoading ? colors.muted : colors.wellness },
                ]}
                onPress={getCoachAdvice}
                disabled={coachLoading}
              >
                {coachLoading ? (
                  <ActivityIndicator color={colors.foreground} />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                    <Text style={styles.coachBtnText}>Get Personalized Advice</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {coachAdvice ? (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.wellness }]}>
                <View style={styles.adviceHeader}>
                  <View style={[styles.coachAvatar, { backgroundColor: colors.wellness }]}>
                    <Ionicons name="fitness" size={20} color="#FFFFFF" />
                  </View>
                  <Text style={[styles.adviceTitle, { color: colors.foreground }]}>Your Coach Says</Text>
                  <TouchableOpacity
                    style={[styles.speakBtn, { backgroundColor: isSpeaking ? colors.destructive + "18" : colors.wellness + "18" }]}
                    onPress={toggleSpeech}
                  >
                    <Ionicons
                      name={isSpeaking ? "stop-circle" : "volume-high"}
                      size={18}
                      color={isSpeaking ? colors.destructive : colors.wellness}
                    />
                    <Text style={[styles.speakBtnText, { color: isSpeaking ? colors.destructive : colors.wellness }]}>
                      {isSpeaking ? "Stop" : "Listen"}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.adviceText, { color: colors.foreground }]}>{coachAdvice}</Text>
              </View>
            ) : null}
          </>
        )}

        {activeTab === "badges" && (
          <>
            <View style={[styles.streakCard, { backgroundColor: colors.wellness + "18", borderColor: colors.wellness }]}>
              <View style={styles.streakCardContent}>
                <Ionicons name="flame" size={40} color="#FF7043" />
                <View>
                  <Text style={[styles.streakNum, { color: colors.foreground }]}>{data?.currentStreak ?? 0}</Text>
                  <Text style={[styles.streakCardLabel, { color: colors.mutedForeground }]}>Day Streak</Text>
                </View>
                <View>
                  <Text style={[styles.streakNum, { color: colors.foreground }]}>{data?.longestStreak ?? 0}</Text>
                  <Text style={[styles.streakCardLabel, { color: colors.mutedForeground }]}>Best Streak</Text>
                </View>
              </View>
            </View>

            <Text style={[styles.badgeSectionTitle, { color: colors.foreground }]}>Your Badges</Text>
            <View style={styles.badgeGrid}>
              {(data?.badges ?? []).map((badge) => (
                <View
                  key={badge.id}
                  style={[
                    styles.badgeCard,
                    { backgroundColor: colors.card, borderColor: badge.earned ? colors.wellness : colors.border },
                    !badge.earned && { opacity: 0.5 },
                  ]}
                >
                  <View style={[styles.badgeIcon, { backgroundColor: badge.earned ? colors.wellness + "22" : colors.muted }]}>
                    <Ionicons name={badge.icon as any} size={28} color={badge.earned ? colors.wellness : colors.mutedForeground} />
                  </View>
                  <Text style={[styles.badgeName, { color: colors.foreground }]}>{badge.name}</Text>
                  <Text style={[styles.badgeDesc, { color: colors.mutedForeground }]}>{badge.description}</Text>
                  {badge.earned && (
                    <View style={[styles.earnedBadge, { backgroundColor: colors.success + "22" }]}>
                      <Ionicons name="checkmark" size={12} color={colors.success} />
                      <Text style={[styles.earnedText, { color: colors.success }]}>Earned</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>

            <Text style={[styles.badgeSectionTitle, { color: colors.foreground }]}>Active Challenges</Text>
            {(data?.challenges ?? []).map((challenge) => (
              <View
                key={challenge.id}
                style={[
                  styles.challengeCard,
                  { backgroundColor: colors.card, borderColor: challenge.completed ? colors.success : colors.border },
                ]}
              >
                <View style={styles.challengeHeader}>
                  <View style={styles.challengeTextWrap}>
                    <Text style={[styles.challengeName, { color: colors.foreground }]}>{challenge.name}</Text>
                    <Text style={[styles.challengeDesc, { color: colors.mutedForeground }]}>{challenge.description}</Text>
                  </View>
                  {challenge.completed && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                  )}
                </View>
                <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: challenge.completed ? colors.success : colors.wellness,
                        width: `${Math.min((challenge.current / challenge.target) * 100, 100)}%` as any,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.challengeProgress, { color: colors.mutedForeground }]}>
                  {challenge.current} / {challenge.target} {challenge.unit}
                </Text>
              </View>
            ))}
          </>
        )}

        {activeTab === "community" && (
          <>
            <View style={[styles.communityNote, { backgroundColor: colors.info + "14", borderColor: colors.info }]}>
              <Ionicons name="people" size={20} color={colors.info} />
              <Text style={[styles.communityNoteText, { color: colors.info }]}>
                Community highlights — connect and stay motivated
              </Text>
            </View>
            {COMMUNITY_POSTS.map((post, i) => (
              <View key={i} style={[styles.postCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.postHeader}>
                  <View style={[styles.avatar, { backgroundColor: colors.wellness }]}>
                    <Text style={styles.avatarText}>{post.user.charAt(0)}</Text>
                  </View>
                  <View style={styles.postMeta}>
                    <Text style={[styles.postUser, { color: colors.foreground }]}>{post.user}</Text>
                    <Text style={[styles.postTime, { color: colors.mutedForeground }]}>{post.time}</Text>
                  </View>
                </View>
                <Text style={[styles.postText, { color: colors.foreground }]}>{post.text}</Text>
                <View style={styles.postActions}>
                  <TouchableOpacity style={styles.likeBtn} onPress={() => Haptics.selectionAsync()}>
                    <Ionicons name="heart-outline" size={18} color={colors.mutedForeground} />
                    <Text style={[styles.likeCount, { color: colors.mutedForeground }]}>{post.likes}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  headerSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.8)", marginTop: 4 },
  streakRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  streakPill: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255,255,255,0.2)", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  streakText: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  tabBarScroll: {},
  tabBarContent: { flexDirection: "row", paddingHorizontal: 4 },
  tab: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 6, minWidth: 100 },
  tabText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  content: { padding: 16, gap: 16 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  sleepInputRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sleepInput: { width: 100, borderRadius: 12, borderWidth: 1, padding: 14, fontSize: 28, fontFamily: "Inter_700Bold", textAlign: "center" },
  hoursLabel: { fontSize: 16, fontFamily: "Inter_500Medium" },
  sectionLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  qualityRow: { flexDirection: "row", gap: 6 },
  qualityBtn: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, gap: 3 },
  qualityLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  sliderContainer: { flexDirection: "row", gap: 5, alignItems: "center" },
  sliderDot: { flex: 1, height: 8, borderRadius: 4 },
  symptomsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  symptomChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  symptomChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  notesInput: { borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 100, lineHeight: 20 },
  symptomWarning: { flexDirection: "row", gap: 8, padding: 10, borderRadius: 10, borderWidth: 1, alignItems: "flex-start" },
  symptomWarningText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  saveBtn: { height: 50, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  saveBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  sleepHistoryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingVertical: 12, borderBottomWidth: 1, gap: 8 },
  sleepHistoryLeft: { flex: 1, gap: 4 },
  sleepHistoryRight: { alignItems: "flex-end", gap: 4 },
  sleepHistoryDate: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sleepHistoryNote: { fontSize: 11, fontFamily: "Inter_400Regular", fontStyle: "italic" },
  sleepHoursRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  sleepHistoryHours: { fontSize: 18, fontFamily: "Inter_700Bold" },
  qualityDot: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  qualityDotText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  energyText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  symptomTagRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  symptomTag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  symptomTagText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  moreSymptoms: { fontSize: 10, fontFamily: "Inter_400Regular" },
  patternsRow: { gap: 8 },
  patternCard: { padding: 14, borderRadius: 14, borderWidth: 1.5, gap: 4 },
  patternName: { fontSize: 14, fontFamily: "Inter_700Bold" },
  patternDesc: { fontSize: 11, fontFamily: "Inter_400Regular" },
  patternTiming: { fontSize: 13, fontFamily: "Inter_700Bold", marginTop: 2 },
  breathCenter: { alignItems: "center", gap: 16, paddingVertical: 16 },
  breathCircle: { width: 160, height: 160, borderRadius: 80, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  breathInner: { width: 104, height: 104, borderRadius: 52, alignItems: "center", justifyContent: "center" },
  breathPhaseText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  breathSecondsText: { color: "rgba(255,255,255,0.85)", fontSize: 22, fontFamily: "Inter_700Bold" },
  phaseIndicators: { flexDirection: "row", gap: 8 },
  phaseIndicator: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  phaseIndicatorText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  breathCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  breathBtn: { height: 50, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  breathBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  tipRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingTop: 12, borderTopWidth: 1 },
  tipIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tipText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  coachHeader: { flexDirection: "row", gap: 12, padding: 16, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  coachHeaderText: { flex: 1 },
  coachHeaderTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  coachHeaderSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  topicsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  topicBtn: { width: "47%", flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1 },
  topicLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", flex: 1 },
  coachBtn: { height: 50, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  coachBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  adviceHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  coachAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  adviceTitle: { flex: 1, fontSize: 15, fontFamily: "Inter_700Bold" },
  speakBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  speakBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  adviceText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  streakCard: { borderRadius: 16, padding: 20, borderWidth: 1 },
  streakCardContent: { flexDirection: "row", alignItems: "center", justifyContent: "space-around" },
  streakNum: { fontSize: 36, fontFamily: "Inter_700Bold" },
  streakCardLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  badgeSectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  badgeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  badgeCard: { width: "47%", borderRadius: 14, padding: 16, borderWidth: 1, gap: 8, alignItems: "center" },
  badgeIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  badgeName: { fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "center" },
  badgeDesc: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center" },
  earnedBadge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  earnedText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  challengeCard: { borderRadius: 14, padding: 16, borderWidth: 1, gap: 10 },
  challengeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  challengeTextWrap: { flex: 1, paddingRight: 8 },
  challengeName: { fontSize: 15, fontFamily: "Inter_700Bold" },
  challengeDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  progressBar: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  challengeProgress: { fontSize: 12, fontFamily: "Inter_500Medium" },
  communityNote: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  communityNoteText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  postCard: { borderRadius: 14, padding: 16, borderWidth: 1, gap: 10 },
  postHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  postMeta: { flex: 1 },
  postUser: { fontSize: 14, fontFamily: "Inter_700Bold" },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  postText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  postActions: { flexDirection: "row" },
  likeBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  likeCount: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
