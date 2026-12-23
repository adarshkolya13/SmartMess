// src/components/Sidebar.jsx
import {
  LayoutGrid, UtensilsCrossed, ClipboardCheck, ChefHat, Trash2,
  MessageSquareText, Truck, BarChart3, Sparkles, Bell, Settings, Leaf,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid },
  { to: '/meals', label: 'Meals', icon: UtensilsCrossed },
  { to: '/attendance', label: 'Attendance', icon: ClipboardCheck },
  { to: '/preparation', label: 'Food Preparation', icon: ChefHat },
  { to: '/wastage', label: 'Wastage Tracker', icon: Trash2 },
  { to: '/menu-feedback', label: 'Menu & Feedback', icon: MessageSquareText },
  { to: '/suppliers', label: 'Suppliers & Purchases', icon: Truck },
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/predictions', label: 'Predictions', icon: Sparkles },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ admin }) {
  return (
    <aside className="flex flex-col overflow-y-auto w-64 shrink-0 bg-sidebar text-white h-screen sticky top-0">
      <div className="flex items-center gap-2.5 px-6 pt-7 pb-6">
        <span className="grid place-items-center w-9 h-9 rounded-full bg-brand-500/90">
          <Leaf size={18} strokeWidth={2.25} />
        </span>
        <div>
          <p className="font-extrabold text-[17px] leading-none tracking-tight">SmartMess</p>
          <p className="text-[11px] text-ink-300 mt-1">Eat Smart. Waste Less.</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto no-scrollbar px-3 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-colors ${
                isActive
                  ? 'bg-white text-sidebar font-semibold'
                  : 'text-ink-300 hover:bg-sidebar-hover hover:text-white'
              }`
            }
          >
            <Icon size={18} strokeWidth={2} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-2.5 px-4 py-4 border-t border-sidebar-border">
        <span className="grid place-items-center w-8 h-8 rounded-full bg-ink-300/30 text-[13px] font-semibold">
          {(admin?.name || 'Mess Admin').slice(0, 1)}
        </span>
        <div className="leading-tight">
          <p className="text-[13px] font-semibold">{admin?.name || 'Mess Admin'}</p>
          <p className="text-[11px] text-ink-300">{admin?.role || 'Administrator'}</p>
        </div>
      </div>
    </aside>
  );
}
