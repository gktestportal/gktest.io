'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Bot,
  Crown,
  Database,
  Eye,
  FilePlus2,
  FileText,
  Globe,
  GraduationCap,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  ShieldCheck,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  ADMIN_TAB_EVENT,
  clearAdminSession,
  getCurrentUserRole,
  getLeftCourseItems,
  getLeftSidebarItems,
  isPrivilegedRole,
  ROLE_CHANGED_EVENT,
} from '@/config/navigation';
import { ADMIN_ACTIVE_TAB_KEY } from '@/components/AdminDashboardWorkspace';

const ICON_MAP = {
  book: BookOpen,
  trophy: Trophy,
  layers: Layers,
  crown: Crown,
  eye: Eye,
  layout: LayoutDashboard,
  chart: BarChart3,
  bot: Bot,
  filePlus: FilePlus2,
  fileText: FileText,
  key: KeyRound,
  globe: Globe,
  mail: Mail,
  logout: LogOut,
  mapPin: MapPin,
  graduationCap: GraduationCap,
  upload: Upload,
  database: Database,
};

export default function SiteWorkspaceShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [userRole, setUserRole] = useState('public');
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const syncRole = () => setUserRole(getCurrentUserRole());
    const syncTab = (ev) => {
      try {
        const t = ev?.detail?.tab || localStorage.getItem(ADMIN_ACTIVE_TAB_KEY) || 'overview';
        setActiveTab(t);
      } catch (_) {}
    };
    syncRole();
    syncTab();

    window.addEventListener(ROLE_CHANGED_EVENT, syncRole);
    window.addEventListener('storage', syncRole);
    window.addEventListener(ADMIN_TAB_EVENT, syncTab);
    return () => {
      window.removeEventListener(ROLE_CHANGED_EVENT, syncRole);
      window.removeEventListener('storage', syncRole);
      window.removeEventListener(ADMIN_TAB_EVENT, syncTab);
    };
  }, []);

  const isAdmin = isPrivilegedRole(userRole);
  const courseItems = getLeftCourseItems(userRole);
  const adminItems = isAdmin ? getLeftSidebarItems(userRole) : [];
  const adminTabs = adminItems.filter((i) => i.kind === 'tab');
  const adminActions = adminItems.filter((i) => i.kind === 'action');

  function handleSelectAdminTab(tabId) {
    try {
      localStorage.setItem(ADMIN_ACTIVE_TAB_KEY, tabId);
      window.dispatchEvent(new CustomEvent(ADMIN_TAB_EVENT, { detail: { tab: tabId, forceDashboard: true } }));
    } catch (_) {}
    setActiveTab(tabId);
    setMobileOpen(false);
    if (pathname !== '/' && pathname !== '/admin/' && pathname !== '/admin') {
      router.push('/');
    }
  }

  function handleAdminAction(action) {
    if (action === 'logout') {
      clearAdminSession();
      setMobileOpen(false);
      router.push('/');
    }
  }

  return (
    <div className="site-workspace-shell">
      {/* Mobile Navigation: instant 1-row quick study pills for public users, full collapsible bar for Admins */}
      {isAdmin ? (
        <div className="admin-mobile-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#fbbf24" />
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#ffffff' }}>Admin Panel</div>
              <div style={{ fontSize: '0.7rem', color: '#93c5fd' }}>{userRole.toUpperCase()} Workspace</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-gold"
            style={{ padding: '7px 12px', fontSize: '0.8rem' }}
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle Left Navigation Sidebar"
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
            <span>{mobileOpen ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      ) : (
        <nav className="mobile-study-bar" aria-label="Quick Study Menu">
          {courseItems.map((item) => {
            const Icon = ICON_MAP[item.iconKey] || BookOpen;
            const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href.replace(/\/$/, '')));
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`mobile-study-pill ${active ? 'active' : ''}`}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Left-Hand Sidebar: Course List + Role-Gated Admin Dashboard List */}
      <aside className={`admin-sidebar ${mobileOpen ? '' : 'mobile-collapsed'}`} aria-label="Left Navigation Sidebar">
        {isAdmin && (
          <div className="admin-sidebar-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={20} color="#fbbf24" />
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>Admin Dashboard</span>
                  <span style={{ fontSize: '0.62rem', background: '#f59e0b', color: '#091a32', padding: '1px 6px', borderRadius: 9999, fontWeight: 800 }}>
                    {userRole.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#93c5fd' }}>urmilasamal100@gmail.com</div>
              </div>
            </div>
          </div>
        )}

        {/* Study Navigation List (Practice, Mock Tests, Levels) */}
        <div className="sidebar-section-label">Study Menu</div>
        <nav className="admin-nav-list" aria-label="Course Sidebar Links">
          {courseItems.map((item) => {
            const Icon = ICON_MAP[item.iconKey] || BookOpen;
            const active = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href.replace(/\/$/, '')));
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`admin-nav-btn ${active ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
                style={{ textDecoration: 'none' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                  <Icon size={16} />
                  <span>{item.label}</span>
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Admin Navigation List — Strictly visible ONLY for Admin/CEO */}
        {isAdmin && adminTabs.length > 0 && (
          <>
            <div className="sidebar-section-label" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
              Admin
            </div>
            <nav className="admin-nav-list" aria-label="Admin Sidebar Links">
              {adminTabs.map((item, idx) => {
                const Icon = ICON_MAP[item.iconKey] || LayoutDashboard;
                const isActive = (pathname === '/' || pathname?.startsWith('/admin')) && activeTab === item.id;
                const prevSubGroup = idx > 0 ? adminTabs[idx - 1].subGroup : undefined;
                const sectionLabel = item.subGroup || (item.id === 'providers' ? 'Site Tools' : undefined);
                const prevLabel = prevSubGroup || (idx > 0 && ['providers', 'seo', 'email'].includes(adminTabs[idx - 1].id) ? 'Site Tools' : undefined);
                const showSubGroupHeader = sectionLabel && sectionLabel !== prevLabel;
                return (
                  <React.Fragment key={item.id}>
                    {showSubGroupHeader && (
                      <div
                        style={{
                          marginTop: 8,
                          marginBottom: 2,
                          padding: '6px 10px 2px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          color: '#fbbf24',
                          borderTop: '1px solid rgba(255,255,255,0.1)',
                        }}
                      >
                        {sectionLabel}
                      </div>
                    )}
                    <button
                      type="button"
                      className={`admin-nav-btn ${isActive ? 'active' : ''}`}
                      onClick={() => handleSelectAdminTab(item.id)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <Icon size={16} />
                        <span>{item.label}</span>
                      </span>
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>

            {adminActions.length > 0 && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
                {adminActions.map((act) => {
                  const Icon = ICON_MAP[act.iconKey] || LogOut;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      className="admin-nav-btn"
                      onClick={() => handleAdminAction(act.action)}
                      style={{ color: '#fca5a5' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <Icon size={16} />
                        <span>{act.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </aside>

      {/* Main Content Workspace */}
      <div className="site-workspace-main">{children}</div>
    </div>
  );
}
