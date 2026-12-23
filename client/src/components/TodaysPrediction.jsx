import {Link} from 'react-router-dom';
// src/components/TodaysPrediction.jsx
import { Users, Trash2, TrendingUp, ShoppingBasket } from 'lucide-react';
import { dashboardApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';

export default function TodaysPrediction() {
  const { data, loading, error, reload } = useApi(() => dashboardApi.prediction('Lunch'), []);

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6 h-full flex flex-col">
      <h2 className="text-[15.5px] font-bold text-ink-900 mb-4">Today’s lunch forecast</h2>

      {loading && <CardSkeleton height={260} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}

      {!loading && !error && !data && (
        <div className="flex-1 grid place-items-center text-center text-ink-500 text-[13.5px] px-4">
          No meal scheduled for this slot today — add one to see a recommendation.
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="bg-brand-50 rounded-2xl p-4 flex items-center justify-between mb-4">
            <div>
              <p className="text-[12.5px] text-ink-700">Recommended Preparation</p>
              <p className="text-[26px] font-extrabold text-ink-900 leading-tight mt-0.5">
                {data.recommended_portions} <span className="text-[14px] font-semibold text-ink-700">Portions</span>
              </p>
            </div>
            <span className="grid place-items-center w-11 h-11 rounded-2xl bg-brand-500 text-white shrink-0">
              <ShoppingBasket size={20} />
            </span>
          </div>

          <div className="space-y-3.5 flex-1">
            <Row icon={Users} label="Expected Students" value={data.predicted_students} />
            <Row icon={Trash2} label="Expected Waste" value={`~${data.expected_waste} portions`} />
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[13.5px] text-ink-700">
                <TrendingUp size={16} className="text-ink-500" /> Confidence
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[13.5px] font-bold text-ink-900">{data.confidence_score}%</span>
                <ConfidenceRing value={data.confidence_score} />
              </div>
            </div>
          </div>

          <Link to="/predictions" className="block text-center mt-5 w-full bg-brand-600 hover:bg-brand-700 transition-colors text-white text-[13.5px] font-semibold rounded-xl py-3 flex items-center justify-center gap-2">
            View Full Prediction <TrendingUp size={15} />
          </Link>
        </>
      )}
    </div>
  );
}

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-[13.5px] text-ink-700">
        <Icon size={16} className="text-ink-500" /> {label}
      </span>
      <span className="text-[13.5px] font-bold text-ink-900">{value}</span>
    </div>
  );
}

function ConfidenceRing({ value }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" className="-rotate-90">
      <circle cx="11" cy="11" r={r} fill="none" stroke="#E3F3E9" strokeWidth="3" />
      <circle
        cx="11" cy="11" r={r} fill="none" stroke="#1F7A4D" strokeWidth="3"
        strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
      />
    </svg>
  );
}
