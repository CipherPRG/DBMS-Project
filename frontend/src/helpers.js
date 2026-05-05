// ==========================================
//  utils/helpers.js
//  Shared formatting/utility functions
// ==========================================

/** Format ISO datetime to human-readable time */
export function formatTime(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/** Format date to readable form */
export function formatDate(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Calculate flight duration in hrs & mins */
export function calcDuration(dep, arr) {
  if (!dep || !arr) return '--';
  const d1 = new Date(dep);
  const d2 = new Date(arr);
  const diff = Math.abs(d2 - d1) / 60000; // minutes
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return `${h}h ${m}m`;
}

/** Format currency in INR */
export function formatPrice(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Get airline logo emoji / initials fallback */
export function airlineInitials(name) {
  if (!name) return '✈';
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

/** Airline color palette for visual distinction */
const AIRLINE_COLORS = [
  '#1a6fff', '#e8a825', '#22c55e', '#a855f7',
  '#ef4444', '#06b6d4', '#f97316', '#ec4899',
];
export function airlineColor(name) {
  if (!name) return AIRLINE_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AIRLINE_COLORS[Math.abs(hash) % AIRLINE_COLORS.length];
}
