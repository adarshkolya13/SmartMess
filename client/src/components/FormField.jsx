// src/components/FormField.jsx

export function TextField({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-ink-700">{label}</span>
      <input
        {...props}
        className="mt-1.5 w-full rounded-xl border border-surface-bg bg-surface-bg focus:bg-white focus:border-brand-400 px-3.5 py-2.5 text-[14px] outline-none transition-colors"
      />
    </label>
  );
}

export function SelectField({ label, children, ...props }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-ink-700">{label}</span>
      <select
        {...props}
        className="mt-1.5 w-full rounded-xl border border-surface-bg bg-surface-bg focus:bg-white focus:border-brand-400 px-3.5 py-2.5 text-[14px] outline-none transition-colors"
      >
        {children}
      </select>
    </label>
  );
}

export function TextAreaField({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-ink-700">{label}</span>
      <textarea
        {...props}
        className="mt-1.5 w-full rounded-xl border border-surface-bg bg-surface-bg focus:bg-white focus:border-brand-400 px-3.5 py-2.5 text-[14px] outline-none transition-colors resize-none"
      />
    </label>
  );
}

export function SubmitButton({ children, submitting, ...props }) {
  return (
    <button
      {...props}
      type="submit"
      disabled={submitting || props.disabled}
      className="w-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 transition-colors text-white text-[14px] font-semibold rounded-xl py-3"
    >
      {submitting ? 'Saving…' : children}
    </button>
  );
}
