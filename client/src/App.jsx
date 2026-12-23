// src/App.jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Meals from './pages/Meals';
import MealDetail from './pages/MealDetail';
import Attendance from './pages/Attendance';
import Preparation from './pages/Preparation';
import Wastage from './pages/Wastage';
import MenuFeedback from './pages/MenuFeedback';
import Suppliers from './pages/Suppliers';
import Reports from './pages/Reports';
import Predictions from './pages/Predictions';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/meals" element={<Meals />} />
            <Route path="/meals/:id" element={<MealDetail />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/preparation" element={<Preparation />} />
            <Route path="/wastage" element={<Wastage />} />
            <Route path="/menu-feedback" element={<MenuFeedback />} />
            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/predictions" element={<Predictions />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
