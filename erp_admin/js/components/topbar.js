import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { createDropdown } from './dropdown.js';
import { avatar } from './ui.js';
import { toast } from './toast.js';
import { confirmDialog } from './modal.js';
import { navigate } from '../router.js';
import { notifications } from '../data/mock.js';

export function createTopbar({ onMenu }) {
  const crumbs = h('ol', { class: 'breadcrumb' });

  // --- Trung tâm thông báo ---
  const items = notifications.map(n => ({ ...n }));
  const count = h('span', { class: 'dot-badge' });
  const list = h('ul', { class: 'notif-list' });
  const bell = h('button', { class: 'btn btn--ghost btn--icon icon-btn', type: 'button', 'aria-label': 'Thông báo' }, icon('bell', 20), count);
  const paint = () => {
    const n = items.filter(i => i.unread).length;
    count.textContent = n;
    count.hidden = !n;
    list.replaceChildren(...items.map(i => h('li', { class: i.unread ? 'notif is-unread' : 'notif' },
      h('div', {}, i.title), h('div', { class: 'muted' }, i.time))));
  };
  paint();
  const notifMenu = h('div', {},
    h('div', { class: 'dropdown__head' }, h('strong', {}, 'Thông báo'),
      h('button', { class: 'btn btn--ghost btn--sm', type: 'button', onclick: () => { items.forEach(i => (i.unread = false)); paint(); } }, 'Đánh dấu đã đọc')),
    list);

  // --- Menu người dùng ---
  const menuItem = (label, iconName, onclick) =>
    h('button', { class: 'menu-item', type: 'button', role: 'menuitem', 'data-close': '', onclick }, icon(iconName, 16), label);
  const userBtn = h('button', { class: 'btn btn--ghost user-btn', type: 'button' },
    avatar('Quản Trị'), h('span', { class: 'user-btn__name' }, 'Quản trị viên'));
  const userMenu = h('div', { role: 'menu' },
    h('div', { class: 'dropdown__head' }, h('div', {}, h('strong', {}, 'Quản trị viên'), h('div', { class: 'muted' }, 'admin@example.com'))),
    menuItem('Hồ sơ cá nhân', 'user', () => toast.show({ title: 'Hồ sơ cá nhân (mô phỏng)' })),
    menuItem('Cài đặt tài khoản', 'settings', () => navigate('/settings')),
    menuItem('Đăng xuất', 'logout', async () => {
      const ok = await confirmDialog({ title: 'Đăng xuất', message: 'Bạn có chắc muốn đăng xuất không? (Chỉ là mô phỏng)', confirmLabel: 'Đăng xuất' });
      if (ok) toast.show({ type: 'success', title: 'Đã đăng xuất (mô phỏng)' });
    }));

  const el = h('header', { class: 'topbar' },
    h('button', { class: 'btn btn--ghost btn--icon', type: 'button', 'aria-label': 'Mở hoặc đóng menu', onclick: onMenu }, icon('menu', 20)),
    h('nav', { 'aria-label': 'Đường dẫn' }, crumbs),
    h('label', { class: 'search' }, icon('search', 16),
      h('span', { class: 'sr-only' }, 'Tìm kiếm toàn hệ thống'),
      h('input', { type: 'search', placeholder: 'Tìm người dùng, vai trò, nhật ký…',
        onkeydown: e => {
          const q = e.target.value.trim();
          if (e.key === 'Enter' && q) toast.show({ title: 'Tìm kiếm (mô phỏng)', message: `Từ khoá: ${q}` });
        } })),
    h('div', { class: 'topbar__actions' },
      createDropdown({ trigger: bell, menu: notifMenu }),
      h('button', { class: 'btn btn--ghost btn--icon', type: 'button', 'aria-label': 'Trung tâm trợ giúp',
        onclick: () => toast.show({ title: 'Trung tâm trợ giúp (mô phỏng)' }) }, icon('help', 20)),
      createDropdown({ trigger: userBtn, menu: userMenu })));

  return {
    el,
    setBreadcrumb(meta) {
      const parts = meta ? ['Admin', meta.group.label, meta.item.label] : ['Admin', 'Không tìm thấy'];
      crumbs.replaceChildren(...parts.map((t, i) =>
        h('li', i === parts.length - 1 ? { 'aria-current': 'page' } : {}, t)));
    },
  };
}