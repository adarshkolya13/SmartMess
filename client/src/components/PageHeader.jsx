// src/components/PageHeader.jsx
export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-[22px] font-extrabold tracking-tight text-ink-900">{title}</h1>
        {subtitle && <p className="text-ink-500 text-[14px] mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
