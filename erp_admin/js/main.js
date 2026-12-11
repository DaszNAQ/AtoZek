import { applyBranding } from './core/branding.js';
import { h } from './core/dom.js';
import { createSidebar } from './components/sidebar.js';
import { createTopbar } from './components/topbar.js';
import { startRouter } from './router.js';

const app = document.getElementById('app');
const KEY = 'erp.sidebar.collapsed';
const mobile = matchMedia('(max-width: 900px)');

const sidebar = createSidebar({ onNavigate: () => app.classList.remove('nav-open') });
const topbar = createTopbar({ onMenu: toggleMenu });
const content = h('main', { class: 'content', id: 'main', tabindex: '-1' });

app.append(
  sidebar.el,
  h('div', { class: 'workspace' }, topbar.el, content),
  h('div', { class: 'backdrop', onclick: () => app.classList.remove('nav-open') }));

function setCollapsed(on) {
  app.classList.toggle('is-collapsed', on);
  sidebar.setCollapsed(on);
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* bỏ qua */ }
}

applyBranding();

// Desktop: thu gọn/mở rộng. Mobile: mở/đóng ngăn kéo.
function toggleMenu() {
  if (mobile.matches) app.classList.toggle('nav-open');
  else setCollapsed(!app.classList.contains('is-collapsed'));
}

let saved = false;
try { saved = localStorage.getItem(KEY) === '1'; } catch { /* bỏ qua */ }
setCollapsed(saved);

mobile.addEventListener('change', () => app.classList.remove('nav-open'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') app.classList.remove('nav-open'); });

startRouter(({ path, meta, page }) => {
  sidebar.setActive(path);
  topbar.setBreadcrumb(meta);
  document.title = `${meta?.item.label ?? 'Không tìm thấy'} – ERP Admin`;
  content.replaceChildren(page.render({ meta }));
  content.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});