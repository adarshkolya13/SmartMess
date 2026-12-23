import {Link} from 'react-router-dom';
// src/components/TopWastedItems.jsx
import { useState } from 'react';
import { dashboardApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';
import EmptyState from './EmptyState';

export default function TopWastedItems() {
  const [range, setRange] = useState('week');
  const { data, loading, error, reload } = useApi(() => dashboardApi.topWastedItems(range), [range]);

  const max = data?.length ? Math.max(...data.map((d) => Number(d.total_wasted_kg))) : 0;

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15.5px] font-bold text-ink-900">Top Wasted Items</h2>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="text-[13px] font-medium bg-surface-bg rounded-lg px-3 py-1.5 border-none outline-none text-ink-700"
        >
          <option value="week">This Week</option>
          <option value="month">This Month</option>
        </select>
      </div>

      {loading && <CardSkeleton height={220} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (!data || data.length === 0) && (
        <EmptyState message="No wastage recorded for this period." />
      )}

      {!loading && !error && data?.length > 0 && (
        <ul className="space-y-3.5">
          {data.map((item) => (
            <li key={item.item_name}>
              <div className="flex items-center justify-between text-[13px] mb-1.5">
                <span className="font-medium text-ink-900">{item.item_name}</span>
                <span className="text-ink-500 font-semibold">{Number(item.total_wasted_kg).toFixed(1)} kg</span>
              </div>
              <div className="h-2 rounded-pill bg-surface-bg overflow-hidden">
                <div
                  className="h-full rounded-pill bg-gradient-to-r from-brand-400 to-brand-600 transition-all"
                  style={{ width: `${max ? (item.total_wasted_kg / max) * 100 : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Link to="/wastage" className="block text-center mt-5 w-full text-[13px] font-semibold text-brand-600 bg-brand-50 rounded-xl py-2.5 hover:bg-brand-100 transition-colors">
        View waste tracker
      </Link>
    </div>
  );
}
