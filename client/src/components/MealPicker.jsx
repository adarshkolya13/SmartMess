// src/components/MealPicker.jsx
import { useEffect, useState } from 'react';
import { mealApi } from '../api/client';

// Lets the admin pick a date + meal type, resolves it to a real meal_id.
// Calls onChange(meal | null) whenever the resolved meal changes.
export default function MealPicker({ onChange }) {
  const [date, setDate] = useState(new Date().toLocaleDateString('sv-SE'));
  const [mealType, setMealType] = useState('Lunch');
  const [meal, setMeal] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    mealApi.list({ date, type: mealType }).then((rows) => {
      if (cancelled) return;
      const found = rows?.[0] || null;
      setMeal(found);
      setNotFound(!found);
      onChange(found);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, mealType]);

  return (
    <div className="flex flex-wrap items-center gap-3 mb-5">
      <input
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        className="rounded-xl bg-white shadow-card px-3.5 py-2.5 text-[13.5px] outline-none"
      />
      <select
        value={mealType}
        onChange={(e) => setMealType(e.target.value)}
        className="rounded-xl bg-white shadow-card px-3.5 py-2.5 text-[13.5px] outline-none"
      >
        <option>Breakfast</option>
        <option>Lunch</option>
        <option>Dinner</option>
      </select>
      {meal && (
        <span className="text-[13px] text-ink-500">
          {meal.expected_students} expected · {meal.status}
        </span>
      )}
      {notFound && (
        <span className="text-[13px] text-amber-text font-medium">No meal exists for this date/type yet.</span>
      )}
    </div>
  );
}
