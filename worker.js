export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/send-email' && request.method === 'POST') {
      try {
        const body = await request.json();
        const apiKey = env.RESEND_API_KEY || body.apiKey;
        if (!apiKey) {
          return new Response(
            JSON.stringify({ error: 'RESEND_API_KEY is not configured in Cloudflare or Admin settings.' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            from: body.from || 'GK India Academy <onboarding@resend.dev>',
            to: body.to,
            subject: body.subject,
            html: body.html,
            reply_to: body.reply_to,
          }),
        });

        const data = await resendRes.json().catch(() => ({}));
        return new Response(JSON.stringify(data), {
          status: resendRes.status,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err.message || 'Email dispatch failed' }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
