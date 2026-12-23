// src/components/RecentAlerts.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Check } from 'lucide-react';
import { dashboardApi, alertApi } from '../api/client';
import { useApi } from '../hooks/useApi';
import CardSkeleton from './CardSkeleton';
import ErrorNote from './ErrorNote';
import EmptyState from './EmptyState';

const SEVERITY = {
  critical: { icon: AlertOctagon, bg: 'bg-rose-bg', fg: 'text-rose-text' },
  warning: { icon: AlertTriangle, bg: 'bg-amber-bg', fg: 'text-amber-text' },
  success: { icon: CheckCircle2, bg: 'bg-brand-50', fg: 'text-brand-600' },
  info: { icon: Info, bg: 'bg-[#EAF1FB]', fg: 'text-[#3E6FBF]' },
};

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function RecentAlerts() {
  const { data, loading, error, reload } = useApi(() => dashboardApi.alerts(5), []);
  const [readIds, setReadIds] = useState(new Set());

  const handleMarkRead = async (id) => {
    setReadIds((prev) => new Set(prev).add(id));
    try {
      await alertApi.markRead(id);
    } catch {
      // non-critical — leave optimistic state as-is, next reload will resync
    }
  };

  return (
    <div className="bg-surface-card rounded-card shadow-card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15.5px] font-bold text-ink-900">Recent Alerts</h2>
        <Link to="/notifications" className="text-[12.5px] font-semibold text-brand-600 hover:underline">
          View All
        </Link>
      </div>

      {loading && <CardSkeleton height={220} />}
      {!loading && error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && !error && (!data || data.length === 0) && (
        <EmptyState message="No alerts yet — SmartMess will flag issues here automatically." />
      )}

      {!loading && !error && data?.length > 0 && (
        <ul className="space-y-2.5">
          {data.map((alert) => {
            const cfg = SEVERITY[alert.severity] || SEVERITY.info;
            const Icon = cfg.icon;
            const isRead = alert.is_read || readIds.has(alert.alert_id);
            return (
              <li
                key={alert.alert_id}
                className={`flex items-start gap-3 rounded-2xl p-3.5 ${cfg.bg} ${isRead ? 'opacity-60' : ''}`}
              >
                <Icon size={18} className={`${cfg.fg} mt-0.5 shrink-0`} />
                <div className="min-w-0 flex-1">
                  <p className={`text-[13px] font-semibold ${cfg.fg} leading-snug`}>{alert.message}</p>
                  <p className="text-[11.5px] text-ink-500 mt-0.5">{timeAgo(alert.created_at)}</p>
                </div>
                {!isRead && (
                  <button
                    onClick={() => handleMarkRead(alert.alert_id)}
                    aria-label="Mark as read"
                    className={`shrink-0 grid place-items-center w-6 h-6 rounded-full bg-white/70 hover:bg-white transition-colors ${cfg.fg}`}
                  >
                    <Check size={13} />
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
