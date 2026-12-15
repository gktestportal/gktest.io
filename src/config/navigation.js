export const ADMIN_SESSION_KEY = 'gk_india_academy_admin_session_v1';
export const ROLE_CHANGED_EVENT = 'gktest:role-changed';

/**
 * Valid roles: 'public' | 'admin' | 'ceo'
 * Centralized button & feature visibility config list.
 * Move links between header/footer or restrict by role in one place.
 */
export const NAV_CONFIG = [
  { id: 'practice', href: '/', label: 'Practice MCQs', placements: ['header', 'footer'], role: 'public', roles: ['public'] },
  { id: 'subjects', href: '/subjects/', label: 'Subjects', placements: ['header', 'footer'], role: 'public', roles: ['public'] },
  { id: 'levels', href: '/levels/', label: 'Levels', footerLabel: 'Levels', placements: ['header', 'footer'], role: 'public', roles: ['public'] },
  { id: 'about', href: '/about/', label: 'About', footerLabel: 'About Us', placements: ['header', 'footer'], role: 'public', roles: ['public'] },
  { id: 'contact', href: '/contact/', label: 'Contact', footerLabel: 'Contact Us', placements: ['header', 'footer'], role: 'public', roles: ['public'] },
  { id: 'account', href: '/account/', label: 'Account', placements: ['header', 'footer'], role: 'public', roles: ['public'] },
  { id: 'privacy', href: '/privacy-policy/', label: 'Privacy Policy', placements: ['footer'], role: 'public', roles: ['public'] },
  { id: 'terms', href: '/terms/', label: 'Terms', placements: ['footer'], role: 'public', roles: ['public'] },
  { id: 'disclaimer', href: '/disclaimer/', label: 'Disclaimer', placements: ['footer'], role: 'public', roles: ['public'] },
  { id: 'admin-portal', href: '/admin/', label: 'Admin Studio', placements: ['footer'], role: 'admin', roles: ['admin', 'ceo'] },
];

export const ADMIN_SIDEBAR_CONFIG = [
  { id: 'overview', label: 'Dashboard Overview', iconKey: 'layout', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'analytics', label: 'Analytics System', iconKey: 'chart', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'ai-gen', label: 'AI Question Studio', iconKey: 'bot', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manual', label: 'Manual & Custom MCQ', iconKey: 'filePlus', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'providers', label: 'AI API Providers', iconKey: 'key', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'seo', label: 'SEO Sitemap & Ping', iconKey: 'globe', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'email', label: 'Resend Email Studio', iconKey: 'mail', role: 'admin', roles: ['admin', 'ceo'] },
];

export function isPrivilegedRole(role) {
  return role === 'admin' || role === 'ceo';
}

export function canAccessItem(item, userRole = 'public') {
  const allowed = Array.isArray(item.roles) ? item.roles : [item.role || 'public'];
  if (allowed.includes('public')) return true;
  return allowed.includes(userRole);
}

export function getVisibleNavItems(placement, userRole = 'public') {
  return NAV_CONFIG.filter(
    (item) => item.placements.includes(placement) && canAccessItem(item, userRole)
  );
}

export function getVisibleAdminTabs(userRole = 'public') {
  if (!isPrivilegedRole(userRole)) return [];
  return ADMIN_SIDEBAR_CONFIG.filter((tab) => canAccessItem(tab, userRole));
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
