/**
 * Runtime environment helpers for the Capacitor native shell.
 *
 * On the web the app is served same-origin, so /api/* calls use the current
 * origin. Inside the Capacitor webview the origin is a local scheme
 * (http://localhost), so server calls must point at the live production site.
 */
import { Capacitor } from '@capacitor/core';

// Canonical production origin. Must be www: the Worker 308-redirects the apex to www,
// and a browser will not follow a redirect on a CORS preflight, so signed-in API calls
// from the app (e.g. /api/play-billing/verify) would fail against the apex.
export const PROD_ORIGIN = 'https://www.k53drillmaster.co.za';

export function isNative() {
  try { return Capacitor.isNativePlatform(); } catch { return false; }
}

/** True only in the Huawei AppGallery build of the Android app (no in-app purchase). */
export function isAppGallery() {
  return isNative() && import.meta.env.VITE_APP_STORE === 'appgallery';
}

/** Prefix for /api/* calls: '' on web (same-origin), prod origin in the native shell. */
export function apiBase() {
  return isNative() ? PROD_ORIGIN : '';
}

/**
 * Open the web checkout (PayFast / Paystack). Web only: store builds must never send a
 * learner to a web payment, so inside the Android app this does nothing.
 */
export async function openCheckout(plan) {
  if (isNative()) return;
  window.location.href = `/api/checkout?plan=${plan}`;
}
