import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { button } from './ui.js';

let uid = 0;

// variant: 'dialog' (giữa màn hình) | 'drawer' (trượt từ phải)
// actions: [{ label, variant, onClick }] — onClick trả về false thì không đóng.
export function openModal({ title, body, actions = [], variant = 'dialog' }) {
  const opener = document.activeElement;
  const titleId = `modal-title-${++uid}`;
  const dlg = h('dialog', { class: `modal modal--${variant}`, 'aria-labelledby': titleId });
  dlg.append(
    h('div', { class: 'modal__head' },
      h('h2', { id: titleId }, title),
      h('button', { class: 'btn btn--ghost btn--icon btn--sm', type: 'button', 'aria-label': 'Đóng', onclick: () => dlg.close() }, icon('close', 16))),
    h('div', { class: 'modal__body' }, body),
    actions.length ? h('div', { class: 'modal__foot' },
      ...actions.map(a => button(a.label, {
        variant: a.variant || 'secondary',
        onClick: () => { if (a.onClick?.() !== false) dlg.close(); },
      }))) : null);
  dlg.addEventListener('close', () => {
    dlg.remove();
    const hiddenMenu = opener?.closest('.dropdown__menu[hidden]');
    const fallback = hiddenMenu?.parentElement?.querySelector('[aria-haspopup]');
    (hiddenMenu ? fallback : opener)?.focus?.();
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

export function confirmDialog({ title, message, confirmLabel = 'Xác nhận', danger = false }) {
  return new Promise(resolve => {
    let ok = false;
    const dlg = openModal({
      title,
      body: h('p', {}, message),
      actions: [
        { label: 'Huỷ' },
        { label: confirmLabel, variant: danger ? 'danger' : 'primary', onClick: () => { ok = true; } },
      ],
    });
    dlg.querySelector('.modal__foot button')?.focus();
    dlg.addEventListener('close', () => resolve(ok));
  });
}