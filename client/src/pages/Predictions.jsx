// src/pages/Predictions.jsx
import { useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { predictionApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import MealPicker from '../components/MealPicker';
import EmptyState from '../components/EmptyState';
import DataTable from '../components/DataTable';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';

export default function Predictions() {
  const [meal, setMeal] = useState(null);
  const [generating, setGenerating] = useState(false);
  const { data: history, loading, error, reload } = useApi(
    () => (meal ? predictionApi.history(meal.meal_id) : Promise.resolve([])),
    [meal?.meal_id]
  );
  const { data: accuracy } = useApi(() => predictionApi.accuracy(30), []);

  const latest = history?.[0];

  const generate = async () => {
    if (!meal) return;
    setGenerating(true);
    try {
      await predictionApi.generate(meal.meal_id);
      reload();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <PageHeader title="Predictions" subtitle="Explainable meal-demand forecasting, powered by GenerateMealRecommendation()." />
      <MealPicker onChange={setMeal} />

      {!meal ? (
        <EmptyState message="Pick a date and meal type above to generate or review a prediction." />
      ) : (
        <>
          {loading && <CardSkeleton height={220} />}
          {!loading && error && <ErrorNote message={error} onRetry={reload} />}

          {!loading && !error && (
            <div className="bg-surface-card rounded-card shadow-card p-6 mb-6">
              {latest ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
                    <Stat label="Predicted Students" value={latest.predicted_students} />
                    <Stat label="Recommended Portions" value={latest.recommended_portions} />
                    <Stat label="Expected Waste" value={`${latest.expected_waste} portions`} />
                    <Stat label="Confidence" value={`${latest.confidence_score}%`} />
                  </div>
                  <div className="bg-brand-50 rounded-2xl p-4 text-[13.5px] text-ink-700 leading-relaxed">
                    Based on same-weekday historical attendance, recent {meal.meal_type.toLowerCase()} attendance trends,
                    and any attendance already confirmed for this meal, SmartMess recommends preparing{' '}
                    <strong>{latest.recommended_portions} portions</strong> — a safety buffer on top of{' '}
                    <strong>{latest.predicted_students}</strong> expected students, adjusted for this meal type's typical wastage rate.
                    {meal.actual_students > 0 && (
                      <> Actual attendance turned out to be <strong>{meal.actual_students}</strong>, {Math.abs(latest.predicted_students - meal.actual_students)} off the prediction.</>
                    )}
                  </div>
                </>
              ) : (
                <EmptyState message="No prediction generated yet for this meal." />
              )}
              <button
                onClick={generate}
                disabled={generating}
                className="mt-5 w-full sm:w-auto flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 transition-colors text-white text-[13.5px] font-semibold rounded-xl px-5 py-3"
              >
                {generating ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                {latest ? 'Regenerate Prediction' : 'Generate Prediction'}
              </button>
            </div>
          )}

          {history?.length > 1 && (
            <div className="mb-6">
              <h2 className="text-[14.5px] font-bold text-ink-900 mb-3">Prediction History for This Meal</h2>
              <DataTable
                columns={[
                  { key: 'generated_at', label: 'Generated', render: (r) => new Date(r.generated_at).toLocaleString('en-IN') },
                  { key: 'predicted_students', label: 'Predicted', align: 'right' },
                  { key: 'recommended_portions', label: 'Recommended', align: 'right' },
                  { key: 'confidence_score', label: 'Confidence', align: 'right', render: (r) => `${r.confidence_score}%` },
                ]}
                rows={history.map((r) => ({ ...r, id: r.prediction_id }))}
              />
            </div>
          )}
        </>
      )}

      <div>
        <h2 className="text-[15px] font-bold text-ink-900 mb-3">Accuracy Across All Meals (30 days)</h2>
        {accuracy && (
          <p className="text-[13.5px] text-ink-500 mb-3">
            Average accuracy: <strong className="text-ink-900">{accuracy.average_accuracy_pct ?? '—'}%</strong>
          </p>
        )}
        <DataTable
          emptyMessage="No completed meals with predictions yet."
          columns={[
            { key: 'meal_date', label: 'Date', render: (r) => new Date(r.meal_date).toLocaleDateString('en-IN') },
            { key: 'meal_type', label: 'Meal' },
            { key: 'predicted_students', label: 'Predicted', align: 'right' },
            { key: 'actual_students', label: 'Actual', align: 'right' },
            { key: 'accuracy_pct', label: 'Accuracy', align: 'right', render: (r) => `${r.accuracy_pct}%` },
          ]}
          rows={(accuracy?.meals || []).map((r) => ({ ...r, id: r.meal_id }))}
        />
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-surface-bg rounded-xl px-3.5 py-3">
      <p className="text-[11.5px] text-ink-500">{label}</p>
      <p className="text-[17px] font-extrabold text-ink-900 mt-0.5">{value}</p>
    </div>
  );
}
