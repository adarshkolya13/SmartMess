// src/pages/Reports.jsx
import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { reportApi, predictionApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import EmptyState from '../components/EmptyState';
import DataTable from '../components/DataTable';

export default function Reports() {
  const [range, setRange] = useState(() => ({
    start: new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10),
    end: new Date().toISOString().slice(0, 10),
  }));

  const { data: weekly, loading, error, reload } = useApi(() => reportApi.weeklyWaste(range.start, range.end), [range.start, range.end]);
  const { data: mostWasted } = useApi(() => reportApi.mostWasted(10), []);
  const { data: leastWasted } = useApi(() => reportApi.leastWasted(10), []);
  const { data: efficiency } = useApi(() => reportApi.preparationEfficiency(30), []);
  const { data: supplierSpend } = useApi(() => reportApi.supplierExpenditure(), []);
  const { data: accuracy } = useApi(() => predictionApi.accuracy(30), []);

  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle="Everything the mess needs to review performance over time." />

      <div className="flex flex-wrap items-end gap-3 mb-6">
        <DateField label="From" value={range.start} onChange={(v) => setRange((r) => ({ ...r, start: v }))} />
        <DateField label="To" value={range.end} onChange={(v) => setRange((r) => ({ ...r, end: v }))} />
      </div>

      <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6 mb-6">
        <h2 className="text-[15.5px] font-bold text-ink-900 mb-4">Waste Over Selected Range</h2>
        {loading && <CardSkeleton height={240} />}
        {!loading && error && <ErrorNote message={error} onRetry={reload} />}
        {!loading && !error && (
          weekly?.days?.length ? (
            <>
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weekly.days} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#E7EDE9" />
                    <XAxis dataKey="meal_date" tickFormatter={(d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} tick={{ fontSize: 11, fill: '#6B7C73' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6B7C73' }} axisLine={false} tickLine={false} width={30} />
                    <Tooltip formatter={(v) => [`${v} kg`, 'Wasted']} labelFormatter={(d) => new Date(d).toLocaleDateString('en-IN')} />
                    <Line type="monotone" dataKey="total_wasted_kg" stroke="#1F7A4D" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[12.5px] text-ink-500 mt-3">
                Total wasted in range: <strong className="text-ink-900">{weekly.grand_total_wasted_kg} kg</strong>
              </p>
            </>
          ) : (
            <EmptyState message="No wastage data available for this range." />
          )
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <RankedList title="Most Wasted Foods" data={mostWasted} empty="No wastage recorded yet." />
        <RankedList title="Least Wasted Foods" data={leastWasted} empty="No wastage recorded yet." />
      </div>

      <div className="mb-6">
        <h2 className="text-[15px] font-bold text-ink-900 mb-3">Preparation Efficiency (30 days)</h2>
        <DataTable
          emptyMessage="No completed meals with recorded attendance yet."
          columns={[
            { key: 'meal_date', label: 'Date', render: (r) => new Date(r.meal_date).toLocaleDateString('en-IN') },
            { key: 'meal_type', label: 'Meal' },
            { key: 'total_prepared_portions', label: 'Prepared', align: 'right' },
            { key: 'actual_students', label: 'Attended', align: 'right' },
            { key: 'efficiency_pct', label: 'Efficiency', align: 'right', render: (r) => `${r.efficiency_pct}%` },
          ]}
          rows={(efficiency || []).slice(0, 12).map((r, i) => ({ ...r, id: i }))}
        />
      </div>

      <div className="mb-6">
        <h2 className="text-[15px] font-bold text-ink-900 mb-3">Prediction Accuracy (30 days)</h2>
        {accuracy && (
          <p className="text-[13.5px] text-ink-500 mb-3">
            Average accuracy: <strong className="text-ink-900">{accuracy.average_accuracy_pct ?? '—'}%</strong> across {accuracy.meals?.length ?? 0} meals with recorded attendance.
          </p>
        )}
        <DataTable
          emptyMessage="No predictions with completed attendance yet."
          columns={[
            { key: 'meal_date', label: 'Date', render: (r) => new Date(r.meal_date).toLocaleDateString('en-IN') },
            { key: 'meal_type', label: 'Meal' },
            { key: 'predicted_students', label: 'Predicted', align: 'right' },
            { key: 'actual_students', label: 'Actual', align: 'right' },
            { key: 'accuracy_pct', label: 'Accuracy', align: 'right', render: (r) => `${r.accuracy_pct}%` },
          ]}
          rows={(accuracy?.meals || []).slice(0, 12).map((r) => ({ ...r, id: r.meal_id }))}
        />
      </div>

      <div>
        <h2 className="text-[15px] font-bold text-ink-900 mb-3">Supplier Expenditure</h2>
        <DataTable
          emptyMessage="No purchases recorded yet."
          columns={[
            { key: 'supplier_name', label: 'Supplier' },
            { key: 'total_purchases', label: 'Purchases', align: 'right' },
            { key: 'total_expenditure', label: 'Total Spend', align: 'right', render: (r) => `₹${Number(r.total_expenditure).toLocaleString('en-IN')}` },
          ]}
          rows={(supplierSpend || []).map((r) => ({ ...r, id: r.supplier_name }))}
        />
      </div>
    </div>
  );
}

function RankedList({ title, data, empty }) {
  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
      <h3 className="text-[14.5px] font-bold text-ink-900 mb-3">{title}</h3>
      {data?.length ? (
        <ul className="space-y-2.5">
          {data.map((item) => (
            <li key={item.item_name} className="flex items-center justify-between text-[13.5px]">
              <span className="text-ink-900 font-medium">{item.item_name}</span>
              <span className="text-ink-500">{Number(item.total_wasted_kg).toFixed(1)} kg</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState message={empty} />
      )}
    </div>
  );
}

function DateField({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="text-[12.5px] text-ink-500">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 block rounded-xl bg-white shadow-card px-3.5 py-2.5 text-[13.5px] outline-none"
      />
    </label>
  );
}
