// src/pages/Preparation.jsx
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { preparationApi, wasteApi, foodItemApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import MealPicker from '../components/MealPicker';
import DataTable from '../components/DataTable';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import Modal from '../components/Modal';
import { SelectField, TextField, SubmitButton } from '../components/FormField';

export default function Preparation() {
  const [meal, setMeal] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { data: prep, loading, error, reload } = useApi(
    () => (meal ? preparationApi.forMeal(meal.meal_id) : Promise.resolve([])),
    [meal?.meal_id]
  );
  const { data: waste } = useApi(
    () => (meal ? wasteApi.forMeal(meal.meal_id) : Promise.resolve([])),
    [meal?.meal_id]
  );
  const { data: foodItems } = useApi(() => foodItemApi.list(), []);

  const wasteByItem = {};
  (waste || []).forEach((w) => { wasteByItem[w.item_name] = (wasteByItem[w.item_name] || 0) + Number(w.quantity_wasted); });

  const rows = (prep || []).map((p) => {
    const wasted = wasteByItem[p.item_name] || 0;
    return {
      id: p.preparation_id,
      item_name: p.item_name,
      quantity_prepared: p.quantity_prepared,
      wasted,
      remaining: Math.max(0, Number(p.quantity_prepared) - wasted),
    };
  });

  return (
    <div>
      <PageHeader
        title="Food Preparation"
        subtitle="Record what was prepared for a meal and compare it against waste."
        action={
          meal && (
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 transition-colors text-white text-[13.5px] font-semibold rounded-xl px-4 py-2.5"
            >
              <Plus size={16} /> Record Preparation
            </button>
          )
        }
      />
      <MealPicker onChange={setMeal} />

      {loading && <CardSkeleton height={280} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (
        <DataTable
          emptyMessage={meal ? 'No preparation recorded for this meal yet.' : 'Pick a meal above to see preparation records.'}
          columns={[
            { key: 'item_name', label: 'Food Item' },
            { key: 'quantity_prepared', label: 'Prepared (kg)', align: 'right', render: (r) => Number(r.quantity_prepared).toFixed(1) },
            { key: 'wasted', label: 'Waste (kg)', align: 'right', render: (r) => r.wasted.toFixed(1) },
            { key: 'remaining', label: 'Remaining (kg)', align: 'right', render: (r) => r.remaining.toFixed(1) },
          ]}
          rows={rows}
        />
      )}

      {meal && (
        <RecordModal
          meal={meal}
          foodItems={foodItems}
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSaved={reload}
        />
      )}
    </div>
  );
}

function RecordModal({ meal, foodItems, open, onClose, onSaved }) {
  const [form, setForm] = useState({ food_item_id: '', quantity_prepared: '', portions_prepared: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await preparationApi.record({
        meal_id: meal.meal_id,
        food_item_id: Number(form.food_item_id),
        quantity_prepared: Number(form.quantity_prepared),
        portions_prepared: Number(form.portions_prepared),
      });
      onSaved();
      onClose();
      setForm({ food_item_id: '', quantity_prepared: '', portions_prepared: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={`Record Preparation — ${meal.meal_type}`} open={open} onClose={onClose}>
      {error && <ErrorNote message={error} className="mb-4" />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <SelectField label="Food Item" required value={form.food_item_id} onChange={(e) => setForm((f) => ({ ...f, food_item_id: e.target.value }))}>
          <option value="">Select an item…</option>
          {(foodItems || []).map((f) => <option key={f.food_item_id} value={f.food_item_id}>{f.item_name}</option>)}
        </SelectField>
        <TextField label="Quantity Prepared (kg)" type="number" step="0.1" min="0" required value={form.quantity_prepared} onChange={(e) => setForm((f) => ({ ...f, quantity_prepared: e.target.value }))} />
        <TextField label="Portions Prepared" type="number" min="0" required value={form.portions_prepared} onChange={(e) => setForm((f) => ({ ...f, portions_prepared: e.target.value }))} />
        <SubmitButton submitting={submitting}>Save</SubmitButton>
      </form>
    </Modal>
  );
}
