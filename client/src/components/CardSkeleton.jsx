// src/components/CardSkeleton.jsx
export default function CardSkeleton({ height = 200, className = '' }) {
  return (
    <div
      className={`bg-surface-card rounded-card shadow-card animate-pulse ${className}`}
      style={{ height }}
    >
      <div className="p-5 h-full flex flex-col gap-3">
        <div className="h-3 w-1/2 bg-ink-300/25 rounded" />
        <div className="h-6 w-1/3 bg-ink-300/25 rounded" />
        <div className="flex-1 bg-ink-300/10 rounded-xl" />
      </div>
    </div>
  );
}
