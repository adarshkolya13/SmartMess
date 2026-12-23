// src/components/ErrorNote.jsx
import { AlertTriangle, RotateCw } from 'lucide-react';

export default function ErrorNote({ message, onRetry, className = '' }) {
  return (
    <div className={`bg-rose-bg text-rose-text rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 text-[13.5px] ${className}`}>
      <span className="flex items-center gap-2">
        <AlertTriangle size={16} />
        {message || "Couldn't load this data."}
      </span>
      {onRetry && (
        <button
          onClick={onRetry}
          className="flex items-center gap-1.5 font-semibold hover:underline shrink-0"
        >
          <RotateCw size={14} /> Retry
        </button>
      )}
    </div>
  );
}
