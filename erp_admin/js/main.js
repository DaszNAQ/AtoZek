import { skeleton, errorState } from './components/ui.js';
import { toast } from './components/toast.js';
import { onStorageError, storageAvailable } from './core/store.js';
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
const routeAnnouncement = h('span', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });

app.append(
  h('a', { class: 'skip-link', href: '#main' }, 'B\u1ecf qua \u0111\u1ebfn n\u1ed9i dung ch\u00ednh'),
  sidebar.el,
  h('div', { class: 'workspace' }, topbar.el, routeAnnouncement, content,
  h('footer', { class: 'app-footer' }, 'Giao diện quản trị mô phỏng, không có máy chủ phía sau.')),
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

const storageWarning = () => toast.show({ type: 'warning', duration: 0, title: 'Không thể lưu dữ liệu',
  message: 'Trình duyệt đang chặn lưu trữ cục bộ. Thay đổi sẽ mất khi tải lại trang.' });
onStorageError(storageWarning);
if (!storageAvailable()) storageWarning();

startRouter(({ path, meta, page, error }) => {
  sidebar.setActive(path);
  topbar.setBreadcrumb(meta);
  document.title = `${meta?.item.label ?? 'Không tìm thấy'} – ERP Admin`;
  try {
    if (error) throw error;
    content.replaceChildren(page.render({ meta }));
  } catch (e) {
    console.error(e);
    content.replaceChildren(errorState({ message: 'Không thể hiển thị trang này. Chi tiết lỗi có trong Console của trình duyệt.', onRetry: () => location.reload() }));
  }
  content.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}, () => content.replaceChildren(skeleton()));