// src/components/KpiRow.jsx
import { Users, UtensilsCrossed, Trash2, Leaf } from 'lucide-react';
import { dashboardApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import KpiCard from './KpiCard';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';

export default function KpiRow() {
  const { data, loading, error, reload } = useApi(() => dashboardApi.kpis(), []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} height={92} />)}
      </div>
    );
  }

  if (error) {
    return <ErrorNote className="mb-6" message={error} onRetry={reload} />;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
      <KpiCard
        icon={Users}
        tone="green"
        label="Expected visits"
        value={data.students_expected.value}
        changePct={data.students_expected.change_pct}
        footnote={`vs yesterday (${data.students_expected.vs_yesterday})`}
      />
      <KpiCard
        icon={UtensilsCrossed}
        tone="amber"
        label="Dish portions"
        value={data.food_prepared.value}
        unit="Portions"
        footnote="Today"
      />
      <KpiCard
        icon={Trash2}
        tone="rose"
        label="Food Wasted"
        value={data.food_wasted.value}
        unit="kg"
        changePct={data.food_wasted.change_pct}
        positiveIsGood={false}
        footnote={`vs yesterday (${data.food_wasted.vs_yesterday} kg)`}
      />
      <KpiCard
        icon={Leaf}
        tone="violet"
        label="Wastage %"
        value={data.wastage_percentage.value}
        unit="%"
        changePct={data.wastage_percentage.change_pct}
        positiveIsGood={false}
        footnote={`vs yesterday (${data.wastage_percentage.vs_yesterday}%)`}
      />
    </div>
  );
}
