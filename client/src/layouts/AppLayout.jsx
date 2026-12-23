// src/layouts/AppLayout.jsx
import { useEffect, useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';

export default function AppLayout() {
  const { isAuthenticated, checking, admin } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(()=>setMobileOpen(false), [location.pathname]);
  if (checking) {
    return (
      <div className="min-h-screen grid place-items-center bg-surface-bg text-ink-500 text-[14px]">
        Loading SmartMess…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="flex min-h-screen bg-surface-bg">
      <div className="hidden lg:block">
        <Sidebar admin={admin} />
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full">
            <Sidebar admin={admin} />
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu" className="absolute top-4 right-4 text-white bg-sidebar-hover rounded-full p-2"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-sidebar text-white sticky top-0 z-30">
          <span className="font-extrabold">SmartMess</span>
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
        </div>

        <main className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
