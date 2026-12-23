// src/components/SmartWasteScore.jsx
import { reportApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';

const RATING_COLOR = {
  Excellent: '#1F7A4D',
  Good: '#3E9C6C',
  'Needs Attention': '#F0A93A',
  Poor: '#E3564A',
};

export default function SmartWasteScore() {
  const { data, loading, error, reload } = useApi(() => reportApi.smartWasteScore(), []);

  if (loading) return <CardSkeleton height={220} />;
  if (error) return <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6"><ErrorNote message={error} onRetry={reload} /></div>;

  const color = RATING_COLOR[data.rating] || '#6B7C73';
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (data.score / 100) * c;

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
      <h2 className="text-[15.5px] font-bold text-ink-900 mb-4">Smart Waste Score</h2>

      <div className="flex items-center gap-6">
        <div className="relative w-[130px] h-[130px] shrink-0">
          <svg width="130" height="130" viewBox="0 0 130 130" className="-rotate-90">
            <circle cx="65" cy="65" r={r} fill="none" stroke="#EDF2EE" strokeWidth="10" />
            <circle
              cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="10"
              strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.6s ease' }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              <p className="text-[26px] font-extrabold text-ink-900 leading-none">{data.score}</p>
              <p className="text-[11px] text-ink-500 mt-0.5">/ 100</p>
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-bold mb-3" style={{ color }}>{data.rating}</p>
          <div className="space-y-2 text-[12.5px]">
            <ScoreRow label="Wastage" value={`${data.components.wastage_percentage}%`} />
            <ScoreRow label="Prep. Efficiency" value={`${data.components.preparation_efficiency_pct}%`} />
            <ScoreRow label="Prediction Accuracy" value={`${data.components.prediction_accuracy_pct}%`} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-900">{value}</span>
    </div>
  );
}
