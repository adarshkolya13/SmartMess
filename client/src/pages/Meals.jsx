// src/pages/Meals.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { mealApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { TextField, SelectField, SubmitButton } from '../components/FormField';

const STATUS_TONE = { Planned: 'neutral', Prepared: 'amber', Served: 'amber', Completed: 'green' };

export default function Meals() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ date: '', type: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const { data, loading, error, reload } = useApi(
    () => mealApi.list({ date: filters.date || undefined, type: filters.type || undefined }),
    [filters.date, filters.type]
  );

  return (
    <div>
      <PageHeader
        title="Meals"
        subtitle="Every meal slot, its attendance, preparation and wastage."
        action={
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 transition-colors text-white text-[13.5px] font-semibold rounded-xl px-4 py-2.5"
          >
            <Plus size={16} /> New Meal
          </button>
        }
      />

      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="date"
          value={filters.date}
          onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
          className="rounded-xl bg-white shadow-card px-3.5 py-2.5 text-[13.5px] outline-none"
        />
        <select
          value={filters.type}
          onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
          className="rounded-xl bg-white shadow-card px-3.5 py-2.5 text-[13.5px] outline-none"
        >
          <option value="">All meal types</option>
          <option value="Breakfast">Breakfast</option>
          <option value="Lunch">Lunch</option>
          <option value="Dinner">Dinner</option>
        </select>
        {(filters.date || filters.type) && (
          <button
            onClick={() => setFilters({ date: '', type: '' })}
            className="text-[13px] font-semibold text-brand-600"
          >
            Clear filters
          </button>
        )}
      </div>

      {loading && <CardSkeleton height={320} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (
        <DataTable
          emptyMessage="No meals match these filters."
          onRowClick={(row) => navigate(`/meals/${row.meal_id}`)}
          columns={[
            { key: 'meal_date', label: 'Date', render: (r) => new Date(r.meal_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
            { key: 'meal_type', label: 'Type' },
            { key: 'expected_students', label: 'Expected', align: 'right' },
            { key: 'actual_students', label: 'Actual', align: 'right' },
            { key: 'total_prepared_kg', label: 'Prepared (kg)', align: 'right', render: (r) => Number(r.total_prepared_kg).toFixed(1) },
            { key: 'total_wasted_kg', label: 'Wasted (kg)', align: 'right', render: (r) => Number(r.total_wasted_kg).toFixed(1) },
            { key: 'wastage_percentage', label: 'Wastage %', align: 'right', render: (r) => `${r.wastage_percentage}%` },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge tone={STATUS_TONE[r.status]}>{r.status}</StatusBadge> },
          ]}
          rows={(data || []).map((r) => ({ ...r, id: r.meal_id }))}
        />
      )}

      <CreateMealModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={reload} />
    </div>
  );
}

function CreateMealModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({ meal_date: '', meal_type: 'Lunch', expected_students: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await mealApi.create({
        meal_date: form.meal_date,
        meal_type: form.meal_type,
        expected_students: Number(form.expected_students) || 0,
      });
      onCreated();
      onClose();
      setForm({ meal_date: '', meal_type: 'Lunch', expected_students: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Create Meal" open={open} onClose={onClose}>
      {error && <ErrorNote message={error} className="mb-4" />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Date" type="date" required value={form.meal_date} onChange={(e) => setForm((f) => ({ ...f, meal_date: e.target.value }))} />
        <SelectField label="Meal Type" value={form.meal_type} onChange={(e) => setForm((f) => ({ ...f, meal_type: e.target.value }))}>
          <option>Breakfast</option>
          <option>Lunch</option>
          <option>Dinner</option>
        </SelectField>
        <TextField
          label="Expected Students"
          type="number"
          min="0"
          value={form.expected_students}
          onChange={(e) => setForm((f) => ({ ...f, expected_students: e.target.value }))}
        />
        <SubmitButton submitting={submitting}>Create Meal</SubmitButton>
      </form>
    </Modal>
  );
}
