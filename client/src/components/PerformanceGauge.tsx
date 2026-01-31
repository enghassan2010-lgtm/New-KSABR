import React from "react";

interface PerformanceGaugeProps {
  title: string;
  subtitle: string;
  value: number;
  ranges: {
    color: string;
    label: string;
    min: number;
    max: number;
  }[];
  trend?: "up" | "down";
}

export function PerformanceGauge({
  title,
  subtitle,
  value,
  ranges,
  trend,
}: PerformanceGaugeProps) {
  // Calculate gauge angle (180 degrees = semicircle)
  const minValue = ranges[0].min;
  const maxValue = ranges[ranges.length - 1].max;
  const percentage = ((value - minValue) / (maxValue - minValue)) * 100;
  const angle = (percentage / 100) * 180 - 90; // -90 to 90 degrees

  // Determine current color based on value
  const currentRange = ranges.find((r) => value >= r.min && value <= r.max);
  const currentColor = currentRange?.color || ranges[0].color;

  // Create SVG arc path for each range
  const createArc = (startAngle: number, endAngle: number) => {
    const start = (startAngle * Math.PI) / 180;
    const end = (endAngle * Math.PI) / 180;
    const x1 = 50 + 40 * Math.cos(start);
    const y1 = 50 + 40 * Math.sin(start);
    const x2 = 50 + 40 * Math.cos(end);
    const y2 = 50 + 40 * Math.sin(end);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2}`;
  };

  return (
    <div className="flex flex-col items-center">
      {/* Title */}
      <div className="text-center mb-1">
        <h3 className="text-xs font-bold text-white">{title}</h3>
        <p className="text-[9px] text-muted-foreground">{subtitle}</p>
      </div>

      {/* Gauge */}
      <div className="relative w-32 h-16">
        <svg viewBox="0 0 100 60" className="w-full h-full">
          {/* Background arcs for each range */}
          {ranges.map((range, index) => {
            const rangeStart = ((range.min - minValue) / (maxValue - minValue)) * 180 - 90;
            const rangeEnd = ((range.max - minValue) / (maxValue - minValue)) * 180 - 90;
            return (
              <path
                key={index}
                d={createArc(rangeStart, rangeEnd)}
                fill="none"
                stroke={range.color}
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.3"
              />
            );
          })}

          {/* Active indicator */}
          <line
            x1="50"
            y1="50"
            x2={50 + 35 * Math.cos((angle * Math.PI) / 180)}
            y2={50 + 35 * Math.sin((angle * Math.PI) / 180)}
            stroke={currentColor}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="50" cy="50" r="3" fill={currentColor} />
        </svg>

        {/* Value display */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <div className={`text-xl font-bold`} style={{ color: currentColor }}>
            {value.toFixed(2)}
          </div>
          {trend && (
            <div className={`text-xs ${trend === "up" ? "text-green-500" : "text-red-500"}`}>
              {trend === "up" ? "↑" : "↓"}
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-1 space-y-0.5 w-full">
        {ranges.map((range, index) => (
          <div key={index} className="flex items-center gap-1 text-[8px]">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: range.color }}
            />
            <span className="text-muted-foreground">
              {range.label}: {range.min.toFixed(2)} - {range.max.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
