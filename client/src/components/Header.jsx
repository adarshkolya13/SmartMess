import {useNavigate} from 'react-router-dom';
// src/components/Header.jsx
import { Bell, Calendar } from 'lucide-react';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function Header({ adminName = 'Mess Admin', unreadAlerts = 0 }) {
  const navigate=useNavigate();
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 mb-7">
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight text-ink-900">
          {greeting()}, {adminName} <span aria-hidden>👋</span>
        </h1>
        <p className="text-ink-500 text-[14.5px] mt-1">Here's what's happening in your mess today.</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 bg-white rounded-pill px-4 py-2.5 shadow-card text-[13.5px] font-medium text-ink-700">
          <Calendar size={16} className="text-brand-500" />
          {today}
        </div>
        <button onClick={()=>navigate('/notifications')}
          aria-label={`Notifications, ${unreadAlerts} unread`}
          className="relative grid place-items-center w-11 h-11 rounded-full bg-white shadow-card text-ink-700 hover:text-brand-600 transition-colors"
        >
          <Bell size={18} />
          {unreadAlerts > 0 && (
            <span className="absolute -top-0.5 -right-0.5 grid place-items-center min-w-[18px] h-[18px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold">
              {unreadAlerts}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
