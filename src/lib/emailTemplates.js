function wrapBrandEmail({ preheader, badge, heading, bodyHtml, ctaText, ctaUrl }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;">${preheader || heading}</div>
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 14px;background:#f1f5f9;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(15,39,68,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#091a32 0%,#133159 100%);padding:28px 28px 24px;border-bottom:4px solid #f59e0b;">
              <div style="font-size:12px;font-weight:800;letter-spacing:0.08em;color:#fbbf24;text-transform:uppercase;margin-bottom:6px;">
                ${badge || 'GK INDIA ACADEMY'}
              </div>
              <div style="font-size:22px;font-weight:800;color:#ffffff;line-height:1.25;">
                🎓 GK India Academy
              </div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">
                Prepare Smart • Learn More • Succeed (gktest.io)
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 14px;font-size:20px;color:#0f2744;line-height:1.3;">${heading}</h1>
              <div style="font-size:15px;line-height:1.65;color:#334155;">
                ${bodyHtml}
              </div>
              ${
                ctaText && ctaUrl
                  ? `<div style="margin-top:24px;">
                      <a href="${ctaUrl}" style="display:inline-block;background:#f59e0b;color:#091a32;text-decoration:none;font-weight:800;font-size:14px;padding:12px 22px;border-radius:10px;">
                        ${ctaText}
                      </a>
                    </div>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:18px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              <div style="font-weight:700;color:#0f2744;margin-bottom:4px;">GK India Academy — Interactive GK &amp; Exam Practice</div>
              <div>Website: <a href="https://gktest.io" style="color:#1d4ed8;text-decoration:none;">https://gktest.io</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function winCelebrationTemplate({ name = 'Aspirant', level = 2, levelTitle = 'Knowledge Seeker', points = 50, badge = '📘' }) {
  return {
    subject: `🏆 Congrats ${name}! You reached Level ${level}: ${levelTitle} on GK India Academy`,
    html: wrapBrandEmail({
      preheader: `You earned ${points} XP and unlocked Level ${level}!`,
      badge: 'LEVEL-UP CELEBRATION',
      heading: `${badge} Congratulations, ${name}!`,
      bodyHtml: `
        <p>Awesome achievement! Your dedication to General Knowledge practice just unlocked a new milestone:</p>
        <div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:12px;padding:16px;margin:16px 0;">
          <div style="font-size:16px;font-weight:800;color:#92400e;">Level ${level}: ${levelTitle}</div>
          <div style="font-size:14px;color:#78350f;margin-top:4px;">Total Score: <strong>${points} XP</strong></div>
        </div>
        <p>Keep your streak alive and climb toward <strong>Level 7: Grandmaster Aspirant</strong>!</p>
      `,
      ctaText: 'Continue Practising MCQs',
      ctaUrl: 'https://gktest.io/',
    }),
  };
}

export function passwordResetTemplate({ name = 'Aspirant', otpCode = '482910', resetUrl = 'https://gktest.io/account/' }) {
  return {
    subject: '🔐 Password Reset Code — GK India Academy',
    html: wrapBrandEmail({
      preheader: `Your password reset verification code is ${otpCode}`,
      badge: 'SECURITY & ACCOUNT RECOVERY',
      heading: 'Password Reset Request',
      bodyHtml: `
        <p>Hello ${name},</p>
        <p>We received a request to reset your GK India Academy account password. Use the verification code below to complete your reset:</p>
        <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:16px;margin:16px 0;text-align:center;">
          <div style="font-size:28px;font-weight:800;letter-spacing:6px;color:#0f2744;">${otpCode}</div>
          <div style="font-size:12px;color:#475569;margin-top:6px;">Valid for 15 minutes</div>
        </div>
        <p>If you did not request this reset, you can safely ignore this email.</p>
      `,
      ctaText: 'Reset Password Now',
      ctaUrl: resetUrl,
    }),
  };
}

export function contactConfirmationTemplate({ name = 'Aspirant', email = '', subject = 'General Inquiry', message = '' }) {
  return {
    subject: `📩 We received your message: ${subject} — GK India Academy`,
    html: wrapBrandEmail({
      preheader: 'Thank you for contacting GK India Academy.',
      badge: 'CONTACT CONFIRMATION',
      heading: `Thank you for reaching out, ${name}!`,
      bodyHtml: `
        <p>We have received your message and our team will review it shortly.</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin:16px 0;">
          <div style="font-size:13px;color:#64748b;margin-bottom:4px;"><strong>From:</strong> ${name} (${email})</div>
          <div style="font-size:13px;color:#64748b;margin-bottom:8px;"><strong>Subject:</strong> ${subject}</div>
          <div style="font-size:14px;color:#0f172a;white-space:pre-line;">${message}</div>
        </div>
        <p>Meanwhile, keep sharpening your General Knowledge with our daily MCQs and 1-Minute Rapid Sprint.</p>
      `,
      ctaText: 'Visit GK India Academy',
      ctaUrl: 'https://gktest.io/',
    }),
  };
}

export function subscribeWelcomeTemplate({ email = '' }) {
  return {
    subject: '📬 Welcome to GK India Academy Daily Quiz & Exam Alerts!',
    html: wrapBrandEmail({
      preheader: 'You are subscribed to daily GK MCQs and exam updates.',
      badge: 'NEWSLETTER SUBSCRIPTION',
      heading: 'Welcome to Daily GK & Current Affairs!',
      bodyHtml: `
        <p>You have successfully subscribed <strong>${email}</strong> to GK India Academy updates.</p>
        <p>You will receive curated MCQs across Science, History, Engineering, AI, India, Geography, and Politics, along with level-up challenges.</p>
      `,
      ctaText: 'Start Today’s Practice',
      ctaUrl: 'https://gktest.io/',
    }),
  };
}

export function signupWelcomeTemplate({ name = 'Aspirant', email = '', targetExam = 'Competitive Exams' }) {
  return {
    subject: `🎓 Welcome to GK India Academy, ${name}!`,
    html: wrapBrandEmail({
      preheader: 'Your free GK India Academy aspirant account is ready.',
      badge: 'NEW ASPIRANT SIGNUP',
      heading: `Welcome aboard, ${name}!`,
      bodyHtml: `
        <p>Your GK India Academy profile is now active for <strong>${email}</strong>.</p>
        <div style="background:#ecfdf5;border:1px solid #10b981;border-radius:12px;padding:14px;margin:16px 0;">
          <div style="font-size:14px;color:#065f46;"><strong>Target Focus:</strong> ${targetExam}</div>
          <div style="font-size:13px;color:#047857;margin-top:4px;">Earn XP on every solved MCQ, build streaks, and unlock all 7 levels!</div>
        </div>
      `,
      ctaText: 'Go to Quiz Arena',
      ctaUrl: 'https://gktest.io/',
    }),
  };
}
