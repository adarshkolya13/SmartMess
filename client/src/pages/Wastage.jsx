// src/pages/Wastage.jsx
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { wasteApi, foodItemApi, reportApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import MealPicker from '../components/MealPicker';
import DataTable from '../components/DataTable';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { SelectField, TextField, SubmitButton } from '../components/FormField';

const REASONS = ['Overproduction', 'Low attendance', 'Poor preference', 'Serving waste', 'Quality issue', 'Other'];

export default function Wastage() {
  const [meal, setMeal] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { data: waste, loading, error, reload } = useApi(
    () => (meal ? wasteApi.forMeal(meal.meal_id) : Promise.resolve([])),
    [meal?.meal_id]
  );
  const { data: foodItems } = useApi(() => foodItemApi.list(), []);
  const { data: mostWasted } = useApi(() => reportApi.mostWasted(8), []);

  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const { data: weekly } = useApi(() => reportApi.weeklyWaste(monthAgo, today), []);

  return (
    <div>
      <PageHeader
        title="Wastage Tracker"
        subtitle="Record waste per meal and spot the trends behind it."
        action={
          meal && (
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 transition-colors text-white text-[13.5px] font-semibold rounded-xl px-4 py-2.5"
            >
              <Plus size={16} /> Record Waste
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
          <h2 className="text-[15.5px] font-bold text-ink-900 mb-4">30-Day Waste Trend</h2>
          {weekly?.days?.length ? (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weekly.days} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#E7EDE9" />
                  <XAxis dataKey="meal_date" tickFormatter={(d) => new Date(d).getDate()} tick={{ fontSize: 11, fill: '#6B7C73' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6B7C73' }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip formatter={(v) => [`${v} kg`, 'Wasted']} labelFormatter={(d) => new Date(d).toLocaleDateString('en-IN')} />
                  <Line type="monotone" dataKey="total_wasted_kg" stroke="#1F7A4D" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState message="No wastage data available for this period." />
          )}
          {weekly && <p className="text-[12.5px] text-ink-500 mt-3">Total over 30 days: <strong className="text-ink-900">{weekly.grand_total_wasted_kg} kg</strong></p>}
        </div>

        <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
          <h2 className="text-[15.5px] font-bold text-ink-900 mb-4">Most Wasted Items (All-Time)</h2>
          {mostWasted?.length ? (
            <ul className="space-y-3">
              {mostWasted.map((item) => (
                <li key={item.item_name} className="flex items-center justify-between text-[13.5px]">
                  <span className="font-medium text-ink-900">{item.item_name}</span>
                  <span className="text-ink-500">{Number(item.total_wasted_kg).toFixed(1)} kg · {item.waste_events} events</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No wastage recorded yet." />
          )}
        </div>
      </div>

      <h2 className="text-[16px] font-bold text-ink-900 mb-3">Record Waste For a Meal</h2>
      <MealPicker onChange={setMeal} />

      {loading && <CardSkeleton height={240} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (
        <DataTable
          emptyMessage={meal ? 'No waste recorded for this meal yet.' : 'Pick a meal above to see its waste records.'}
          columns={[
            { key: 'item_name', label: 'Food Item' },
            { key: 'quantity_wasted', label: 'Wasted (kg)', align: 'right', render: (r) => Number(r.quantity_wasted).toFixed(2) },
            { key: 'reason', label: 'Reason' },
            { key: 'recorded_at', label: 'Recorded At', render: (r) => new Date(r.recorded_at).toLocaleString('en-IN') },
          ]}
          rows={(waste || []).map((r) => ({ ...r, id: r.waste_id }))}
        />
      )}

      {meal && (
        <RecordWasteModal meal={meal} foodItems={foodItems} open={modalOpen} onClose={() => setModalOpen(false)} onSaved={reload} />
      )}
    </div>
  );
}

function RecordWasteModal({ meal, foodItems, open, onClose, onSaved }) {
  const [form, setForm] = useState({ food_item_id: '', quantity_wasted: '', reason: REASONS[0] });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await wasteApi.record({
        meal_id: meal.meal_id,
        food_item_id: Number(form.food_item_id),
        quantity_wasted: Number(form.quantity_wasted),
        reason: form.reason,
      });
      onSaved();
      onClose();
      setForm({ food_item_id: '', quantity_wasted: '', reason: REASONS[0] });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={`Record Waste — ${meal.meal_type}`} open={open} onClose={onClose}>
      {error && <ErrorNote message={error} className="mb-4" />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <SelectField label="Food Item" required value={form.food_item_id} onChange={(e) => setForm((f) => ({ ...f, food_item_id: e.target.value }))}>
          <option value="">Select an item…</option>
          {(foodItems || []).map((f) => <option key={f.food_item_id} value={f.food_item_id}>{f.item_name}</option>)}
        </SelectField>
        <TextField label="Quantity Wasted (kg)" type="number" step="0.1" min="0" required value={form.quantity_wasted} onChange={(e) => setForm((f) => ({ ...f, quantity_wasted: e.target.value }))} />
        <SelectField label="Reason" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}>
          {REASONS.map((r) => <option key={r}>{r}</option>)}
        </SelectField>
        <p className="text-[12px] text-ink-500 -mt-2">
          If this pushes the meal's wastage above threshold, SmartMess will raise an alert automatically.
        </p>
        <SubmitButton submitting={submitting}>Save</SubmitButton>
      </form>
    </Modal>
  );
}
