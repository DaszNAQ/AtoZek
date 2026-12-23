import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';

let root;

export const toast = {
  show({ type = 'info', title, message, duration = type === 'error' ? 6000 : 4000 }) {
    root ||= document.body.appendChild(h('div', { class: 'toast-root', 'aria-live': 'polite' }));
    const el = h('div', { class: `toast toast--${type}`, role: 'status' },
      h('div', {}, h('strong', {}, title), message ? h('div', { class: 'muted' }, message) : null),
      h('button', { class: 'btn btn--ghost btn--icon btn--sm', type: 'button', 'aria-label': 'Đóng thông báo', onclick: () => el.remove() }, icon('close', 16)));
    root.append(el);
    if (duration) setTimeout(() => el.remove(), duration);
  },
};