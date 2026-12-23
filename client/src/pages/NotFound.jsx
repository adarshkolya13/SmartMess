// src/pages/NotFound.jsx
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] grid place-items-center text-center">
      <div>
        <p className="text-[48px] font-extrabold text-brand-600">404</p>
        <p className="text-[15px] text-ink-500 mt-2 mb-5">This page doesn't exist.</p>
        <Link to="/" className="text-[13.5px] font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl px-5 py-2.5">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
