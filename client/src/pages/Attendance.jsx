// src/pages/Attendance.jsx
import { useState } from 'react';
import { UserCheck } from 'lucide-react';
import { attendanceApi, studentApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import MealPicker from '../components/MealPicker';
import DataTable from '../components/DataTable';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

const STATUS_TONE = { Confirmed: 'neutral', Attended: 'green', Cancelled: 'rose', 'No-show': 'amber' };

export default function Attendance() {
  const [meal, setMeal] = useState(null);
  const [search, setSearch] = useState('');
  const { data: attendance, loading, error, reload } = useApi(
    () => (meal ? attendanceApi.forMeal(meal.meal_id) : Promise.resolve([])),
    [meal?.meal_id]
  );
  const { data: students } = useApi(() => studentApi.list({ search: search || undefined }), [search]);

  const attendedCount = (attendance || []).filter((a) => a.attendance_status === 'Attended').length;
  const rate = attendance?.length ? Math.round((attendedCount / attendance.length) * 100) : 0;
  const alreadyMarked = new Set((attendance || []).map((a) => a.student_id));

  const markStudent = async (studentId) => {
    if (!meal) return;
    try {
      await attendanceApi.mark({ student_id: studentId, meal_id: meal.meal_id, attendance_status: 'Attended' });
      reload();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Mark and review attendance for a specific meal." />
      <MealPicker onChange={setMeal} />

      {!meal ? (
        <EmptyState message="Pick a date and meal type above to manage attendance." />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-5">
            <MiniCard label="Records" value={attendance?.length ?? 0} />
            <MiniCard label="Attended" value={attendedCount} />
            <MiniCard label="Attendance Rate" value={`${rate}%`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <h2 className="text-[14px] font-bold text-ink-900 mb-3">Attendance Records</h2>
              {loading && <CardSkeleton height={280} />}
              {!loading && error && <ErrorNote message={error} onRetry={reload} />}
              {!loading && !error && (
                <DataTable
                  emptyMessage="No attendance recorded for this meal yet."
                  columns={[
                    { key: 'name', label: 'Student' },
                    { key: 'department', label: 'Department' },
                    { key: 'attendance_status', label: 'Status', render: (r) => <StatusBadge tone={STATUS_TONE[r.attendance_status]}>{r.attendance_status}</StatusBadge> },
                  ]}
                  rows={(attendance || []).map((r) => ({ ...r, id: r.attendance_id }))}
                />
              )}
            </div>

            <div>
              <h2 className="text-[14px] font-bold text-ink-900 mb-3">Mark Attendance</h2>
              <input
                type="text"
                placeholder="Search students by name or email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl bg-white shadow-card px-3.5 py-2.5 text-[13.5px] outline-none mb-3"
              />
              <div className="bg-surface-card rounded-card shadow-card max-h-[360px] overflow-y-auto divide-y divide-surface-bg">
                {(students || []).map((s) => (
                  <div key={s.student_id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-[13.5px] font-medium text-ink-900">{s.name}</p>
                      <p className="text-[12px] text-ink-500">{s.department}</p>
                    </div>
                    <button
                      disabled={alreadyMarked.has(s.student_id)}
                      onClick={() => markStudent(s.student_id)}
                      className="flex items-center gap-1.5 text-[12.5px] font-semibold text-brand-600 disabled:text-ink-300 disabled:cursor-not-allowed"
                    >
                      <UserCheck size={14} /> {alreadyMarked.has(s.student_id) ? 'Marked' : 'Mark'}
                    </button>
                  </div>
                ))}
                {students?.length === 0 && <p className="text-[13px] text-ink-500 px-4 py-6 text-center">No students found.</p>}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MiniCard({ label, value }) {
  return (
    <div className="bg-surface-card rounded-card shadow-card p-4">
      <p className="text-[12px] text-ink-500">{label}</p>
      <p className="text-[20px] font-extrabold text-ink-900 mt-1">{value}</p>
    </div>
  );
}
