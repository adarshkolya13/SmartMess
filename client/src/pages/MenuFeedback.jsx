// src/pages/MenuFeedback.jsx
import { useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { mealApi, foodItemApi, feedbackApi, reportApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import MealPicker from '../components/MealPicker';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { SelectField, TextField, SubmitButton } from '../components/FormField';

export default function MenuFeedback() {
  const [meal, setMeal] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { data: mealDetail, loading, error, reload } = useApi(
    () => (meal ? mealApi.get(meal.meal_id) : Promise.resolve(null)),
    [meal?.meal_id]
  );
  const { data: foodItems } = useApi(() => foodItemApi.list(), []);
  const { data: feedback } = useApi(
    () => (meal ? feedbackApi.forMeal(meal.meal_id) : Promise.resolve([])),
    [meal?.meal_id]
  );
  const { data: popularity } = useApi(() => reportApi.mealPopularity(), []);

  const mostLiked = popularity?.[0];
  const leastLiked = popularity?.length ? popularity[popularity.length - 1] : null;

  return (
    <div>
      <PageHeader title="Menu & Feedback" subtitle="Plan what's served and see how students rated it." />

      {/* --- Menu Management --- */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[16px] font-bold text-ink-900">Menu Management</h2>
          {meal && (
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 transition-colors text-white text-[13px] font-semibold rounded-xl px-3.5 py-2"
            >
              <Plus size={15} /> Add Item to Menu
            </button>
          )}
        </div>
        <MealPicker onChange={setMeal} />

        {loading && <CardSkeleton height={200} />}
        {!loading && error && <ErrorNote message={error} onRetry={reload} />}
        {!loading && !error && (
          <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
            {mealDetail?.menu?.length ? (
              <ul className="divide-y divide-surface-bg">
                {mealDetail.menu.map((item) => (
                  <li key={item.item_name} className="flex items-center justify-between py-2.5 text-[13.5px]">
                    <span className="font-medium text-ink-900">{item.item_name}</span>
                    <span className="text-ink-500">{item.planned_portions} portions · {item.planned_quantity} kg</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState message={meal ? 'No items on this menu yet — add some above.' : 'Pick a meal above to manage its menu.'} />
            )}
          </div>
        )}
      </section>

      {/* --- Feedback analytics --- */}
      <section>
        <h2 className="text-[16px] font-bold text-ink-900 mb-3">Student Feedback</h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
          <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
            <h3 className="text-[14px] font-bold text-ink-900 mb-3">Rating by Food Item</h3>
            {popularity?.length ? (
              <ul className="space-y-2.5">
                {popularity.map((p) => (
                  <li key={p.item_name} className="flex items-center justify-between text-[13.5px]">
                    <span className="text-ink-900 font-medium">{p.item_name}</span>
                    <span className="flex items-center gap-1 text-amber-text font-semibold">
                      <Star size={13} fill="currentColor" /> {p.avg_rating} <span className="text-ink-500 font-normal">({p.num_ratings})</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState message="Not enough ratings yet to rank items." />
            )}
          </div>

          <div className="space-y-5">
            <div className="bg-brand-50 rounded-card p-5">
              <p className="text-[12.5px] text-brand-700 font-medium">Most Liked</p>
              <p className="text-[18px] font-extrabold text-ink-900 mt-1">{mostLiked ? mostLiked.item_name : '—'}</p>
              {mostLiked && <p className="text-[13px] text-ink-500 mt-0.5">{mostLiked.avg_rating} ★ average</p>}
            </div>
            <div className="bg-rose-bg rounded-card p-5">
              <p className="text-[12.5px] text-rose-text font-medium">Least Liked</p>
              <p className="text-[18px] font-extrabold text-ink-900 mt-1">{leastLiked ? leastLiked.item_name : '—'}</p>
              {leastLiked && <p className="text-[13px] text-ink-500 mt-0.5">{leastLiked.avg_rating} ★ average</p>}
            </div>
          </div>
        </div>

        <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
          <h3 className="text-[14px] font-bold text-ink-900 mb-3">Recent Comments {meal ? `— ${meal.meal_type}` : ''}</h3>
          {feedback?.length ? (
            <ul className="divide-y divide-surface-bg">
              {feedback.slice(0, 10).map((f) => (
                <li key={f.feedback_id} className="py-2.5 text-[13.5px]">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink-900">{f.student_name}{f.item_name ? ` — ${f.item_name}` : ''}</span>
                    <span className="text-amber-text">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span>
                  </div>
                  {f.comments && <p className="text-ink-500 mt-0.5">{f.comments}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message="Select a meal above to see its feedback." />
          )}
        </div>
      </section>

      {meal && (
        <AddMenuItemModal meal={meal} foodItems={foodItems} open={modalOpen} onClose={() => setModalOpen(false)} onSaved={reload} />
      )}
    </div>
  );
}

function AddMenuItemModal({ meal, foodItems, open, onClose, onSaved }) {
  const [form, setForm] = useState({ food_item_id: '', planned_quantity: '', planned_portions: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await mealApi.addMenuItem(meal.meal_id, {
        food_item_id: Number(form.food_item_id),
        planned_quantity: Number(form.planned_quantity),
        planned_portions: Number(form.planned_portions),
      });
      onSaved();
      onClose();
      setForm({ food_item_id: '', planned_quantity: '', planned_portions: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={`Add to Menu — ${meal.meal_type}`} open={open} onClose={onClose}>
      {error && <ErrorNote message={error} className="mb-4" />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <SelectField label="Food Item" required value={form.food_item_id} onChange={(e) => setForm((f) => ({ ...f, food_item_id: e.target.value }))}>
          <option value="">Select an item…</option>
          {(foodItems || []).map((f) => <option key={f.food_item_id} value={f.food_item_id}>{f.item_name}</option>)}
        </SelectField>
        <TextField label="Planned Quantity (kg)" type="number" step="0.1" min="0" required value={form.planned_quantity} onChange={(e) => setForm((f) => ({ ...f, planned_quantity: e.target.value }))} />
        <TextField label="Planned Portions" type="number" min="0" required value={form.planned_portions} onChange={(e) => setForm((f) => ({ ...f, planned_portions: e.target.value }))} />
        <SubmitButton submitting={submitting}>Add to Menu</SubmitButton>
      </form>
    </Modal>
  );
}
