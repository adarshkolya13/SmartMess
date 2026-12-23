// src/pages/MealDetail.jsx
import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Loader2 } from 'lucide-react';
import { mealApi, predictionApi, feedbackApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const STATUS_TONE = { Planned: 'neutral', Prepared: 'amber', Served: 'amber', Completed: 'green' };
const STATUSES = ['Planned', 'Prepared', 'Served', 'Completed'];

export default function MealDetail() {
  const { id } = useParams();
  const { data: meal, loading, error, reload } = useApi(() => mealApi.get(id), [id]);
  const { data: predictions, reload: reloadPredictions } = useApi(() => predictionApi.history(id), [id]);
  const { data: feedback } = useApi(() => feedbackApi.forMeal(id), [id]);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [generating, setGenerating] = useState(false);

  if (loading) return <CardSkeleton height={400} />;
  if (error) return <ErrorNote message={error} onRetry={reload} />;
  if (!meal) return null;

  const changeStatus = async (status) => {
    setUpdatingStatus(true);
    try {
      await mealApi.updateStatus(id, status);
      reload();
    } finally {
      setUpdatingStatus(false);
    }
  };

  const generatePrediction = async () => {
    setGenerating(true);
    try {
      await predictionApi.generate(id);
      reloadPredictions();
    } finally {
      setGenerating(false);
    }
  };

  const latestPrediction = predictions?.[0];

  return (
    <div>
      <Link to="/meals" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-ink-900 mb-4">
        <ArrowLeft size={15} /> Back to Meals
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[22px] font-extrabold text-ink-900">
            {meal.meal_type} — {new Date(meal.meal_date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <StatusBadge tone={STATUS_TONE[meal.status]}>{meal.status}</StatusBadge>
          </div>
        </div>
        <select
          value={meal.status}
          disabled={updatingStatus}
          onChange={(e) => changeStatus(e.target.value)}
          className="rounded-xl bg-white shadow-card px-3.5 py-2.5 text-[13.5px] outline-none disabled:opacity-60"
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label="Expected Students" value={meal.expected_students} />
        <Stat label="Actual Students" value={meal.actual_students} />
        <Stat label="Prepared" value={`${Number(meal.total_prepared_kg).toFixed(1)} kg`} />
        <Stat label="Wasted" value={`${Number(meal.total_wasted_kg).toFixed(1)} kg`} highlight={meal.wastage_percentage > 15} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <Panel title="Planned Menu">
          {meal.menu?.length ? (
            <ul className="divide-y divide-surface-bg">
              {meal.menu.map((item) => (
                <li key={item.item_name} className="flex items-center justify-between py-2.5 text-[13.5px]">
                  <span className="font-medium text-ink-900">{item.item_name}</span>
                  <span className="text-ink-500">{item.planned_portions} portions · {item.planned_quantity} kg</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No menu items planned yet — add some from the Menu & Feedback page." />
          )}
        </Panel>

        <Panel title="Prediction">
          {latestPrediction ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <MiniStat label="Predicted Students" value={latestPrediction.predicted_students} />
                <MiniStat label="Recommended Portions" value={latestPrediction.recommended_portions} />
                <MiniStat label="Expected Waste" value={`${latestPrediction.expected_waste} portions`} />
                <MiniStat label="Confidence" value={`${latestPrediction.confidence_score}%`} />
              </div>
              <p className="text-[12px] text-ink-500 pt-1">
                Generated {new Date(latestPrediction.generated_at).toLocaleString('en-IN')}
                {meal.actual_students > 0 && (
                  <> · Actual attendance was {meal.actual_students} students
                    ({Math.abs(latestPrediction.predicted_students - meal.actual_students)} off).</>
                )}
              </p>
            </div>
          ) : (
            <EmptyState message="No prediction generated yet for this meal." />
          )}
          <button
            onClick={generatePrediction}
            disabled={generating}
            className="mt-4 w-full flex items-center justify-center gap-2 bg-brand-50 hover:bg-brand-100 text-brand-600 text-[13px] font-semibold rounded-xl py-2.5 transition-colors disabled:opacity-60"
          >
            {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {latestPrediction ? 'Regenerate Prediction' : 'Generate Prediction'}
          </button>
        </Panel>
      </div>

      <Panel title="Student Feedback">
        {feedback?.length ? (
          <ul className="divide-y divide-surface-bg">
            {feedback.slice(0, 8).map((f) => (
              <li key={f.feedback_id} className="py-2.5 text-[13.5px]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-ink-900">{f.student_name}{f.item_name ? ` — ${f.item_name}` : ''}</span>
                  <span className="text-amber-text font-semibold">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span>
                </div>
                {f.comments && <p className="text-ink-500 mt-0.5">{f.comments}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState message="No feedback submitted for this meal yet." />
        )}
      </Panel>
    </div>
  );
}

function Stat({ label, value, highlight }) {
  return (
    <div className="bg-surface-card rounded-card shadow-card p-4">
      <p className="text-[12px] text-ink-500">{label}</p>
      <p className={`text-[20px] font-extrabold mt-1 ${highlight ? 'text-rose-text' : 'text-ink-900'}`}>{value}</p>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="bg-surface-bg rounded-xl px-3 py-2.5">
      <p className="text-[11px] text-ink-500">{label}</p>
      <p className="text-[15px] font-bold text-ink-900 mt-0.5">{value}</p>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
      <h2 className="text-[15.5px] font-bold text-ink-900 mb-4">{title}</h2>
      {children}
    </div>
  );
}
