// src/components/MealWiseWastage.jsx
import { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { dashboardApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';
import EmptyState from './EmptyState';

const COLORS = { Breakfast: '#3E9C6C', Lunch: '#F0A93A', Dinner: '#E3564A' };

export default function MealWiseWastage() {
  const { data, loading, error, reload } = useApi(() => dashboardApi.mealWiseWastage(), []);
  const [active, setActive] = useState(null);

  const chartData = (data?.breakdown || []).filter((d) => d.total_wasted_kg > 0);

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
      <h2 className="text-[15.5px] font-bold text-ink-900 mb-4">Meal-wise Wastage</h2>

      {loading && <CardSkeleton height={220} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && chartData.length === 0 && (
        <EmptyState message="No waste recorded for today yet." />
      )}

      {!loading && !error && chartData.length > 0 && (
        <div className="flex items-center gap-6">
          <div className="relative w-[140px] h-[140px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="total_wasted_kg"
                  nameKey="meal_type"
                  innerRadius={44}
                  outerRadius={68}
                  paddingAngle={3}
                  strokeWidth={0}
                  onMouseEnter={(_, i) => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.meal_type} fill={COLORS[entry.meal_type] || '#A6B3AC'} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${v} kg`, '']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 grid place-items-center pointer-events-none">
              <div className="text-center">
                <p className="text-[19px] font-extrabold text-ink-900 leading-none">{data.total_wasted_kg}</p>
                <p className="text-[10.5px] text-ink-500 mt-0.5">kg total</p>
              </div>
            </div>
          </div>

          <ul className="space-y-2.5 flex-1">
            {chartData.map((d) => (
              <li key={d.meal_type} className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-700 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[d.meal_type] }} />
                  {d.meal_type}
                </span>
                <span className="text-ink-900 font-semibold">
                  {d.total_wasted_kg} kg <span className="text-ink-500 font-normal">({d.percentage}%)</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
