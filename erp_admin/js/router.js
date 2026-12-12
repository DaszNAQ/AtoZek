import { findRoute } from './config/nav.js';

const PAGES = {
  '/dashboard': () => import('./pages/dashboard.js'),
  '/users': () => import('./pages/users.js'),
  '/roles': () => import('./pages/roles.js'),
  '/organization': () => import('./pages/organization.js'),
  '/modules': () => import('./pages/modules.js'),
  '/master-data': () => import('./pages/master-data.js'),
  '/workflows': () => import('./pages/workflows.js'),
  '/audit-logs': () => import('./pages/audit-logs.js'),
  '/monitoring': () => import('./pages/monitoring.js'),
  '/integrations': () => import('./pages/integrations.js'),
  '/settings': () => import('./pages/settings.js'),
  '/notification-settings': () => import('./pages/notification-settings.js'),
  '/documents': () => import('./pages/documents.js'),
  '/components': () => import('./pages/components.js'),
};

export const currentPath = () => location.hash.replace(/^#/, '') || '/dashboard';
export const navigate = path => { location.hash = path; };

export function startRouter(onRoute, onStart) {
  let token = 0;
  const run = async () => {
    const mine = ++token;
    const path = currentPath();
    const loader = PAGES[path];
    const meta = findRoute(path)
      ?? (loader ? { group: { label: 'Phát triển' }, item: { label: 'Thư viện component' } } : null);
    onStart?.();
    try {
      const mod = await (loader ? loader() : import('./pages/placeholder.js'));
      if (mine === token) onRoute({ path, meta, page: mod.default });
    } catch (error) {
      if (mine === token) onRoute({ path, meta, error });
    }
  };
  addEventListener('hashchange', run);
  run();
}