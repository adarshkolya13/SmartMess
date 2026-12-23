// src/api/client.js
//
// Centralized API service layer. Every function maps 1:1 to a route
// in /server/routes from Module 2 — nothing here fabricates data.
// If you need a new endpoint, add it here rather than calling
// fetch() directly from a component.

const BASE_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('smartmess_token');
}
export function setToken(token) {
  localStorage.setItem('smartmess_token', token);
}
export function clearToken() {
  localStorage.removeItem('smartmess_token');
}
export function hasToken() {
  return Boolean(getToken());
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch (networkErr) {
    throw new ApiError('Unable to connect to SmartMess services. Check that the backend is running.', 0);
  }

  const body = await res.json().catch(() => ({}));

  if (res.status === 401) {
    clearToken();
  }

  if (!res.ok || body.success === false) {
    throw new ApiError(body.message || `Request failed (${res.status})`, res.status);
  }
  return body.data;
}

const qs = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : '';
};

export const authApi = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  me: () => request('/auth/me'),
};

export const dashboardApi = {
  planner: () => request('/dashboard/planner'),
  kpis: () => request('/dashboard/kpis'),
  wastageOverview: (params = {}) => request(`/dashboard/wastage-overview${qs(params)}`),
  prediction: (mealType) => request(`/dashboard/prediction${qs({ mealType })}`),
  todaysMenu: (mealType) => request(`/dashboard/todays-menu${qs({ mealType })}`),
  mealWiseWastage: () => request('/dashboard/meal-wise-wastage'),
  topWastedItems: (range = 'week') => request(`/dashboard/top-wasted-items${qs({ range })}`),
  alerts: (limit = 5) => request(`/dashboard/alerts${qs({ limit })}`),
};

export const mealApi = {
  list: (params = {}) => request(`/meals${qs(params)}`),
  get: (id) => request(`/meals/${id}`),
  create: (payload) => request('/meals', { method: 'POST', body: JSON.stringify(payload) }),
  updateStatus: (id, status) => request(`/meals/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  updateActualStudents: (id, actual_students) =>
    request(`/meals/${id}/actual-students`, { method: 'PATCH', body: JSON.stringify({ actual_students }) }),
  addMenuItem: (id, payload) => request(`/meals/${id}/menu`, { method: 'POST', body: JSON.stringify(payload) }),
};

export const foodItemApi = {
  list: (category) => request(`/food-items${qs({ category })}`),
  create: (payload) => request('/food-items', { method: 'POST', body: JSON.stringify(payload) }),
};

export const studentApi = {
  list: (params = {}) => request(`/students${qs(params)}`),
  get: (id) => request(`/students/${id}`),
  create: (payload) => request('/students', { method: 'POST', body: JSON.stringify(payload) }),
};

export const attendanceApi = {
  forMeal: (mealId) => request(`/attendance/meal/${mealId}`),
  forStudent: (studentId) => request(`/attendance/student/${studentId}`),
  mark: (payload) => request('/attendance', { method: 'POST', body: JSON.stringify(payload) }),
  updateStatus: (id, attendance_status) =>
    request(`/attendance/${id}`, { method: 'PATCH', body: JSON.stringify({ attendance_status }) }),
};

export const preparationApi = {
  forMeal: (mealId) => request(`/preparation/meal/${mealId}`),
  record: (payload) => request('/preparation', { method: 'POST', body: JSON.stringify(payload) }),
};

export const wasteApi = {
  forMeal: (mealId) => request(`/waste/meal/${mealId}`),
  record: (payload) => request('/waste', { method: 'POST', body: JSON.stringify(payload) }),
};

export const feedbackApi = {
  forMeal: (mealId) => request(`/feedback/meal/${mealId}`),
  forItem: (foodItemId) => request(`/feedback/item/${foodItemId}`),
  submit: (payload) => request('/feedback', { method: 'POST', body: JSON.stringify(payload) }),
};

export const supplierApi = {
  list: () => request('/suppliers'),
  create: (payload) => request('/suppliers', { method: 'POST', body: JSON.stringify(payload) }),
};

export const purchaseApi = {
  list: (params = {}) => request(`/purchases${qs(params)}`),
  record: (payload) => request('/purchases', { method: 'POST', body: JSON.stringify(payload) }),
};

export const predictionApi = {
  generate: (mealId) => request(`/predictions/generate/${mealId}`, { method: 'POST' }),
  history: (mealId) => request(`/predictions/meal/${mealId}`),
  accuracy: (days = 30) => request(`/predictions/accuracy${qs({ days })}`),
};

export const alertApi = {
  list: (params = {}) => request(`/alerts${qs(params)}`),
  markRead: (id) => request(`/alerts/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => request('/alerts/read-all', { method: 'PATCH' }),
};

export const reportApi = {
  dailySummary: (date) => request(`/reports/daily-summary${qs({ date })}`),
  weeklyWaste: (start, end) => request(`/reports/weekly-waste${qs({ start, end })}`),
  mostWasted: (limit = 10) => request(`/reports/most-wasted${qs({ limit })}`),
  leastWasted: (limit = 10) => request(`/reports/least-wasted${qs({ limit })}`),
  mealPopularity: () => request('/reports/meal-popularity'),
  preparationEfficiency: (days = 30) => request(`/reports/preparation-efficiency${qs({ days })}`),
  supplierExpenditure: () => request('/reports/supplier-expenditure'),
  smartWasteScore: (date) => request(`/reports/smart-waste-score${qs({ date })}`),
  wasteHeatmap: (days = 35) => request(`/reports/waste-heatmap${qs({ days })}`),
};
