import { h } from '../core/dom.js';
import { pageHeader, button, badge } from '../components/ui.js';
import { createCrud, norm } from '../components/crud.js';
import { createDataTable } from '../components/dataTable.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, validateAll } from '../components/form.js';
import { getCategories, getRows, getEmployees, saveRows, createCategory, renameCategory, removeCategory, countReferences, renameReferences, logMasterAction } from '../services/master-data.js';
import { MASTER_CATEGORIES } from '../data/mock-system.js';

const STATUS = ['Hoạt động', 'Ngừng hoạt động'];

const cats = () => getCategories();
const rowsOf = id => getRows(id);
const names = id => rowsOf(id).filter(r => r.status === STATUS[0]).map(r => r.name);

const LINKED = { products: { uom: () => names('uoms') }, materials: { uom: () => names('uoms') }, suppliers: { term: () => names('terms') } };
const USER_STATUS = { active: ['Hoạt động', 'ok'], inactive: ['Ngừng hoạt động', 'neutral'], pending: ['Chờ duyệt', 'warn'] };

const total = c => (c.derived ? getEmployees().length : rowsOf(c.id).length);
const usedBy = (cat, row) => countReferences(cat.id, row.name);

// Nhân viên: lấy từ Quản lý người dùng để không trùng dữ liệu
function employeesView() {
  const table = createDataTable({
    rows: getEmployees(),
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

    // ---------- Thêm / đổi tên nhóm ----------
    function openCatForm(id) {
      const cur = id ? cats().find(c => c.id === id) : null;
      const name = textField({ label: 'Tên nhóm', value: cur?.name, required: true,
        validate: v => (cats().some(c => c.id !== id && norm(c.name) === norm(v)) ? 'Tên nhóm đã tồn tại.' : '') });
      openModal({
        title: cur ? 'Đổi tên nhóm dữ liệu' : 'Thêm nhóm dữ liệu',
        body: h('div', {}, name.el, h('p', { class: 'muted' }, 'Nhóm mới có các trường: Mã, Tên, Mô tả, Trạng thái.')),
        actions: [{ label: 'Huỷ' }, { label: 'Lưu', variant: 'primary', onClick: () => {
          if (!validateAll([name])) return false;
          if (cur) {
            const result = renameCategory(id, name.get());
            if (!result.ok) { toast.show({ type: 'error', title: 'Kh\u00f4ng th\u1ec3 \u0111\u1ed5i t\u00ean nh\u00f3m', message: result.message }); return false; }
            toast.show({ type: 'success', title: 'Đã đổi tên nhóm', message: name.get() });
          } else {
            const result = createCategory(name.get());
            if (!result.ok) { toast.show({ type: 'error', title: 'Kh\u00f4ng th\u1ec3 th\u00eam nh\u00f3m', message: result.message }); return false; }
            catId = result.data.id;
            toast.show({ type: 'success', title: 'Đã thêm nhóm', message: name.get() });
          }
          paint(catId);
        } }],
      });
    }

    // ---------- Xoá nhóm ----------
    async function removeCat(cat) {
      const n = rowsOf(cat.id).length;
      const ok = await confirmDialog({
        title: 'Xoá nhóm dữ liệu', confirmLabel: 'Xoá', danger: true,
        message: n ? `Xoá nhóm "${cat.name}" cùng ${n} bản ghi bên trong? Hành động này không thể hoàn tác.` : `Xoá nhóm "${cat.name}"?`,
      });
      if (!ok) return;
      const result = removeCategory(cat.id);
      if (!result.ok) { toast.show({ type: 'error', title: 'Kh\u00f4ng th\u1ec3 xo\u00e1 nh\u00f3m', message: result.message }); return; }
      toast.show({ type: 'success', title: 'Đã xoá nhóm', message: cat.name });
      catId = MASTER_CATEGORIES[0].id;
      paint();
    }

    function paint(focusId) {
      if (!cats().some(c => c.id === catId)) catId = MASTER_CATEGORIES[0].id;
      catList.replaceChildren(...cats().map(c => h('button', {
        class: 'role-item', type: 'button', 'data-cid': c.id, 'aria-current': String(c.id === catId),
        onclick: () => { catId = c.id; paint(c.id); } },
        h('span', { class: 'strong' }, c.name),
        h('span', { class: 'muted' }, `${total(c)} bản ghi${c.custom ? ' · Tự tạo' : ''}`))));

      const cat = cats().find(c => c.id === catId);
      const title = h('div', { class: 'row', style: 'margin-bottom:var(--sp-4)' },
        h('h2', { class: 'card__title', style: 'margin:0;flex:1' }, cat.name),
        cat.custom ? button('Đổi tên', { size: 'sm', icon: 'edit', onClick: () => openCatForm(cat.id) }) : null,
        cat.custom ? button('Xoá nhóm', { size: 'sm', icon: 'trash', variant: 'danger', onClick: () => removeCat(cat) }) : null);

      if (cat.derived) {
        body.replaceChildren(h('div', { class: 'card' }, title, employeesView()));
      } else {
        const fields = cat.fields.map(f => (LINKED[cat.id]?.[f.key] ? { ...f, options: LINKED[cat.id][f.key] } : f));
        const crud = createCrud({
          noun: cat.noun, prefix: cat.prefix, fields, exportName: `du-lieu-${cat.id}`,
          tools: ['dup', 'import', 'export', 'add'],
          get: () => rowsOf(cat.id),
          set: rows => { const result = saveRows(cat.id, rows); if (!result.ok) toast.show({ type: 'error', title: 'Kh\u00f4ng th\u1ec3 l\u01b0u d\u1eef li\u1ec7u', message: result.message }); refreshCounts(); },
          log: logMasterAction,
          canRemove: r => { const n = usedBy(cat, r); return n ? `Đang được dùng bởi ${n} bản ghi ở nhóm khác.` : ''; },
          afterSave: (prev, next) => {
            if (prev.name === next.name) return;
            renameReferences(cat.id, prev.name, next.name);
          },
        });
        body.replaceChildren(h('div', { class: 'card' }, title, crud.el));
      }
      if (focusId) catList.querySelector(`[data-cid="${focusId}"]`)?.focus();
    }

    // Cập nhật số bản ghi ở danh sách nhóm mà không dựng lại bảng
    function refreshCounts() {
      catList.querySelectorAll('[data-cid]').forEach(b => {
        const c = cats().find(x => x.id === b.dataset.cid);
        if (c) b.lastChild.textContent = `${total(c)} bản ghi${c.custom ? ' · Tự tạo' : ''}`;
      });
    }

    paint();
    return h('div', {},
      pageHeader({ title: 'Quản lý dữ liệu chủ', description: 'Dữ liệu dùng chung cho toàn hệ thống: khách hàng, nhà cung cấp, sản phẩm, kho, thuế…',
        actions: [button('Thêm nhóm dữ liệu', { variant: 'primary', icon: 'plus', onClick: () => openCatForm() })] }),
      h('div', { class: 'split' }, h('div', { class: 'card' }, h('h2', { class: 'card__title' }, 'Nhóm dữ liệu'), catList), body));
  },
};
