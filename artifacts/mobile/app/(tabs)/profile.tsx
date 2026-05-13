import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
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
import { useAuth } from "@/context/AuthContext";
import { useHealth } from "@/context/HealthContext";
import { useColors } from "@/hooks/useColors";

type Tab = "profile" | "health" | "settings";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, updateProfile: updateAuthProfile } = useAuth();
  const { data, updateProfile } = useHealth();

  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const profile = data?.profile;

  const [editName, setEditName] = useState(user?.name ?? "");
  const [editWeight, setEditWeight] = useState(profile?.weight?.toString() ?? "");
  const [editHeight, setEditHeight] = useState(profile?.height?.toString() ?? "");
  const [editAge, setEditAge] = useState(profile?.age?.toString() ?? "");
  const [editGender, setEditGender] = useState<"male" | "female" | "other">(profile?.gender ?? "male");

  const [newCondition, setNewCondition] = useState("");
  const [newMedication, setNewMedication] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  function startEditing() {
    setEditName(user?.name ?? "");
    setEditWeight(profile?.weight?.toString() ?? "");
    setEditHeight(profile?.height?.toString() ?? "");
    setEditAge(profile?.age?.toString() ?? "");
    setEditGender(profile?.gender ?? "male");
    setIsEditingProfile(true);
  }

  async function saveProfileEdits() {
    if (!editName.trim()) {
      Alert.alert("Error", "Name cannot be empty.");
      return;
    }
    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await updateAuthProfile({ name: editName.trim() });
      await updateProfile({
        weight: parseFloat(editWeight) || profile?.weight,
        height: parseFloat(editHeight) || profile?.height,
        age: parseInt(editAge) || profile?.age,
        gender: editGender,
      });
      setIsEditingProfile(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setIsSaving(false);
    }
  }

  async function addCondition() {
    if (!newCondition.trim()) return;
    await updateProfile({ medicalConditions: [...(profile?.medicalConditions ?? []), newCondition.trim()] });
    setNewCondition("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function removeCondition(c: string) {
    await updateProfile({ medicalConditions: profile?.medicalConditions.filter((x) => x !== c) ?? [] });
  }

  async function addMedication() {
    if (!newMedication.trim()) return;
    await updateProfile({ medications: [...(profile?.medications ?? []), newMedication.trim()] });
    setNewMedication("");
  }

  async function removeMedication(m: string) {
    await updateProfile({ medications: profile?.medications.filter((x) => x !== m) ?? [] });
  }

  async function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => logout() },
    ]);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: "#7C3AED" }]}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarLetter}>{user?.name?.charAt(0)?.toUpperCase() ?? "U"}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userHandle}>@{user?.username}</Text>
        <View style={styles.statsRow}>
          <StatItem label="Streak" value={`${data?.currentStreak ?? 0}d`} />
          <StatItem label="Workouts" value={`${data?.totalWorkouts ?? 0}`} />
          <StatItem label="Badges" value={`${data?.badges?.filter((b) => b.earned).length ?? 1}`} />
        </View>
      </View>

      <View style={[styles.tabBar, { backgroundColor: colors.card }]}>
        {([
          { id: "profile", label: "Profile", icon: "person-outline" },
          { id: "health", label: "Health Info", icon: "medkit-outline" },
          { id: "settings", label: "Settings", icon: "settings-outline" },
        ] as const).map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, activeTab === t.id && { borderBottomColor: "#7C3AED", borderBottomWidth: 2 }]}
            onPress={() => { setActiveTab(t.id); setIsEditingProfile(false); }}
          >
            <Ionicons name={t.icon} size={18} color={activeTab === t.id ? "#7C3AED" : colors.mutedForeground} />
            <Text style={[styles.tabText, { color: activeTab === t.id ? "#7C3AED" : colors.mutedForeground }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.content}>

        {activeTab === "profile" && (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Personal Information</Text>
                {!isEditingProfile ? (
                  <TouchableOpacity
                    style={[styles.editBtn, { backgroundColor: "#7C3AED" + "18", borderColor: "#7C3AED" }]}
                    onPress={startEditing}
                  >
                    <Ionicons name="pencil" size={14} color="#7C3AED" />
                    <Text style={[styles.editBtnText, { color: "#7C3AED" }]}>Edit</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.editActions}>
                    <TouchableOpacity
                      style={[styles.editBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                      onPress={() => setIsEditingProfile(false)}
                    >
                      <Text style={[styles.editBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.editBtn, { backgroundColor: "#7C3AED", borderColor: "#7C3AED" }]}
                      onPress={saveProfileEdits}
                      disabled={isSaving}
                    >
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      <Text style={[styles.editBtnText, { color: "#FFFFFF" }]}>
                        {isSaving ? "Saving..." : "Save"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {isEditingProfile ? (
                <View style={styles.editForm}>
                  <EditField label="Full Name" value={editName} onChangeText={setEditName} colors={colors} />
                  <EditField label="Weight (kg)" value={editWeight} onChangeText={setEditWeight} keyboardType="numeric" colors={colors} />
                  <EditField label="Height (cm)" value={editHeight} onChangeText={setEditHeight} keyboardType="numeric" colors={colors} />
                  <EditField label="Age (years)" value={editAge} onChangeText={setEditAge} keyboardType="numeric" colors={colors} />
                  <View style={styles.editFieldWrap}>
                    <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Gender</Text>
                    <View style={styles.genderRow}>
                      {(["male", "female", "other"] as const).map((g) => (
                        <TouchableOpacity
                          key={g}
                          style={[
                            styles.genderChip,
                            { borderColor: colors.border },
                            editGender === g && { backgroundColor: "#7C3AED", borderColor: "#7C3AED" },
                          ]}
                          onPress={() => setEditGender(g)}
                        >
                          <Text style={[styles.genderChipText, { color: editGender === g ? "#FFFFFF" : colors.foreground }]}>
                            {g.charAt(0).toUpperCase() + g.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              ) : (
                <View style={styles.infoList}>
                  <InfoRow label="Full Name" value={user?.name ?? "—"} colors={colors} />
                  <InfoRow label="Username" value={`@${user?.username ?? "—"}`} colors={colors} />
                  <InfoRow label="Email" value={user?.email ?? "—"} colors={colors} />
                  <InfoRow label="Gender" value={profile?.gender ? profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1) : "—"} colors={colors} />
                  <InfoRow label="Age" value={profile?.age ? `${profile.age} years` : "—"} colors={colors} />
                  <InfoRow label="Height" value={profile?.height ? `${profile.height} cm` : "—"} colors={colors} />
                  <InfoRow label="Weight" value={profile?.weight ? `${profile.weight} kg` : "—"} colors={colors} />
                </View>
              )}
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Fitness Goal</Text>
              <View style={styles.goalChips}>
                {(["lose_weight", "maintain", "gain_muscle"] as const).map((goal) => (
                  <TouchableOpacity
                    key={goal}
                    style={[
                      styles.goalChip,
                      { borderColor: colors.border },
                      profile?.goal === goal && { backgroundColor: "#7C3AED", borderColor: "#7C3AED" },
                    ]}
                    onPress={() => updateProfile({ goal })}
                  >
                    <Text style={[styles.goalChipText, { color: profile?.goal === goal ? "#FFFFFF" : colors.foreground }]}>
                      {goal === "lose_weight" ? "Lose Weight" : goal === "maintain" ? "Maintain" : "Gain Muscle"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Activity Level</Text>
              {(["sedentary", "light", "moderate", "active", "very_active"] as const).map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.activityRow,
                    { borderColor: colors.border, backgroundColor: colors.muted },
                    profile?.activityLevel === level && { backgroundColor: "#7C3AED18", borderColor: "#7C3AED" },
                  ]}
                  onPress={() => updateProfile({ activityLevel: level })}
                >
                  <Text style={[styles.activityLabel, { color: profile?.activityLevel === level ? "#7C3AED" : colors.foreground }]}>
                    {level.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                  </Text>
                  {profile?.activityLevel === level && (
                    <Ionicons name="checkmark-circle" size={18} color="#7C3AED" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {activeTab === "health" && (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Medical Conditions</Text>
              <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>
                This helps the AI create safer, more personalized plans for you.
              </Text>
              <View style={styles.tagInput}>
                <TextInput
                  style={[styles.input, { flex: 1, backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  value={newCondition}
                  onChangeText={setNewCondition}
                  placeholder="e.g. diabetes, hypertension, asthma"
                  placeholderTextColor={colors.mutedForeground}
                  onSubmitEditing={addCondition}
                  returnKeyType="done"
                />
                <TouchableOpacity style={[styles.addBtn, { backgroundColor: "#7C3AED" }]} onPress={addCondition}>
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <View style={styles.tagList}>
                {(profile?.medicalConditions ?? []).map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.tag, { backgroundColor: colors.warning + "22" }]}
                    onPress={() => removeCondition(c)}
                  >
                    <Text style={[styles.tagText, { color: colors.warning }]}>{c}</Text>
                    <Ionicons name="close" size={14} color={colors.warning} />
                  </TouchableOpacity>
                ))}
              </View>
              {(profile?.medicalConditions ?? []).length === 0 && (
                <Text style={[styles.emptyNote, { color: colors.mutedForeground }]}>
                  No conditions added — tap + to add any relevant medical history.
                </Text>
              )}
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Current Medications</Text>
              <Text style={[styles.cardDesc, { color: colors.mutedForeground }]}>
                Helps AI consider medication interactions when creating plans.
              </Text>
              <View style={styles.tagInput}>
                <TextInput
                  style={[styles.input, { flex: 1, backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
                  value={newMedication}
                  onChangeText={setNewMedication}
                  placeholder="e.g. metformin, lisinopril"
                  placeholderTextColor={colors.mutedForeground}
                  onSubmitEditing={addMedication}
                  returnKeyType="done"
                />
                <TouchableOpacity style={[styles.addBtn, { backgroundColor: "#7C3AED" }]} onPress={addMedication}>
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <View style={styles.tagList}>
                {(profile?.medications ?? []).map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.tag, { backgroundColor: colors.info + "22" }]}
                    onPress={() => removeMedication(m)}
                  >
                    <Text style={[styles.tagText, { color: colors.info }]}>{m}</Text>
                    <Ionicons name="close" size={14} color={colors.info} />
                  </TouchableOpacity>
                ))}
              </View>
              {(profile?.medications ?? []).length === 0 && (
                <Text style={[styles.emptyNote, { color: colors.mutedForeground }]}>
                  No medications added.
                </Text>
              )}
            </View>

            <View style={[styles.warningCard, { backgroundColor: colors.warning + "14", borderColor: colors.warning }]}>
              <Ionicons name="alert-circle-outline" size={20} color={colors.warning} />
              <Text style={[styles.warningText, { color: colors.foreground }]}>
                This information is stored locally on your device and used only to personalize your AI-generated plans. Always consult your doctor before starting a new exercise or diet program.
              </Text>
            </View>
          </>
        )}

        {activeTab === "settings" && (
          <>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Account</Text>
              <SettingRow icon="person" label="Edit Profile" color={colors.foreground} onPress={() => { setActiveTab("profile"); startEditing(); }} />
              <SettingRow icon="medkit" label="Health Information" color={colors.foreground} onPress={() => setActiveTab("health")} />
              <SettingRow icon="lock-closed" label="Privacy & Security" color={colors.foreground} onPress={() => Alert.alert("Privacy", "Your data is stored locally on your device only. Nothing is sent to external servers except AI-powered features which require internet.")} />
            </View>

            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>App Information</Text>
              <SettingRow icon="information-circle" label="SweatSmart v1.0.0" color={colors.mutedForeground} />
              <SettingRow icon="shield-checkmark" label="Data stored locally on device" color={colors.success} />
              <SettingRow icon="wifi" label="AI features require internet" color={colors.info} />
            </View>

            <TouchableOpacity
              style={[styles.logoutBtn, { borderColor: colors.destructive }]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color={colors.destructive} />
              <Text style={[styles.logoutBtnText, { color: colors.destructive }]}>Sign Out</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({ label, value, colors }: { label: string; value: string; colors: any }) {
  return (
    <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

function EditField({
  label,
  value,
  onChangeText,
  keyboardType,
  colors,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: "default" | "numeric";
  colors: any;
}) {
  return (
    <View style={styles.editFieldWrap}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        style={[styles.editInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType ?? "default"}
        autoCapitalize="words"
        placeholderTextColor={colors.mutedForeground}
      />
    </View>
  );
}

function SettingRow({
  icon,
  label,
  color,
  onPress,
}: {
  icon: string;
  label: string;
  color: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      style={[styles.settingRow, { borderBottomColor: colors.border }]}
      onPress={onPress}
    >
      <Ionicons name={icon as any} size={20} color={color} />
      <Text style={[styles.settingLabel, { color: colors.foreground }]}>{label}</Text>
      {onPress && <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 24, alignItems: "center" },
  avatarCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarLetter: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  userName: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  userHandle: { fontSize: 14, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", marginTop: 2, marginBottom: 16 },
  statsRow: { flexDirection: "row", gap: 32 },
  statItem: { alignItems: "center" },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFFFFF" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)" },
  tabBar: { flexDirection: "row" },
  tab: { flex: 1, flexDirection: "column", alignItems: "center", paddingVertical: 12, gap: 4 },
  tabText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  content: { padding: 16, gap: 16 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 12 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cardDesc: { fontSize: 13, fontFamily: "Inter_400Regular" },
  editBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  editBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  editActions: { flexDirection: "row", gap: 8 },
  editForm: { gap: 12 },
  editFieldWrap: { gap: 6 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  editInput: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  genderRow: { flexDirection: "row", gap: 8 },
  genderChip: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  genderChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  infoList: { gap: 0 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1 },
  infoLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  infoValue: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1, textAlign: "right", marginLeft: 8 },
  goalChips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  goalChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  goalChipText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  activityRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12, borderRadius: 10, borderWidth: 1 },
  activityLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  tagInput: { flexDirection: "row", gap: 8 },
  input: { borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  addBtn: { width: 48, height: 48, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tagList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  tagText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  emptyNote: { fontSize: 13, fontFamily: "Inter_400Regular" },
  warningCard: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  warningText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },
  settingRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  settingLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  logoutBtn: { height: 52, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1.5 },
  logoutBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
