// src/pages/Settings.jsx
import { LogOut, Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';

export default function Settings() {
  const { admin, logout } = useAuth();

  return (
    <div>
      <PageHeader title="Settings" subtitle="Your account and this SmartMess installation." />

      <div className="bg-surface-card rounded-card shadow-card p-6 mb-5 max-w-lg">
        <h2 className="text-[14.5px] font-bold text-ink-900 mb-4">Admin Profile</h2>
        <div className="flex items-center gap-4">
          <span className="grid place-items-center w-14 h-14 rounded-full bg-brand-50 text-brand-600 text-[18px] font-bold">
            {(admin?.name || 'A').slice(0, 1)}
          </span>
          <div>
            <p className="text-[15px] font-bold text-ink-900">{admin?.name}</p>
            <p className="text-[13px] text-ink-500">{admin?.email}</p>
            <p className="text-[12px] text-ink-300 mt-0.5 capitalize">{admin?.role}</p>
          </div>
        </div>

        <button
          onClick={logout}
          className="mt-6 flex items-center gap-2 text-[13.5px] font-semibold text-rose-text bg-rose-bg rounded-xl px-4 py-2.5 hover:opacity-90 transition-opacity"
        >
          <LogOut size={15} /> Log Out
        </button>
      </div>

      <div className="bg-surface-card rounded-card shadow-card p-6 max-w-lg">
        <h2 className="text-[14.5px] font-bold text-ink-900 mb-3 flex items-center gap-2">
          <Leaf size={16} className="text-brand-500" /> About SmartMess
        </h2>
        <p className="text-[13.5px] text-ink-500 leading-relaxed">
          SmartMess reduces food wastage by turning historical mess data — attendance, preparation and waste — into
          preparation recommendations. Alert thresholds (e.g. the wastage % that triggers a high-wastage alert) are
          configured in the database's <code className="text-ink-700">alert_config</code> table and can be adjusted
          directly there or exposed through a future settings endpoint.
        </p>
      </div>
    </div>
  );
}
