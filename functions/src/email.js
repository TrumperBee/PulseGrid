'use strict';
// Email delivery via Resend. The API key is ONLY read from the environment
// (Cloud Functions secret) — it must never appear in code or the client.
const WEBHOOK_URL_PATTERN = /^https:\/\/(hooks\.slack\.com|discord\.com)\/api\/webhooks\//;

// Validate that a URL is a Slack or Discord webhook URL.
function isValidWebhookUrl(url) {
  if (typeof url !== 'string' || !url) return false;
  return WEBHOOK_URL_PATTERN.test(url);
}

// Send a JSON payload to a webhook URL. Returns { sent: true } or { skipped: true } / { error }.
async function sendWebhook(url, body) {
  if (!isValidWebhookUrl(url)) {
    return { skipped: true, reason: 'Invalid webhook URL' };
  }
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { error: 'Webhook error ' + res.status + (text ? ': ' + text.slice(0, 200) : '') };
    }
    return { sent: true };
  } catch (e) {
    return { error: 'Webhook request failed: ' + (e && e.message ? e.message : String(e)) };
  }
}

async function sendViaResend({ to, subject, html, from }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn('[email] RESEND_API_KEY not configured — skipping send of "' + subject + '"');
    return { skipped: true };
  }
  const recipients = Array.isArray(to) ? to : [to];
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + key,
    },
    body: JSON.stringify({
      from: from || 'PulseGrid Alerts <alerts@resend.dev>',
      to: recipients,
      subject,
      html,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error('Resend API error ' + res.status + (body ? ': ' + body.slice(0, 200) : ''));
  }
  return { sent: true };
}

function escapeText(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function slackAlertPayload({ monitor, eventType, description, affectedLocations, workingLocations }) {
  const down = eventType === 'down';
  return {
    text: (down ? '[ALERT] *' + escapeText(monitor.name) + ' is DOWN*' : '[OK] *' + escapeText(monitor.name) + ' recovered*') +
      '\nURL: ' + escapeText(monitor.url) +
      (description ? '\n' + escapeText(description) : '') +
      (affectedLocations ? '\nAffected: ' + escapeText(affectedLocations) : '') +
      (workingLocations ? '\nWorking: ' + escapeText(workingLocations) : ''),
  };
}

function discordAlertPayload({ monitor, eventType, description, affectedLocations, workingLocations }) {
  const down = eventType === 'down';
  return {
    content: (down ? '[ALERT] **' + escapeText(monitor.name) + ' is DOWN**' : '[OK] **' + escapeText(monitor.name) + ' recovered**') +
      '\nURL: ' + escapeText(monitor.url) +
      (description ? '\n' + escapeText(description) : '') +
      (affectedLocations ? '\nAffected: ' + escapeText(affectedLocations) : '') +
      (workingLocations ? '\nWorking: ' + escapeText(workingLocations) : ''),
  };
}

async function sendSlackAlert(webhook, msg) {
  return sendWebhook(webhook, slackAlertPayload(msg));
}

async function sendDiscordAlert(webhook, msg) {
  return sendWebhook(webhook, discordAlertPayload(msg));
}

module.exports = { sendViaResend, isValidWebhookUrl, sendWebhook, sendSlackAlert, sendDiscordAlert };
