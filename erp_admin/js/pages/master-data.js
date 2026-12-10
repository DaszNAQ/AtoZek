import { h } from '../core/dom.js';
import { pageHeader } from '../components/ui.js';
import { createCrud } from '../components/crud.js';
import { masterStore } from '../data/stores.js';
import { MASTER_CATEGORIES } from '../data/mock-system.js';

export default {
  render() {
    let catId = MASTER_CATEGORIES[0].id;
    const catList = h('div', { class: 'role-list' });
    const body = h('div', {});

    function paint(focusId) {
      catList.replaceChildren(...MASTER_CATEGORIES.map(c => h('button', {
        class: 'role-item', type: 'button', 'data-cid': c.id, 'aria-current': String(c.id === catId),
        onclick: () => { catId = c.id; paint(c.id); } },
        h('span', { class: 'strong' }, c.name),
        h('span', { class: 'muted' }, `${masterStore.get()[c.id].length} bản ghi`))));

      const cat = MASTER_CATEGORIES.find(c => c.id === catId);
      const crud = createCrud({
        noun: cat.noun, prefix: cat.prefix, fields: cat.fields, exportName: `du-lieu-${cat.id}`,
        tools: ['dup', 'import', 'export', 'add'],
        get: () => masterStore.get()[cat.id],
        set: rows => { masterStore.update(s => ({ ...s, [cat.id]: rows })); refreshCounts(); },
      });
      body.replaceChildren(h('div', { class: 'card' }, h('h2', { class: 'card__title' }, cat.name), crud.el));
      if (focusId) catList.querySelector(`[data-cid="${focusId}"]`)?.focus();
    }

    // Cập nhật số bản ghi ở danh sách nhóm mà không dựng lại bảng
    function refreshCounts() {
      catList.querySelectorAll('[data-cid]').forEach(b => {
        b.lastChild.textContent = `${masterStore.get()[b.dataset.cid].length} bản ghi`;
      });
    }

    paint();
    return h('div', {},
      pageHeader({ title: 'Quản lý dữ liệu chủ', description: 'Dữ liệu dùng chung cho toàn hệ thống: khách hàng, nhà cung cấp, sản phẩm, kho, thuế…' }),
      h('div', { class: 'split' }, h('div', { class: 'card' }, h('h2', { class: 'card__title' }, 'Nhóm dữ liệu'), catList), body));
  },
};