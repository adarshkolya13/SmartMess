// src/pages/Notifications.jsx
import { useState } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Check, CheckCheck } from 'lucide-react';
import { alertApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import CardSkeleton from '../components/CardSkeleton';
import ErrorNote from '../components/ErrorNote';
import EmptyState from '../components/EmptyState';

const SEVERITY = {
  critical: { icon: AlertOctagon, bg: 'bg-rose-bg', fg: 'text-rose-text', label: 'High' },
  warning: { icon: AlertTriangle, bg: 'bg-amber-bg', fg: 'text-amber-text', label: 'Medium' },
  success: { icon: CheckCircle2, bg: 'bg-brand-50', fg: 'text-brand-600', label: 'Success' },
  info: { icon: Info, bg: 'bg-[#EAF1FB]', fg: 'text-[#3E6FBF]', label: 'Low' },
};

export default function Notifications() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { data, loading, error, reload } = useApi(() => alertApi.list({ unreadOnly, limit: 50 }), [unreadOnly]);

  const markRead = async (id) => {
    await alertApi.markRead(id);
    reload();
  };

  const markAllRead = async () => {
    await alertApi.markAllRead();
    reload();
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Every alert SmartMess has raised, newest first."
        action={
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-[13px] text-ink-700">
              <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
              Unread only
            </label>
            <button
              onClick={markAllRead}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-brand-600 bg-brand-50 rounded-xl px-3.5 py-2 hover:bg-brand-100 transition-colors"
            >
              <CheckCheck size={15} /> Mark all read
            </button>
          </div>
        }
      />

      {loading && <CardSkeleton height={400} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (!data || data.length === 0) && (
        <div className="bg-surface-card rounded-card shadow-card">
          <EmptyState message="No notifications yet." />
        </div>
      )}

      {!loading && !error && data?.length > 0 && (
        <ul className="space-y-2.5">
          {data.map((alert) => {
            const cfg = SEVERITY[alert.severity] || SEVERITY.info;
            const Icon = cfg.icon;
            return (
              <li key={alert.alert_id} className={`bg-surface-card rounded-card shadow-card p-4 flex items-start gap-3.5 ${alert.is_read ? 'opacity-60' : ''}`}>
                <span className={`grid place-items-center w-10 h-10 rounded-2xl shrink-0 ${cfg.bg} ${cfg.fg}`}>
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13.5px] font-semibold text-ink-900">{alert.message}</p>
                    <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-pill ${cfg.bg} ${cfg.fg}`}>{cfg.label}</span>
                  </div>
                  <p className="text-[12px] text-ink-500 mt-1">
                    {alert.meal_type ? `${alert.meal_type} · ` : ''}
                    {new Date(alert.created_at).toLocaleString('en-IN')}
                  </p>
                </div>
                {!alert.is_read && (
                  <button
                    onClick={() => markRead(alert.alert_id)}
                    className="shrink-0 flex items-center gap-1.5 text-[12px] font-semibold text-ink-500 hover:text-brand-600"
                  >
                    <Check size={14} /> Mark read
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
