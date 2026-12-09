import { h } from '../core/dom.js';

// Gói nút kích hoạt + menu. Đóng khi bấm ra ngoài, nhấn Esc, hoặc bấm phần tử có data-close.
// fixed: true → menu dùng vị trí cố định, không bị cắt bởi vùng cuộn (dùng trong bảng).
export function createDropdown({ trigger, menu, align = 'right', fixed = false }) {
  const wrap = h('div', { class: 'dropdown' }, trigger, menu);
  menu.classList.add('dropdown__menu');
  if (align === 'left') menu.classList.add('dropdown__menu--left');
  menu.hidden = true;
  trigger.setAttribute('aria-haspopup', 'true');
  trigger.setAttribute('aria-expanded', 'false');

  const onDoc = e => { if (!wrap.contains(e.target)) close(); };
  const onKey = e => { if (e.key === 'Escape') { close(); trigger.focus(); } };
  function place() {
    if (!fixed) return;
    const r = trigger.getBoundingClientRect();
    Object.assign(menu.style, { position: 'fixed', top: `${r.bottom + 4}px`, right: `${innerWidth - r.right}px`, left: 'auto' });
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
  });
  menu.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  return wrap;
}