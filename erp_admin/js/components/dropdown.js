import { h } from '../core/dom.js';

// Gói nút kích hoạt + menu. Đóng khi bấm ra ngoài, nhấn Esc, hoặc bấm phần tử có data-close.
export function createDropdown({ trigger, menu, align = 'right' }) {
  const wrap = h('div', { class: 'dropdown' }, trigger, menu);
  menu.classList.add('dropdown__menu');
  if (align === 'left') menu.classList.add('dropdown__menu--left');
  menu.hidden = true;
  trigger.setAttribute('aria-haspopup', 'true');
  trigger.setAttribute('aria-expanded', 'false');

  const onDoc = e => { if (!wrap.contains(e.target)) close(); };
  const onKey = e => { if (e.key === 'Escape') { close(); trigger.focus(); } };
  function close() {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDoc);
    document.removeEventListener('keydown', onKey);
  }
  trigger.addEventListener('click', () => {
    if (!menu.hidden) return close();
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
  });
  menu.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  return wrap;
}