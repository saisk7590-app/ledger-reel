interface HeatmapProps {
  values: number[]; // one entry per day, arbitrary length
  maxLevel?: number;
}

export function Heatmap({ values, maxLevel = 4 }: HeatmapProps) {
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-1">
      {values.map((v, i) => {
        const level = Math.min(maxLevel, v);
        return (
          <div
            key={i}
            className="h-2.5 w-2.5 rounded-sm"
            style={{
              background: level === 0 ? 'var(--border)' : 'var(--accent)',
              opacity: level === 0 ? 1 : 0.25 + level * 0.18,
            }}
          />
        );
      })}
    </div>
  );
}
