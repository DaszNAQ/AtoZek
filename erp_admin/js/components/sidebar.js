import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { NAV } from '../config/nav.js';

export function createSidebar({ onNavigate }) {
  const links = new Map();
  const groups = NAV.map(g => h('div', { class: 'nav-group' },
    h('div', { class: 'nav-group__label' }, g.label),
    ...g.items.map(item => {
      const a = h('a', { class: 'nav-item', href: `#${item.path}`, onclick: onNavigate },
        icon(item.icon), h('span', { class: 'nav-item__label' }, item.label));
      a.dataset.label = item.label;
      links.set(item.path, a);
      return a;
    })));

  const el = h('aside', { class: 'sidebar', 'aria-label': 'Điều hướng chính' },
    h('div', { class: 'brand' },
      h('span', { class: 'brand__logo', 'aria-hidden': 'true' }, 'E'),
      h('span', { class: 'brand__name' }, 'ERP Admin')),
    h('nav', { 'aria-label': 'Li?n k?t m?n h?nh qu?n tr?' }, ...groups));

  return {
    el,
    setActive(path) {
      links.forEach((a, p) => {
        a.classList.toggle('is-active', p === path);
        if (p === path) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    },
    // Khi thu gọn, hiện tên mục dưới dạng tooltip
    setCollapsed(on) {
      links.forEach(a => {
        if (on) { a.setAttribute('title', a.dataset.label); a.setAttribute('aria-label', a.dataset.label); }
        else { a.removeAttribute('title'); a.removeAttribute('aria-label'); }
      });
    },
  };
}