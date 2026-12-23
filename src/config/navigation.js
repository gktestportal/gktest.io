export const ADMIN_SESSION_KEY = 'gk_india_academy_admin_session_v1';
export const ROLE_CHANGED_EVENT = 'gktest:role-changed';
export const ADMIN_TAB_EVENT = 'gktest:admin-tab';

/**
 * Single centralized navigation configuration.
 * Placements are strictly 'top' or 'left' (never 'footer').
 * All sections are open access (zero Free/Premium locks). Modern 1-2 word button labels.
 * Admin sidebar controls render ONLY for 'admin' / 'ceo'.
 */
export const NAVIGATION_CONFIG = [
  // Top header concise 1-2 word links
  { id: 'practice', href: '/practice/', label: 'Practice', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'mocks', href: '/portal/free/', label: 'Mock Tests', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'notes-quiz', href: '/notes-quiz/', label: 'Notes Quiz', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'about', href: '/about/', label: 'About', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'contact', href: '/contact/', label: 'Contact', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },
  { id: 'account', href: '/account/', label: 'Account', placement: 'top', kind: 'link', role: 'public', roles: ['public'] },

  // Top header utility buttons
  { id: 'search', label: 'Search', action: 'search', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },
  { id: 'theme', label: 'Day', action: 'theme', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },
  { id: 'subscribe', label: 'Subscribe', action: 'subscribe', placement: 'top', kind: 'utility', role: 'public', roles: ['public'] },

  // Left sidebar STUDY button list (open to all users)
  { id: 'course-practice', href: '/practice/', label: 'Practice', iconKey: 'book', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },
  { id: 'course-mocks', href: '/portal/free/', label: 'Mock Tests', iconKey: 'layers', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },
  { id: 'course-notes-quiz', href: '/notes-quiz/', label: 'Notes Quiz', iconKey: 'fileText', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },
  { id: 'course-levels', href: '/levels/', label: 'Levels', iconKey: 'trophy', group: 'course', placement: 'left', kind: 'route', role: 'public', roles: ['public', 'admin', 'ceo'] },

  // Left sidebar ADMIN button list (strictly 'admin' or 'ceo' only — 1-2 word modern labels)
  { id: 'overview', label: 'Dashboard', iconKey: 'layout', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'public-view', label: 'Preview', iconKey: 'eye', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'analytics', label: 'Analytics', iconKey: 'chart', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'portals', label: 'Subjects', iconKey: 'layers', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'ai-gen', label: 'AI Studio', iconKey: 'bot', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manual-subject', label: 'Subject-wise', iconKey: 'book', group: 'admin', subGroup: 'Question Management', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manual-state', label: 'State-wise', iconKey: 'mapPin', group: 'admin', subGroup: 'Question Management', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manual-exam', label: 'Exam-wise', iconKey: 'graduationCap', group: 'admin', subGroup: 'Question Management', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'bulk-import', label: 'Bulk Import', iconKey: 'upload', group: 'admin', subGroup: 'Question Management', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'notes-to-quiz', label: 'Notes to Quiz', iconKey: 'fileText', group: 'admin', subGroup: 'Question Management', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'manage-questions', label: 'Manage All', iconKey: 'database', group: 'admin', subGroup: 'Question Management', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'providers', label: 'AI Keys', iconKey: 'key', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'seo', label: 'SEO Ping', iconKey: 'globe', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
  { id: 'email', label: 'Email', iconKey: 'mail', group: 'admin', placement: 'left', kind: 'tab', role: 'admin', roles: ['admin', 'ceo'] },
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
