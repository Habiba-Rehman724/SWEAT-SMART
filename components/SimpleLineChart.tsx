import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Polyline, Circle, Line, Text as SvgText } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

interface DataPoint {
  label: string;
  value: number;
}

interface SimpleLineChartProps {
  data: DataPoint[];
  color?: string;
  height?: number;
  width?: number;
  unit?: string;
  showDots?: boolean;
}

export function SimpleLineChart({
  data,
  color,
  height = 120,
  width = 300,
  unit = "",
  showDots = true,
}: SimpleLineChartProps) {
  const colors = useColors();
  const chartColor = color ?? colors.primary;

  if (!data || data.length < 2) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          Not enough data
        </Text>
      </View>
    );
  }

  const padding = { top: 10, bottom: 24, left: 8, right: 8 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const toX = (i: number) => padding.left + (i / (data.length - 1)) * chartW;
  const toY = (v: number) =>
    padding.top + chartH - ((v - minVal) / range) * chartH;

  const points = data.map((d, i) => `${toX(i)},${toY(d.value)}`).join(" ");

  return (
    <Svg width={width} height={height}>
      {/* Gridline */}
      <Line
        x1={padding.left}
        y1={padding.top + chartH / 2}
        x2={width - padding.right}
        y2={padding.top + chartH / 2}
        stroke={colors.border}
        strokeWidth={1}
        strokeDasharray="4,4"
      />
      <Polyline
        points={points}
        fill="none"
        stroke={chartColor}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showDots &&
        data.map((d, i) => (
          <Circle
            key={i}
            cx={toX(i)}
            cy={toY(d.value)}
            r={4}
            fill={chartColor}
            stroke={colors.background}
            strokeWidth={2}
          />
        ))}
      {data.map((d, i) => {
        const showLabel = data.length <= 7 || i % Math.ceil(data.length / 6) === 0 || i === data.length - 1;
        if (!showLabel) return null;
        return (
          <SvgText
            key={`l-${i}`}
            x={toX(i)}
            y={height - 4}
            fontSize={9}
            fill={colors.mutedForeground}
            textAnchor="middle"
          >
            {d.label}
          </SvgText>
        );
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
});
