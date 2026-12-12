import { h } from '../core/dom.js';
import { pageHeader, badge } from '../components/ui.js';
import { createCrud } from '../components/crud.js';
import { createDataTable } from '../components/dataTable.js';
import { masterStore, usersStore } from '../data/stores.js';
import { MASTER_CATEGORIES } from '../data/mock-system.js';

const names = id => masterStore.get()[id].filter(r => r.status === 'Hoạt động').map(r => r.name);
// Trường lấy lựa chọn từ nhóm khác → luôn khớp dữ liệu hiện có
const LINKED = {
  products: { uom: () => names('uoms') },
  materials: { uom: () => names('uoms') },
  suppliers: { term: () => names('terms') },
};
// Nhóm bị tham chiếu: [nhóm đang dùng, trường]
const REFS = { uoms: [['products', 'uom'], ['materials', 'uom']], terms: [['suppliers', 'term']] };
const USER_STATUS = { active: ['Hoạt động', 'ok'], inactive: ['Ngừng hoạt động', 'neutral'], pending: ['Chờ duyệt', 'warn'] };

const total = c => (c.derived ? usersStore.get().length : masterStore.get()[c.id].length);
const usedBy = (cat, row) => (REFS[cat.id] ?? []).reduce((n, [c, k]) => n + masterStore.get()[c].filter(r => r[k] === row.name).length, 0);

// Nhân viên: lấy từ Quản lý người dùng để không trùng dữ liệu
function employeesView() {
  const table = createDataTable({
    rows: usersStore.get().map(u => ({ id: u.id, empId: u.empId, name: u.name, dept: u.dept, position: u.position, status: u.status })),
    pageSize: 8, searchKeys: ['empId', 'name', 'dept', 'position'],
    columns: [
      { key: 'empId', label: 'Mã NV', sortable: true }, { key: 'name', label: 'Họ và tên', sortable: true },
      { key: 'dept', label: 'Phòng ban', sortable: true }, { key: 'position', label: 'Chức vụ', sortable: true },
      { key: 'status', label: 'Trạng thái', sortable: true, render: r => badge(USER_STATUS[r.status][0], USER_STATUS[r.status][1]) },
    ],
  });
  return h('div', { class: 'stack' },
    h('div', { class: 'notice', role: 'note' }, 'Danh sách nhân viên lấy trực tiếp từ Quản lý người dùng để tránh trùng dữ liệu. Hãy thêm, sửa hoặc xoá tại đó.'),
    table.el, h('div', {}, h('a', { class: 'btn', href: '#/users' }, 'Mở Quản lý người dùng')));
}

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
        h('span', { class: 'muted' }, `${total(c)} bản ghi`))));

      const cat = MASTER_CATEGORIES.find(c => c.id === catId);
      if (cat.derived) {
        body.replaceChildren(h('div', { class: 'card' }, h('h2', { class: 'card__title' }, cat.name), employeesView()));
      } else {
        const fields = cat.fields.map(f => (LINKED[cat.id]?.[f.key] ? { ...f, options: LINKED[cat.id][f.key] } : f));
        const crud = createCrud({
          noun: cat.noun, prefix: cat.prefix, fields, exportName: `du-lieu-${cat.id}`,
          tools: ['dup', 'import', 'export', 'add'],
          get: () => masterStore.get()[cat.id],
          set: rows => { masterStore.update(s => ({ ...s, [cat.id]: rows })); refreshCounts(); },
          canRemove: r => { const n = usedBy(cat, r); return n ? `Đang được dùng bởi ${n} bản ghi ở nhóm khác.` : ''; },
          afterSave: (prev, next) => {
            if (prev.name === next.name) return;
            (REFS[cat.id] ?? []).forEach(([c, k]) => masterStore.update(s => ({
              ...s, [c]: s[c].map(r => (r[k] === prev.name ? { ...r, [k]: next.name } : r)),
            })));
          },
        });
        body.replaceChildren(h('div', { class: 'card' }, h('h2', { class: 'card__title' }, cat.name), crud.el));
      }
      if (focusId) catList.querySelector(`[data-cid="${focusId}"]`)?.focus();
    }

    function refreshCounts() {
      catList.querySelectorAll('[data-cid]').forEach(b => {
        b.lastChild.textContent = `${total(MASTER_CATEGORIES.find(c => c.id === b.dataset.cid))} bản ghi`;
      });
    }

    paint();
    return h('div', {},
      pageHeader({ title: 'Quản lý dữ liệu chủ', description: 'Dữ liệu dùng chung cho toàn hệ thống: khách hàng, nhà cung cấp, sản phẩm, kho, thuế…' }),
      h('div', { class: 'split' }, h('div', { class: 'card' }, h('h2', { class: 'card__title' }, 'Nhóm dữ liệu'), catList), body));
  },
};