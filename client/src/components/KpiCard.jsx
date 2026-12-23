// src/components/KpiCard.jsx
import { ArrowUp, ArrowDown } from 'lucide-react';

const ICON_STYLES = {
  green: { bg: 'bg-brand-50', fg: 'text-brand-600' },
  amber: { bg: 'bg-amber-bg', fg: 'text-amber-text' },
  rose: { bg: 'bg-rose-bg', fg: 'text-rose-text' },
  violet: { bg: 'bg-[#EFEAFB]', fg: 'text-[#6C4FD1]' },
};

export default function KpiCard({
  icon: Icon,
  tone = 'green',
  label,
  value,
  unit,
  changePct,
  positiveIsGood = true,
  footnote,
}) {
  const style = ICON_STYLES[tone];
  const hasChange = changePct !== null && changePct !== undefined;
  const isIncrease = hasChange && changePct > 0;
  const isGoodChange = hasChange && (isIncrease === positiveIsGood);

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5">
      <div className="flex items-start gap-3.5">
        <span className={`grid place-items-center w-11 h-11 rounded-2xl shrink-0 ${style.bg} ${style.fg}`}>
          <Icon size={20} strokeWidth={2.1} />
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] text-ink-500">{label}</p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-[26px] font-extrabold text-ink-900 leading-none">{value}</span>
            {unit && <span className="text-[13px] text-ink-500 font-medium">{unit}</span>}
            {hasChange && (
              <span
                className={`inline-flex items-center gap-0.5 text-[12.5px] font-semibold ml-1 ${
                  isGoodChange ? 'text-brand-600' : 'text-rose-text'
                }`}
              >
                {isIncrease ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
                {Math.abs(changePct)}%
              </span>
            )}
          </div>
          {footnote && <p className="text-[12.5px] text-ink-500 mt-1 truncate">{footnote}</p>}
        </div>
      </div>
    </div>
  );
}
