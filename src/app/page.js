'use client';

import React, { useEffect, useState } from 'react';
import AdminDashboardWorkspace from '@/components/AdminDashboardWorkspace';
import PublicHomeView from '@/components/PublicHomeView';
import {
  ADMIN_TAB_EVENT,
  getCurrentUserRole,
  isPrivilegedRole,
  ROLE_CHANGED_EVENT,
} from '@/config/navigation';

export default function HomePage() {
  const [userRole, setUserRole] = useState('public');
  const [previewPublic, setPreviewPublic] = useState(false);

  useEffect(() => {
    const syncRole = () => setUserRole(getCurrentUserRole());
    const syncPracticeParam = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        if (
          params.get('practice') === '1' ||
          params.has('category') ||
          params.has('topic') ||
          params.has('search')
        ) {
          setPreviewPublic(true);
        }
      } catch (_) {}
    };
    const onAdminTab = (ev) => {
      if (ev?.detail?.forceDashboard) setPreviewPublic(false);
      if (ev?.detail?.forcePractice) setPreviewPublic(true);
    };
    syncRole();
    syncPracticeParam();
    window.addEventListener(ROLE_CHANGED_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    window.addEventListener(ADMIN_TAB_EVENT, onAdminTab);
    window.addEventListener('popstate', syncPracticeParam);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
      window.removeEventListener(ADMIN_TAB_EVENT, onAdminTab);
      window.removeEventListener('popstate', syncPracticeParam);
    };
  }, []);

  if (isPrivilegedRole(userRole) && !previewPublic) {
    return (
      <AdminDashboardWorkspace
        hideSidebar
        onOpenPublicView={() => setPreviewPublic(true)}
      />
    );
  }

  return (
    <>
      {isPrivilegedRole(userRole) && previewPublic && (
        <div
          style={{
            marginBottom: 14,
            padding: '10px 14px',
            borderRadius: 12,
            background: '#091a32',
            color: '#fff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>Previewing Public Student Homepage</span>
          <button
            type="button"
            className="btn btn-gold"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
            onClick={() => setPreviewPublic(false)}
          >
            Return to Admin Dashboard
          </button>
        </div>
      )}
      <PublicHomeView />
    </>
  );
}
