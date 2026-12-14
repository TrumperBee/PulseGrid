import { auth } from './firebase.js';

// Server-side monitoring API (Cloud Functions).
// No secrets in the browser — auth is a Firebase ID token;
// the Resend key lives only in Cloud Functions secrets.
export const MONITORING_API_URL = '/api/monitor';

export async function callMonitoringApi(payload) {
  if (!auth || !auth.currentUser) throw new Error('Not signed in');
  const token = await auth.currentUser.getIdToken();
  const res = await fetch(MONITORING_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('API error ' + res.status));
  return data;
}
