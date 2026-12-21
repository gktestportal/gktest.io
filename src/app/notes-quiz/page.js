'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { getCurrentUserRole, isPrivilegedRole, ROLE_CHANGED_EVENT } from '@/config/navigation';
import AdminNotesToQuiz from '@/components/AdminNotesToQuiz';

export default function AdminNotesQuizPage() {
  const [role, setRole] = useState('public');
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const sync = () => setRole(getCurrentUserRole());
    sync();
    setChecked(true);
    window.addEventListener(ROLE_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!checked) {
    return (
      <section style={{ padding: '40px 16px' }}>
        <div className="quiz-card" style={{ maxWidth: 460, margin: '0 auto', textAlign: 'center', color: 'var(--muted)' }}>
          Checking administrator access...
        </div>
      </section>
    );
  }

  if (!isPrivilegedRole(role)) {
    return (
      <section style={{ padding: '40px 16px' }}>
        <div className="quiz-card" style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
          <Lock size={28} color="#2563eb" style={{ marginBottom: 10 }} />
          <h1 style={{ fontSize: '1.35rem', color: 'var(--text-strong)', margin: '0 0 8px' }}>
            Administrator Access Required
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: 'var(--muted)' }}>
            The Notes-to-Quiz Converter is restricted to GK India Academy administrators to generate, review, and publish MCQs into Practice &amp; Mock Tests.
          </p>
          <Link href="/admin/" className="btn btn-primary">
            Sign In as Admin
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section style={{ padding: '8px 4px 40px', maxWidth: 1060, margin: '0 auto' }}>
      <AdminNotesToQuiz />
    </section>
  );
}
