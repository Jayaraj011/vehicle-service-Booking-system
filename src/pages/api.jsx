/**
 * api.js — Central fetch helper for AutoServe frontend
 *
 * Matches SecurityConfig.java rules:
 *   Public  (no token needed): POST /api/auth/login, POST /api/auth/register, GET /api/services
 *   User    (token required):  GET/POST /api/vehicles/**, GET/POST /api/bookings/**
 *   Admin   (ROLE_ADMIN):      /api/admin/**
 *
 * Vite proxy (vite.config.js) forwards all /api/* requests to http://localhost:8080
 * so no hardcoded hostname is needed here.
 */

const BASE = ""; // Vite proxy handles the forwarding

/**
 * Get the JWT token stored by App.jsx after login.
 */
export function getToken() {
  return localStorage.getItem("token");
}

/**
 * authHeaders() — Returns headers with Bearer token for protected endpoints.
 * Use for any endpoint that is NOT under /api/auth/** or /api/services.
 */
export function authHeaders(extra = {}) {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

/**
 * apiFetch(path, options)
 *
 * Wrapper around fetch that:
 *  - Prepends BASE (empty string — resolved by Vite proxy)
 *  - Automatically attaches Authorization: Bearer <token> if a token exists
 *  - Throws a descriptive Error on non-2xx responses
 *
 * Usage:
 *   import { apiFetch } from "../api";
 *
 *   // GET (authenticated)
 *   const vehicles = await apiFetch("/api/vehicles/my");
 *
 *   // POST (authenticated)
 *   const booking = await apiFetch("/api/bookings", {
 *     method: "POST",
 *     body: JSON.stringify({ vehicleId, serviceId, date }),
 *   });
 *
 *   // Public endpoint — token is sent if present but not required
 *   const services = await apiFetch("/api/services");
 */
export async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.message || `Request failed: ${res.status}`);
  }

  // Return null for 204 No Content
  if (res.status === 204) return null;

  return res.json();
}
