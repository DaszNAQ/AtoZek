import { h } from '../core/dom.js';

// Gói nút kích hoạt + menu. Đóng khi bấm ra ngoài, nhấn Esc, hoặc bấm phần tử có data-close.
// fixed: true → menu dùng vị trí cố định, không bị cắt bởi vùng cuộn (dùng trong bảng).
export function createDropdown({ trigger, menu, align = 'right', fixed = false }) {
  const wrap = h('div', { class: 'dropdown' }, trigger, menu);
  menu.classList.add('dropdown__menu');
  if (align === 'left') menu.classList.add('dropdown__menu--left');
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.querySelectorAll('button, a').forEach(item => item.setAttribute('role', 'menuitem'));
  trigger.setAttribute('aria-haspopup', 'true');
  trigger.setAttribute('aria-expanded', 'false');

  const onDoc = e => { if (!wrap.contains(e.target)) close(); };
  const onKey = e => {
    const items = [...menu.querySelectorAll('[role=menuitem]:not(:disabled)')];
    const current = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { close(); trigger.focus(); }
    else if (e.key === 'Tab') close();
    else if (items.length && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
        : (current + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    }
  };
  function place() {
    if (!fixed) return;
    const r = trigger.getBoundingClientRect();
    Object.assign(menu.style, { position: 'fixed', top: `${Math.min(r.bottom + 4, innerHeight - 48)}px`, right: `${Math.max(8, innerWidth - r.right)}px`, left: 'auto' });
  }
  function close() {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDoc);
    document.removeEventListener('keydown', onKey);
    removeEventListener('scroll', close, true);
  }
  trigger.addEventListener('click', () => {
    if (!menu.hidden) return close();
    menu.hidden = false;
    place();
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    if (fixed) addEventListener('scroll', close, true);
    menu.querySelector('[role=menuitem]:not(:disabled)')?.focus();
  });
  menu.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  return wrap;
}
