// src/components/EmptyState.jsx
import { Inbox } from 'lucide-react';

export default function EmptyState({ message, action, className = '' }) {
  return (
    <div className={`flex-1 flex flex-col items-center justify-center text-center py-8 px-4 ${className}`}>
      <span className="grid place-items-center w-11 h-11 rounded-2xl bg-surface-bg text-ink-300 mb-3">
        <Inbox size={20} />
      </span>
      <p className="text-[13.5px] text-ink-500 max-w-[220px]">{message}</p>
      {action}
    </div>
  );
}
