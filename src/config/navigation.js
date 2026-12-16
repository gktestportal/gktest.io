export const ADMIN_SESSION_KEY = 'gk_india_academy_admin_session_v1';
export const ROLE_CHANGED_EVENT = 'gktest:role-changed';
export const ADMIN_TAB_EVENT = 'gktest:admin-tab';

/**
 * Single centralized navigation configuration.
 * Placements are strictly 'top' or 'left' (never 'footer').
 * Top header stays concise: Free Portal & Premium Portal live inside the 'MCQ' dropdown.
 * Course & Admin button lists live in the left-hand sidebar; Admin items only visible to 'admin' / 'ceo'.
 */
export const NAVIGATION_CONFIG = [
  // Top header concise links
  {
    id: 'mcq',
    href: '/',
    label: 'MCQ',
    placement: 'top',
    kind: 'link',
    role: 'public',
    roles: ['public'],
    children: [
      { id: 'mcq-all', href: '/', label: 'Practice All MCQs', badge: 'QUIZ' },
      { id: 'free-portal', href: '/portal/free/', label: 'Free Portal', badge: 'FREE' },
      { id: 'premium-portal', href: '/portal/premium/', label: 'Premium Portal', badge: 'PRO' },
    ],
  },
  { id: 'about', href: '/about/', label: 'About', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'contact', href: '/contact/', label: 'Contact', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'account', href: '/account/', label: 'Account', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },

  // Top header utility buttons
  { id: 'search', label: 'Search', action: 'search', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },
  { id: 'theme', label: 'Day', action: 'theme', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },
  { id: 'subscribe', label: 'Subscribe', action: 'subscribe', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },

  // Left sidebar COURSE button list (moved from top header)
  { id: 'course-subjects', href: '/subjects/', label: 'Subjects', iconKey: 'book', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },
  { id: 'course-levels', href: '/levels/', label: 'Levels Roadmap', iconKey: 'trophy', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },
  { id: 'course-free', href: '/portal/free/', label: 'Free Course Bank', iconKey: 'layers', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },
  { id: 'course-premium', href: '/portal/premium/', label: 'Premium Courses', iconKey: 'crown', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },

  // Left sidebar ADMIN button list (strictly 'admin' or 'ceo' only — never visible to public visitors)
  { id: 'overview', label: 'Dashboard Home', iconKey: 'layout', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'public-view', label: 'Public View', iconKey: 'eye', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'analytics', label: 'Analytics System', iconKey: 'chart', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'portals', label: 'Portals & Subscriptions', iconKey: 'crown', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'ai-gen', label: 'AI Question Studio', iconKey: 'bot', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manual-free', label: 'Free Course Manual & Custom MCQ', iconKey: 'book', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manual-premium', label: 'Premium Course Manual & Custom MCQ', iconKey: 'crown', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'providers', label: 'AI API Providers', iconKey: 'key', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'seo', label: 'SEO Sitemap & Ping', iconKey: 'globe', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'email', label: 'Resend Email Studio', iconKey: 'mail', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'logout', label: 'Logout', iconKey: 'logout', group: 'admin', action: 'logout', placement: 'left', kind: 'action', role: 'admin', roles: ['admin', 'ceo'] },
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

export function getTopAdminButtons() {
  // Admin controls live in the left-hand sidebar only (never in the public/top header)
  return [];
}

export function getLeftCourseItems(userRole = 'public') {
  return NAVIGATION_CONFIG.filter(
    (item) => item.placement === 'left' && item.group === 'course' && canAccessItem(item, userRole)
  );
}

export function getLeftSidebarItems(userRole = 'public') {
  if (!isPrivilegedRole(userRole)) return [];
  return NAVIGATION_CONFIG.filter(
    (item) => item.placement === 'left' && item.group === 'admin' && canAccessItem(item, userRole)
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
  try {
    const cleanRole = isPrivilegedRole(role) ? role : 'ceo';
    localStorage.setItem(
      ADMIN_SESSION_KEY,
      JSON.stringify({ authed: true, email, role: cleanRole, ts: Date.now() })
    );
    window.dispatchEvent(new Event(ROLE_CHANGED_EVENT));
  } catch (_) {}
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    window.dispatchEvent(new Event(ROLE_CHANGED_EVENT));
  } catch (_) {}
}
