import React from 'react';

interface ColorRange {
  min: number;
  max: number;
  color: string;
  label: string;
}

interface GaugeChartProps {
  value: number;
  title: string;
  subtitle: string;
  ranges: ColorRange[];
  showArrow?: boolean;
  unit?: string;
}

export const GaugeChart: React.FC<GaugeChartProps> = ({
  value,
  title,
  subtitle,
  ranges,
  showArrow = false,
  unit = '%'
}) => {
  const size = 120;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const centerX = size / 2;
  const centerY = size / 2;
  
  // Get max value from ranges
  const maxValue = ranges[ranges.length - 1].max;
  
  // Normalize value to 0-1 range based on max
  const normalizedValue = Math.min(Math.max(value / maxValue, 0), 1);
  
  // Calculate needle angle (180 to 0 degrees, where 180 is left, 0 is right)
  const needleAngle = 180 - normalizedValue * 180;
  
  // Calculate needle position
  const needleLength = radius - 10;
  const needleX = centerX + needleLength * Math.cos((needleAngle * Math.PI) / 180);
  const needleY = centerY - needleLength * Math.sin((needleAngle * Math.PI) / 180);
  
  // Helper function to create arc path for exactly 180 degrees
  const createArcPath = (startAngle: number, endAngle: number, r: number) => {
    // Convert angles: 0 = left (180°), 1 = right (0°)
    const start = 180 - startAngle;
    const end = 180 - endAngle;
    
    const startX = centerX + r * Math.cos((start * Math.PI) / 180);
    const startY = centerY - r * Math.sin((start * Math.PI) / 180);
    const endX = centerX + r * Math.cos((end * Math.PI) / 180);
    const endY = centerY - r * Math.sin((end * Math.PI) / 180);
    
    // Always use small arc (0) for segments within 180°
    return `M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX} ${endY}`;
  };

  return (
    <div className="flex flex-col items-center">
      <div className="text-xs font-medium text-muted-foreground mb-1">▶ {title}</div>
      
      {/* SVG Gauge */}
      <svg width={size} height={size / 2 + 60} className="overflow-visible">
        {/* Background arc - exactly 180 degrees */}
        <path
          d={createArcPath(0, 180, radius)}
          fill="none"
          stroke="#1e293b"
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
        />
        
        {/* Colored ranges */}
        {ranges.map((range, i) => {
          const startAngle = (range.min / maxValue) * 180;
          const endAngle = (range.max / maxValue) * 180;
          
          return (
            <path
              key={i}
              d={createArcPath(startAngle, endAngle, radius)}
              fill="none"
              stroke={range.color}
              strokeWidth={strokeWidth}
              strokeLinecap="butt"
            />
          );
        })}
        
        {/* Center pivot */}
        <circle cx={centerX} cy={centerY} r={8} fill="#334155" stroke="#64748b" strokeWidth={2} />
        
        {/* Needle */}
        <line
          x1={centerX}
          y1={centerY}
          x2={needleX}
          y2={needleY}
          stroke="#fbbf24"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <circle cx={centerX} cy={centerY} r={5} fill="#fbbf24" />
        
        {/* Value text */}
        <text
          x={centerX}
          y={centerY + 35}
          textAnchor="middle"
          className="text-2xl font-bold fill-white"
        >
          {title === 'Quality Index' || title === 'HSE Index' ? `${(value * 100).toFixed(1)}%` : value.toFixed(2)}
        </text>
        
        {/* Arrow indicator */}
        {showArrow && (
          <text
            x={centerX + 40}
            y={centerY + 35}
            textAnchor="middle"
            className="text-xl fill-green-500"
          >
            ↑
          </text>
        )}
      </svg>
      
      {/* Subtitle */}
      <div className="text-xs text-muted-foreground mt-1 text-center">{subtitle}</div>
      
      {/* Color legend */}
      <div className="mt-3 space-y-1">
        {ranges.map((range, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: range.color }}></div>
            <span className="text-muted-foreground">{range.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
