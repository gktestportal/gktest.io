'use client';

import React from 'react';
import Link from 'next/link';
import PublicHomeView from '@/components/PublicHomeView';
import { getCurrentUserRole, isPrivilegedRole, ROLE_CHANGED_EVENT } from '@/config/navigation';

export default function PracticePage() {
  const [userRole, setUserRole] = React.useState('public');

  React.useEffect(() => {
    const syncRole = () => setUserRole(getCurrentUserRole());
    syncRole();
    window.addEventListener(ROLE_CHANGED_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
    };
  }, []);

  return (
    <>
      {isPrivilegedRole(userRole) && (
        <div
          style={{
            marginBottom: 12,
            padding: '10px 16px',
            borderRadius: 12,
            background: '#091a32',
            color: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>Practice MCQ Arena</span>
          <Link href="/" className="btn btn-gold" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
            Admin Dashboard
          </Link>
        </div>
      )}
      <PublicHomeView />
    </>
  );
}
