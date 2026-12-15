export const ADMIN_SESSION_KEY = 'gk_india_academy_admin_session_v1';
export const ROLE_CHANGED_EVENT = 'gktest:role-changed';

/**
 * Single centralized navigation configuration.
 * Placements are strictly 'top' or 'left' (never 'footer').
 * Roles: 'public' | 'admin' | 'ceo'
 */
export const NAVIGATION_CONFIG = [
  // Top header public links
  { id: 'practice', href: '/', label: 'Practice MCQs', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'free-portal', href: '/portal/free/', label: 'Free Portal', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'premium-portal', href: '/portal/premium/', label: 'Premium Portal', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'subjects', href: '/subjects/', label: 'Subjects', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'levels', href: '/levels/', label: 'Levels', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'about', href: '/about/', label: 'About', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'contact', href: '/contact/', label: 'Contact', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'account', href: '/account/', label: 'Account', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },

  // Top header utility buttons
  { id: 'search', label: 'Search', action: 'search', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },
  { id: 'theme', label: 'Day', action: 'theme', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },
  { id: 'subscribe', label: 'Subscribe', action: 'subscribe', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },

  // Top header privileged CTA (only visible when authenticated as 'admin' or 'ceo')
  { id: 'admin-dashboard', href: '/admin/', label: 'Admin Dashboard', placement: 'top', kind: 'admin-cta', role: 'admin', roles: ['admin', 'ceo'] },

  // Left sidebar management items (strictly 'admin' or 'ceo')
  { id: 'overview', label: 'Dashboard Home', iconKey: 'layout', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'analytics', label: 'Analytics System', iconKey: 'chart', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'portals', label: 'Portals & Subscriptions', iconKey: 'crown', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'ai-gen', label: 'AI Question Studio', iconKey: 'bot', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manual', label: 'Manual & Custom MCQ', iconKey: 'filePlus', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'providers', label: 'AI API Providers', iconKey: 'key', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'seo', label: 'SEO Sitemap & Ping', iconKey: 'globe', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'email', label: 'Resend Email Studio', iconKey: 'mail', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'logout', label: 'Logout', iconKey: 'logout', action: 'logout', placement: 'left', kind: 'action', role: 'admin', roles: ['admin', 'ceo'] },
];

export function isPrivilegedRole(role) {
  return role === 'admin' || role === 'ceo';
}

export function canAccessItem(item, userRole = 'public') {
  const allowed = Array.isArray(item.roles) ? item.roles : [item.role || 'public'];
  if (allowed.includes('public')) return true;
  return allowed.includes(userRole);
}

export function getTopNavLinks(userRole = 'public') {
  return NAVIGATION_CONFIG.filter(
    (item) => item.placement === 'top' && item.kind === 'link' && canAccessItem(item, userRole)
  );
}

export function getTopUtilityButtons(userRole = 'public') {
  return NAVIGATION_CONFIG.filter(
    (item) => item.placement === 'top' && item.kind === 'utility' && canAccessItem(item, userRole)
  );
}

export function getTopAdminButtons(userRole = 'public') {
  if (!isPrivilegedRole(userRole)) return [];
  return NAVIGATION_CONFIG.filter(
    (item) => item.placement === 'top' && item.kind === 'admin-cta' && canAccessItem(item, userRole)
  );
}

export function getLeftSidebarItems(userRole = 'public') {
  if (!isPrivilegedRole(userRole)) return [];
  return NAVIGATION_CONFIG.filter(
    (item) => item.placement === 'left' && canAccessItem(item, userRole)
  );
}

export function getCurrentUserRole() {
  if (typeof window === 'undefined') return 'public';
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return 'public';
    const sess = JSON.parse(raw);
    if (sess?.authed && sess?.email === 'urmilasamal100@gmail.com') {
      return isPrivilegedRole(sess.role) ? sess.role : 'ceo';
    }
  } catch (_) {}
  return 'public';
}

export function saveAdminSession(email, role = 'ceo') {
  if (typeof window === 'undefined') return;
  const cleanRole = isPrivilegedRole(role) ? role : 'ceo';
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({ authed: true, email, role: cleanRole }));
  window.dispatchEvent(new Event(ROLE_CHANGED_EVENT));
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ADMIN_SESSION_KEY);
  window.dispatchEvent(new Event(ROLE_CHANGED_EVENT));
}
