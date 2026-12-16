import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';

export const badge = (text, tone = 'neutral') => h('span', { class: `badge badge--${tone}` }, text);

export function avatar(name, size = 'md') {
  const initials = name.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase();
  return h('span', { class: `avatar avatar--${size}`, 'aria-hidden': 'true' }, initials);
}

export function button(label, { variant = 'secondary', size, icon: iconName, onClick, disabled, type = 'button' } = {}) {
  return h('button', { type, disabled, onclick: onClick, class: `btn btn--${variant}${size ? ` btn--${size}` : ''}` },
    iconName ? icon(iconName, 16) : null, label);
}

export function pageHeader({ title, description, actions = [] }) {
  return h('header', { class: 'page-header' },
    h('div', {}, h('h1', {}, title), description ? h('p', { class: 'muted' }, description) : null),
    actions.length ? h('div', { class: 'page-header__actions' }, ...actions) : null);
}

export const kpiCard = ({ label, value, hint }) =>
  h('article', { class: 'card kpi' },
    h('div', { class: 'muted' }, label),
    h('div', { class: 'kpi__value' }, value),
    hint ? h('div', { class: 'muted' }, hint) : null);

export const emptyState = ({ title, message, action }) =>
  h('div', { class: 'empty' }, icon('doc', 32), h('h3', {}, title), message ? h('p', {}, message) : null, action);

// canLeave (tuỳ chọn): trả về true/false hoặc Promise; false thì ở lại tab hiện tại.
export function tabs(items, { canLeave } = {}) {
  const panel = h('div', { class: 'tabpanel', role: 'tabpanel' });
  let current = -1;
  const btns = items.map((t, i) => h('button', {
    class: 'tab', role: 'tab', type: 'button',
    onclick: () => go(i),
    onkeydown: e => {
      if (e.key === 'ArrowRight') go((i + 1) % items.length, true);
      if (e.key === 'ArrowLeft') go((i - 1 + items.length) % items.length, true);
    },
  }, t.label));
  async function go(i, focus) {
    if (i === current) return;
    if (current >= 0 && canLeave && !(await canLeave())) return;
    select(i, focus);
  }
  function select(i, focus) {
    current = i;
    btns.forEach((b, j) => {
      b.setAttribute('aria-selected', String(j === i));
      b.tabIndex = j === i ? 0 : -1;
      b.classList.toggle('is-active', j === i);
    });
    panel.replaceChildren(items[i].render());
    if (focus) btns[i].focus();
  }
  select(0);
  return h('div', {}, h('div', { class: 'tabs', role: 'tablist' }, ...btns), panel);
}

export function toggle({ label, checked = false, onChange }) {
  const input = h('input', { type: 'checkbox', role: 'switch', class: 'sr-only', checked, onchange: e => onChange?.(e.target.checked) });
  return h('label', { class: 'switch' }, input, h('span', { class: 'switch__track', 'aria-hidden': 'true' }), label);
}
export const skeleton = (rows = 4) => h('div', { class: 'stack', 'aria-busy': 'true', 'aria-label': 'Đang tải' },
  h('div', { class: 'skeleton', style: 'height:32px;width:240px' }),
  ...Array.from({ length: rows }, () => h('div', { class: 'skeleton', style: 'height:56px' })));

export const errorState = ({ title = 'Đã xảy ra lỗi', message, onRetry }) =>
  h('div', { class: 'empty', role: 'alert' }, icon('close', 32), h('h3', {}, title), message ? h('p', {}, message) : null,
    onRetry ? button('Thử lại', { variant: 'primary', onClick: onRetry }) : null);