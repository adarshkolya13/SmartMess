import {Link} from 'react-router-dom';
// src/components/TodaysMenu.jsx
import { useState } from 'react';
import { Scissors, Coffee, Sun, Moon } from 'lucide-react';
import { dashboardApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';
import EmptyState from './EmptyState';

const TABS = [
  { value: 'Breakfast', icon: Coffee },
  { value: 'Lunch', icon: Sun },
  { value: 'Dinner', icon: Moon },
];

const CATEGORY_DOT = {
  Grains: 'bg-amber-icon', Curry: 'bg-rose-icon', Protein: 'bg-brand-500',
  Vegetable: 'bg-brand-400', Bread: 'bg-amber-icon', Side: 'bg-ink-300',
  Dessert: 'bg-[#C97BD1]', Beverage: 'bg-[#6C9FD1]',
};

export default function TodaysMenu() {
  const [mealType, setMealType] = useState('Lunch');
  const { data, loading, error, reload } = useApi(() => dashboardApi.todaysMenu(mealType), [mealType]);

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15.5px] font-bold text-ink-900">Today's Menu</h2>
        <div className="flex bg-surface-bg rounded-lg p-0.5">
          {TABS.map(({ value, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setMealType(value)}
              className={`flex items-center gap-1.5 text-[12px] font-semibold px-2.5 py-1.5 rounded-md transition-colors ${
                mealType === value ? 'bg-white text-brand-600 shadow-sm' : 'text-ink-500'
              }`}
            >
              <Icon size={13} /> {value}
            </button>
          ))}
        </div>
      </div>

      {loading && <CardSkeleton height={260} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && data?.items?.length === 0 && (
        <EmptyState message={`No ${mealType.toLowerCase()} menu planned for today yet.`} />
      )}

      {!loading && !error && data?.items?.length > 0 && (
        <ul className="flex-1 space-y-1">
          {data.items.map((item) => (
            <li key={item.food_item_id} className="flex items-center justify-between py-2.5 border-b border-surface-bg last:border-0">
              <span className="flex items-center gap-2.5 text-[13.5px] text-ink-900 font-medium">
                <span className={`w-2 h-2 rounded-full ${CATEGORY_DOT[item.category] || 'bg-ink-300'}`} />
                {item.item_name}
              </span>
              <span className="text-[12.5px] text-ink-500 font-medium">{item.planned_portions} Portions</span>
            </li>
          ))}
        </ul>
      )}

      <Link to="/meals" className="block text-center mt-4 w-full flex items-center justify-center gap-2 text-[13px] font-semibold text-brand-600 bg-brand-50 rounded-xl py-2.5 hover:bg-brand-100 transition-colors">
        View meals <Scissors size={14} />
      </Link>
    </div>
  );
}
