'use client';

import React, { useState } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';
import { sendResendEmail, getResendConfig } from '@/lib/resendEmail';
import { contactConfirmationTemplate, subscribeWelcomeTemplate } from '@/lib/emailTemplates';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);

  const [subEmail, setSubEmail] = useState('');
  const [subStatus, setSubStatus] = useState(null);
  const [subLoading, setSubLoading] = useState(false);

  async function handleContactSubmit(e) {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const cfg = getResendConfig();
      const tpl = contactConfirmationTemplate({ name, email, subject, message });
      await sendResendEmail({
        to: [email, cfg.adminEmail || 'urmilasamal100@gmail.com'].filter(Boolean),
        subject: tpl.subject,
        html: tpl.html,
        replyTo: email,
      });
      setStatus({ ok: true, msg: 'Thank you! Your message has been sent and a confirmation email was dispatched via Resend.' });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus({ ok: false, msg: `Could not send email right now: ${err.message}` });
    } finally {
      setSending(false);
    }
  }

  async function handleSubscribe(e) {
    e.preventDefault();
    if (!subEmail.trim()) return;
    setSubLoading(true);
    setSubStatus(null);
    try {
      const tpl = subscribeWelcomeTemplate({ email: subEmail.trim() });
      await sendResendEmail({
        to: subEmail.trim(),
        subject: tpl.subject,
        html: tpl.html,
      });
      setSubStatus({ ok: true, msg: `Subscribed ${subEmail.trim()}! Welcome email sent.` });
      setSubEmail('');
    } catch (err) {
      setSubStatus({ ok: false, msg: err.message });
    } finally {
      setSubLoading(false);
    }
  }

  return (
    <section style={{ padding: '48px 0 72px' }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="quiz-card" style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <Mail size={22} color="#1d4ed8" />
            <h1 style={{ fontSize: '1.8rem', color: 'var(--text-strong)' }}>Contact GK India Academy</h1>
          </div>
          <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
            Have a question, feedback, content suggestion, or partnership inquiry? Send us a message below.
          </p>

          {status && (
            <div
              style={{
                background: status.ok ? '#ecfdf5' : '#fef2f2',
                color: status.ok ? '#065f46' : '#991b1b',
                padding: 12,
                borderRadius: 10,
                marginBottom: 16,
                fontWeight: 600,
              }}
            >
              {status.msg}
            </div>
          )}

          <form onSubmit={handleContactSubmit} style={{ display: 'grid', gap: 12 }}>
            <div className="options-grid">
              <input
                type="text"
                className="filter-input"
                placeholder="Your Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <input
                type="email"
                className="filter-input"
                placeholder="Your Email Address *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <input
              type="text"
              className="filter-input"
              placeholder="Subject *"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
            <textarea
              className="filter-input"
              rows={5}
              placeholder="Write your message here... *"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              style={{ resize: 'vertical', fontFamily: 'inherit' }}
            />
            <div>
              <button type="submit" className="btn btn-primary" disabled={sending}>
                <Send size={16} /> {sending ? 'Sending...' : 'Send Message'}
              </button>
            </div>
          </form>
        </div>

        <div className="quiz-card">
          <h2 style={{ fontSize: '1.2rem', color: 'var(--text-strong)', marginBottom: 8 }}>
            Subscribe to Daily GK &amp; Exam Alerts
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginBottom: 14 }}>
            Get curated General Knowledge questions, level-up challenges, and exam notifications directly in your inbox.
          </p>
          {subStatus && (
            <div
              style={{
                background: subStatus.ok ? '#ecfdf5' : '#fef2f2',
                color: subStatus.ok ? '#065f46' : '#991b1b',
                padding: 10,
                borderRadius: 8,
                marginBottom: 12,
                fontSize: '0.88rem',
                fontWeight: 600,
              }}
            >
              {subStatus.msg}
            </div>
          )}
          <form onSubmit={handleSubscribe} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="email"
              className="filter-input"
              placeholder="Enter your email to subscribe"
              value={subEmail}
              onChange={(e) => setSubEmail(e.target.value)}
              required
              style={{ flex: '1 1 240px' }}
            />
              <button type="submit" className="btn btn-primary" disabled={subLoading}>
                <CheckCircle2 size={16} /> {subLoading ? 'Saving...' : 'Subscribe'}
              </button>
          </form>
        </div>
      </div>
    </section>
  );
}
