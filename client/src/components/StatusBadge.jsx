// src/components/StatusBadge.jsx
const TONE = {
  neutral: 'bg-surface-bg text-ink-700',
  green: 'bg-brand-50 text-brand-600',
  amber: 'bg-amber-bg text-amber-text',
  rose: 'bg-rose-bg text-rose-text',
};

export default function StatusBadge({ children, tone = 'neutral' }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-pill text-[11.5px] font-semibold ${TONE[tone]}`}>
      {children}
    </span>
  );
}
