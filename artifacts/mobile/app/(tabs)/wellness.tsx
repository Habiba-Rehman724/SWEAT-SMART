import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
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
import { useColors } from "@/hooks/useColors";

type Tab = "sleep" | "mindful" | "badges" | "community";

const BREATHING_PATTERNS = [
  { name: "4-7-8 Relaxing", inhale: 4, hold: 7, exhale: 8, description: "Reduces anxiety and aids sleep" },
  { name: "Box Breathing", inhale: 4, hold: 4, exhale: 4, description: "Improves focus and reduces stress" },
  { name: "Energizing Breath", inhale: 4, hold: 0, exhale: 4, description: "Boosts energy and alertness" },
];

const SLEEP_QUALITIES = [
  { id: "poor", label: "Poor", icon: "sad-outline", color: "#EF4444" },
  { id: "fair", label: "Fair", icon: "remove-outline", color: "#F59E0B" },
  { id: "good", label: "Good", icon: "happy-outline", color: "#3B82F6" },
  { id: "excellent", label: "Excellent", icon: "star-outline", color: "#10B981" },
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
  const { data, logToday, getTodayLog } = useHealth();

  const [activeTab, setActiveTab] = useState<Tab>("sleep");
  const [sleepHours, setSleepHours] = useState("");
  const [sleepQuality, setSleepQuality] = useState<"poor" | "fair" | "good" | "excellent" | null>(null);
  const [stressLevel, setStressLevel] = useState(5);
  const [selectedBreathing, setSelectedBreathing] = useState(BREATHING_PATTERNS[0]);
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<"inhale" | "hold" | "exhale">("inhale");
  const [breathCount, setBreathCount] = useState(0);
  const breathAnim = useRef(new Animated.Value(0.6)).current;
  const breathInterval = useRef<NodeJS.Timeout | null>(null);

  const today = getTodayLog();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function startBreathing() {
    setBreathingActive(true);
    setBreathCount(0);
    setBreathPhase("inhale");
    runBreathCycle();
  }

  function stopBreathing() {
    setBreathingActive(false);
    if (breathInterval.current) clearTimeout(breathInterval.current);
    breathAnim.setValue(0.6);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function runBreathCycle() {
    const { inhale, hold, exhale } = selectedBreathing;
    setBreathPhase("inhale");
    Animated.timing(breathAnim, { toValue: 1, duration: inhale * 1000, useNativeDriver: false }).start(() => {
      if (!breathingActive) return;
      setBreathPhase("hold");
      breathInterval.current = setTimeout(() => {
        setBreathPhase("exhale");
        Animated.timing(breathAnim, { toValue: 0.6, duration: exhale * 1000, useNativeDriver: false }).start(() => {
          setBreathCount((c) => c + 1);
          runBreathCycle();
        });
      }, hold * 1000);
    });
  }

  async function saveSleepLog() {
    if (!sleepHours) return;
    await logToday({
      sleep: parseFloat(sleepHours),
      sleepQuality: sleepQuality ?? undefined,
      stressLevel,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Logged!", "Sleep data saved for today.");
  }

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

      <View style={[styles.tabBar, { backgroundColor: colors.card }]}>
        {([
          { id: "sleep", label: "Sleep", icon: "moon-outline" },
          { id: "mindful", label: "Mindfulness", icon: "leaf-outline" },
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
      </View>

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
                  placeholder="Hours slept"
                  placeholderTextColor={colors.mutedForeground}
                />
                <Text style={[styles.hoursLabel, { color: colors.foreground }]}>hours</Text>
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
                    <Ionicons name={q.icon as any} size={20} color={sleepQuality === q.id ? "#FFFFFF" : q.color} />
                    <Text style={[styles.qualityLabel, { color: sleepQuality === q.id ? "#FFFFFF" : q.color }]}>
                      {q.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={[styles.sectionLabel, { color: colors.foreground }]}>
                Stress Level: {stressLevel}/10
              </Text>
              <View style={styles.sliderContainer}>
                {[1,2,3,4,5,6,7,8,9,10].map((n) => (
                  <TouchableOpacity
                    key={n}
                    style={[
                      styles.sliderDot,
                      { backgroundColor: n <= stressLevel ? colors.wellness : colors.muted },
                    ]}
                    onPress={() => setStressLevel(n)}
                  />
                ))}
              </View>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: colors.wellness }]}
                onPress={saveSleepLog}
              >
                <Text style={styles.saveBtnText}>Save Sleep Data</Text>
              </TouchableOpacity>
            </View>

            {today.sleep && (
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Today's Sleep</Text>
                <View style={styles.sleepStat}>
                  <Ionicons name="moon" size={36} color={colors.wellness} />
                  <View>
                    <Text style={[styles.bigSleepNum, { color: colors.foreground }]}>{today.sleep}h</Text>
                    <Text style={[styles.sleepSubtitle, { color: colors.mutedForeground }]}>
                      {today.sleep >= 8 ? "Great sleep!" : today.sleep >= 6 ? "Fair sleep" : "Try to sleep more"}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </>
        )}

        {activeTab === "mindful" && (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Breathing Exercise</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.patternsRow}>
                  {BREATHING_PATTERNS.map((p) => (
                    <TouchableOpacity
                      key={p.name}
                      style={[
                        styles.patternCard,
                        { borderColor: selectedBreathing.name === p.name ? colors.wellness : colors.border },
                        selectedBreathing.name === p.name && { backgroundColor: colors.wellness + "11" },
                      ]}
                      onPress={() => { setSelectedBreathing(p); if (breathingActive) stopBreathing(); }}
                    >
                      <Text style={[styles.patternName, { color: colors.foreground }]}>{p.name}</Text>
                      <Text style={[styles.patternDesc, { color: colors.mutedForeground }]}>{p.description}</Text>
                      <Text style={[styles.patternTiming, { color: colors.wellness }]}>
                        {p.inhale}s · {p.hold}s · {p.exhale}s
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              <View style={styles.breathCenter}>
                <Animated.View
                  style={[
                    styles.breathCircle,
                    {
                      backgroundColor: colors.wellness + "33",
                      borderColor: colors.wellness,
                      transform: [{ scale: breathAnim }],
                    },
                  ]}
                >
                  <View style={[styles.breathInner, { backgroundColor: colors.wellness }]}>
                    <Text style={styles.breathPhaseText}>
                      {breathingActive ? breathPhase.charAt(0).toUpperCase() + breathPhase.slice(1) : "Ready"}
                    </Text>
                  </View>
                </Animated.View>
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
                { icon: "sunny", tip: "Spend 10 minutes in morning sunlight to reset circadian rhythm" },
                { icon: "journal", tip: "Write 3 things you are grateful for each evening" },
                { icon: "walk", tip: "A 5-minute walk can reset your mood instantly" },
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
                  <View>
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
  tabBar: { flexDirection: "row" },
  tab: { flex: 1, flexDirection: "column", alignItems: "center", paddingVertical: 12, gap: 4 },
  tabText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  content: { padding: 20, gap: 16 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  sleepInputRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sleepInput: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 14, fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  hoursLabel: { fontSize: 16, fontFamily: "Inter_500Medium" },
  sectionLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  qualityRow: { flexDirection: "row", gap: 8 },
  qualityBtn: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, gap: 4 },
  qualityLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  sliderContainer: { flexDirection: "row", gap: 6, alignItems: "center" },
  sliderDot: { flex: 1, height: 8, borderRadius: 4 },
  saveBtn: { height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  saveBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  sleepStat: { flexDirection: "row", alignItems: "center", gap: 16 },
  bigSleepNum: { fontSize: 36, fontFamily: "Inter_700Bold" },
  sleepSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular" },
  patternsRow: { flexDirection: "row", gap: 12 },
  patternCard: { width: 160, padding: 14, borderRadius: 14, borderWidth: 1.5, gap: 6 },
  patternName: { fontSize: 13, fontFamily: "Inter_700Bold" },
  patternDesc: { fontSize: 11, fontFamily: "Inter_400Regular" },
  patternTiming: { fontSize: 13, fontFamily: "Inter_700Bold" },
  breathCenter: { alignItems: "center", gap: 12, paddingVertical: 16 },
  breathCircle: { width: 160, height: 160, borderRadius: 80, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  breathInner: { width: 100, height: 100, borderRadius: 50, alignItems: "center", justifyContent: "center" },
  breathPhaseText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  breathCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  breathBtn: { height: 48, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  breathBtnText: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  tipRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingTop: 12, borderTopWidth: 1 },
  tipIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tipText: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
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
  challengeName: { fontSize: 15, fontFamily: "Inter_700Bold" },
  challengeDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  progressBar: { height: 8, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 4 },
  challengeProgress: { fontSize: 12, fontFamily: "Inter_400Regular" },
  communityNote: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1 },
  communityNoteText: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  postCard: { borderRadius: 14, padding: 16, borderWidth: 1, gap: 12 },
  postHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  postMeta: { flex: 1 },
  postUser: { fontSize: 14, fontFamily: "Inter_700Bold" },
  postTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  postText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
  postActions: { flexDirection: "row" },
  likeBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  likeCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
