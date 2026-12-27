import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface TrendLineChartProps {
  data: Array<Record<string, number | string>>;
  xKey: string;
  yKey: string;
  color?: string;
}

export function TrendLineChart({ data, xKey, yKey, color = 'var(--accent)' }: TrendLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey={xKey} stroke="var(--muted)" fontSize={11} />
        <YAxis stroke="var(--muted)" fontSize={11} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(23, 25, 35, 0.95)',
            backdropFilter: 'blur(8px)',
            borderRadius: 8,
            border: '1px solid rgba(255, 255, 255, 0.15)',
            color: '#fff',
            fontSize: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            padding: '8px 12px',
          }}
          itemStyle={{ color: '#A5B4FC', fontWeight: 600 }}
          labelStyle={{ color: '#F3F4F6', fontWeight: 700, marginBottom: 4 }}
        />
        <Line type="monotone" dataKey={yKey} stroke={color} strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
