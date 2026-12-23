// src/components/WasteHeatmap.jsx
import { reportApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';
import EmptyState from './EmptyState';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WEEKDAY_SHORT = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };

const LEVEL_STYLE = {
  Low: 'bg-brand-100 text-brand-700',
  Medium: 'bg-amber-bg text-amber-text',
  High: 'bg-rose-bg text-rose-text',
};

export default function WasteHeatmap() {
  const { data, loading, error, reload } = useApi(() => reportApi.wasteHeatmap(35), []);

  const lookup = {};
  (data || []).forEach((d) => {
    lookup[`${d.meal_type}|${d.weekday}`] = d;
  });

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15.5px] font-bold text-ink-900">Food Waste Heatmap</h2>
        <div className="flex items-center gap-3 text-[11.5px] text-ink-500">
          {Object.entries(LEVEL_STYLE).map(([level, cls]) => (
            <span key={level} className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-sm ${cls.split(' ')[0]}`} />
              {level}
            </span>
          ))}
        </div>
      </div>

      {loading && <CardSkeleton height={200} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (!data || data.length === 0) && (
        <EmptyState message="Not enough history yet to build a heatmap." />
      )}

      {!loading && !error && data?.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-center border-separate border-spacing-1.5 min-w-[520px]">
            <thead>
              <tr>
                <th className="text-left text-[11.5px] text-ink-500 font-medium w-24" />
                {WEEKDAYS.map((d) => (
                  <th key={d} className="text-[11.5px] text-ink-500 font-medium pb-1">{WEEKDAY_SHORT[d]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MEAL_TYPES.map((mt) => (
                <tr key={mt}>
                  <td className="text-left text-[12.5px] font-semibold text-ink-700 pr-2">{mt}</td>
                  {WEEKDAYS.map((day) => {
                    const cell = lookup[`${mt}|${day}`];
                    return (
                      <td key={day} className="p-0">
                        <div
                          title={cell ? `${cell.avg_wastage_pct}% avg wastage` : 'No data'}
                          className={`h-10 rounded-lg grid place-items-center text-[11px] font-semibold ${
                            cell ? LEVEL_STYLE[cell.level] : 'bg-surface-bg text-ink-300'
                          }`}
                        >
                          {cell ? cell.level[0] : '–'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
