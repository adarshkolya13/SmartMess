// src/components/WastageOverviewChart.jsx
import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { dashboardApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';

const RANGES = [
  { value: 'week', label: 'Last 7 days' },
  { value: 'month', label: 'Last 30 days' },
];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const date = new Date(label).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
  return (
    <div className="bg-ink-900 text-white rounded-xl px-3.5 py-2.5 shadow-lg text-[12.5px]">
      <p className="text-ink-300">{date}</p>
      <p className="font-bold text-[14px] mt-0.5">{payload[0].value} kg</p>
    </div>
  );
}

export default function WastageOverviewChart() {
  const [range, setRange] = useState('week');
  const { data, loading, error, reload } = useApi(() => dashboardApi.wastageOverview({ range }), [range]);

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15.5px] font-bold text-ink-900">Wastage Overview</h2>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="text-[13px] font-medium bg-surface-bg rounded-lg px-3 py-1.5 border-none outline-none text-ink-700"
        >
          {RANGES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      {loading && <CardSkeleton height={280} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (
        <div className="flex-1 min-h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#E7EDE9" />
              <XAxis
                dataKey="meal_date"
                tickFormatter={(d) => new Date(d).toLocaleDateString('en-IN', { ...(range==='week'?{weekday:'short'}:{day:'numeric',month:'short'}) })}
                tick={{ fontSize: 12, fill: '#6B7C73' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 12, fill: '#6B7C73' }} axisLine={false} tickLine={false} width={32} />
              <Tooltip content={<CustomTooltip />} />
              <Line isAnimationActive={false}
                type="monotone"
                dataKey="total_wasted_kg"
                stroke="#1F7A4D"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#1F7A4D', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
