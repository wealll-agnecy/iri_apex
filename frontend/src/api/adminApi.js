import apiClient from './apiClient';

const BASE = '/api/v1/admin';

// â”€â”€ Users â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const getAllUsers = () => apiClient.get(`${BASE}/users`);

// â”€â”€ Events (moderation) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// â”€â”€ Staff Management â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const getStaff = () => apiClient.get(`${BASE}/staff`);
export const createStaff = (staffData) => apiClient.post(`${BASE}/staff`, staffData);
export const deleteStaff = (id) => apiClient.delete(`${BASE}/staff/${id}`);

// ── Dashboard Statistics ───────────────────────────────
export const getAdminStats = () => apiClient.get(`${BASE}/stats`);

// ── Expenses ──────────────────────────────────────────
export const getExpenses = () => apiClient.get(`${BASE}/expenses`);
export const addExpense = (expenseData) => apiClient.post(`${BASE}/expenses`, expenseData);
export const deleteExpense = (id) => apiClient.delete(`${BASE}/expenses/${id}`);
