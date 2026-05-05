// ==========================================
//  services/api.js — Centralized API Layer
//  All backend calls go through this file.
//  Uses native Fetch API (no Axios).
// ==========================================

const BASE_URL = 'http://localhost:8000';

/**
 * Generic fetch wrapper with error handling.
 * Every API call uses this internally.
 */
async function apiFetch(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const config = {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json();
    if (!res.ok) {
      // FastAPI returns { detail: "..." } for errors
      throw new Error(data.detail || `Error ${res.status}`);
    }
    return data;
  } catch (err) {
    // Re-throw so calling component can handle it
    throw err;
  }
}

// ---- USER AUTH ----

/** Register a new user */
export async function registerUser({ name, email, phone, password }) {
  return apiFetch('/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, phone, password }),
  });
}

/** Login with email + password */
export async function loginUser({ email, password }) {
  return apiFetch('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

// ---- FLIGHTS ----

/**
 * Search flights by source + destination.
 * Returns flights matching the route.
 */
export async function fetchFlights(source, destination) {
  const params = new URLSearchParams({ source, destination });
  return apiFetch(`/flights?${params}`);
}

/** Get all flights (no filter) */
export async function fetchAllFlights() {
  return apiFetch('/flights/all');
}

/** Get top popular routes based on bookings */
export async function fetchPopularRoutes() {
  return apiFetch('/flights/popular');
}

// ---- SEATS ----

/**
 * Get seat map for a given schedule.
 * Returns { total_seats, booked: [], available: [] }
 */
export async function fetchSeatMap(scheduleId) {
  return apiFetch(`/seats/${scheduleId}`);
}

// ---- BOOKINGS ----

/**
 * Create a booking.
 * passengers: [{ name, seat, email, phone }]
 */
export async function createBooking(scheduleId, passengers) {
  return apiFetch('/book', {
    method: 'POST',
    body: JSON.stringify({ schedule_id: scheduleId, passengers }),
  });
}

/** Get a single booking by ID */
export async function fetchBooking(bookingId) {
  return apiFetch(`/booking/${bookingId}`);
}

/** Get all bookings for a user */
export async function fetchUserBookings(userId) {
  return apiFetch(`/user/${userId}/bookings`);
}

/** Cancel an entire booking */
export async function cancelBooking(bookingId) {
  return apiFetch(`/booking/${bookingId}`, { method: 'DELETE' });
}

// ---- WAITLIST ----

/**
 * Add someone to the waitlist.
 * priority: 1–10
 */
export async function addWaitlist({ scheduleId, name, priority }) {
  return apiFetch('/waitlist', {
    method: 'POST',
    body: JSON.stringify({ schedule_id: scheduleId, name, priority }),
  });
}

/** Get waitlist for a schedule */
export async function getWaitlist(scheduleId) {
  return apiFetch(`/waitlist/${scheduleId}`);
}

/** Remove a user from the waitlist */
export async function removeWaitlist(waitlistId) {
  return apiFetch(`/waitlist/${waitlistId}`, { method: 'DELETE' });
}
