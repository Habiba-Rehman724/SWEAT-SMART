import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  backgroundColor?: string;
  onPress?: () => void;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
}

export function MetricCard({
  title,
  value,
  unit,
  subtitle,
  icon,
  iconColor,
  backgroundColor,
  onPress,
  trend,
  trendValue,
}: MetricCardProps) {
  const colors = useColors();
  const bg = backgroundColor ?? colors.card;
  const iconClr = iconColor ?? colors.primary;

  const trendColor =
    trend === "up"
      ? colors.success
      : trend === "down"
      ? colors.destructive
      : colors.mutedForeground;
  const trendIcon =
    trend === "up"
      ? "trending-up"
      : trend === "down"
      ? "trending-down"
      : "remove";

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper
      style={[styles.card, { backgroundColor: bg, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.header}>
        <View
          style={[styles.iconContainer, { backgroundColor: iconClr + "22" }]}
        >
          <Ionicons name={icon} size={20} color={iconClr} />
        </View>
        {trend && trendValue && (
          <View
            style={[
              styles.trendBadge,
              { backgroundColor: trendColor + "18" },
            ]}
          >
            <Ionicons name={trendIcon as any} size={12} color={trendColor} />
            <Text style={[styles.trendText, { color: trendColor }]}>
              {trendValue}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.mutedForeground }]}>
          {title}
        </Text>
        <View style={styles.valueRow}>
          <Text style={[styles.value, { color: colors.foreground }]}>
            {value}
          </Text>
          {unit && (
            <Text style={[styles.unit, { color: colors.mutedForeground }]}>
              {unit}
            </Text>
          )}
        </View>
        {subtitle && (
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {subtitle}
          </Text>
        )}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1, flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 20,
  },
  trendText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  body: { gap: 2 },
  title: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  valueRow: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  value: { fontSize: 24, fontFamily: "Inter_700Bold" },
  unit: { fontSize: 13, fontFamily: "Inter_400Regular" },
  subtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
});
