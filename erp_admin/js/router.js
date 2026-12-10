import { findRoute } from './config/nav.js';

// Trang nào chưa đăng ký ở đây sẽ dùng trang giữ chỗ (placeholder).
const PAGES = {
  '/dashboard': () => import('./pages/dashboard.js'),
  '/users': () => import('./pages/users.js'),
  '/roles': () => import('./pages/roles.js'),
  '/organization': () => import('./pages/organization.js'),
  '/modules': () => import('./pages/modules.js'),
  '/master-data': () => import('./pages/master-data.js'),
  '/workflows': () => import('./pages/workflows.js'),
  '/components': () => import('./pages/components.js'),
};

export const currentPath = () => location.hash.replace(/^#/, '') || '/dashboard';
export const navigate = path => { location.hash = path; };

export function startRouter(onRoute) {
  const run = async () => {
    const path = currentPath();
    const loader = PAGES[path];
    const meta = findRoute(path)
      ?? (loader ? { group: { label: 'Phát triển' }, item: { label: 'Thư viện component' } } : null);
    const mod = loader ? await loader() : await import('./pages/placeholder.js');
    onRoute({ path, meta, page: mod.default });
  };
  addEventListener('hashchange', run);
  run();
}