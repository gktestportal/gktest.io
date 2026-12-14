const RESEND_CONFIG_KEY = 'gk_india_academy_resend_v1';

export function getResendConfig() {
  if (typeof window === 'undefined') {
    return { apiKey: '', fromEmail: 'GK India Academy <onboarding@resend.dev>', adminEmail: 'urmilasamal100@gmail.com' };
  }
  try {
    const raw = localStorage.getItem(RESEND_CONFIG_KEY);
    if (raw) {
      return {
        apiKey: '',
        fromEmail: 'GK India Academy <onboarding@resend.dev>',
        adminEmail: 'urmilasamal100@gmail.com',
        ...JSON.parse(raw),
      };
    }
  } catch (_) {}
  return { apiKey: '', fromEmail: 'GK India Academy <onboarding@resend.dev>', adminEmail: 'urmilasamal100@gmail.com' };
}

export function saveResendConfig(cfg) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RESEND_CONFIG_KEY, JSON.stringify(cfg));
  } catch (_) {}
}

export async function sendResendEmail({ to, subject, html, replyTo }) {
  const cfg = getResendConfig();
  const payload = {
    to: Array.isArray(to) ? to : [to],
    from: cfg.fromEmail || 'GK India Academy <onboarding@resend.dev>',
    subject,
    html,
    reply_to: replyTo || undefined,
    apiKey: cfg.apiKey || undefined,
  };

  // First try our Cloudflare Worker endpoint (/api/send-email) to avoid browser CORS
  try {
    const workerRes = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (workerRes.ok) {
      return await workerRes.json();
    }
    // If local static dev or 404, fall through to direct Resend API if key is set
    if (workerRes.status !== 404 && workerRes.status !== 405) {
      const errData = await workerRes.json().catch(() => ({}));
      throw new Error(errData?.error || `Email API HTTP ${workerRes.status}`);
    }
  } catch (err) {
    if (!cfg.apiKey) {
      throw new Error(err.message || 'Resend API is not configured yet.');
    }
  }

  if (!cfg.apiKey) {
    throw new Error('Resend API key is not configured. Add it in /admin -> Resend Email Setup.');
  }

  const directRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      from: payload.from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      reply_to: payload.reply_to,
    }),
  });
  const data = await directRes.json().catch(() => ({}));
  if (!directRes.ok) {
    throw new Error(data?.message || data?.error || `Resend HTTP ${directRes.status}`);
  }
  return data;
}
