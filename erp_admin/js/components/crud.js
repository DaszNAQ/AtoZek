import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { button, badge } from './ui.js';
import { createDataTable } from './dataTable.js';
import { createDropdown } from './dropdown.js';
import { openModal, confirmDialog } from './modal.js';
import { toast } from './toast.js';
import { textField, selectField, validateAll } from './form.js';
import { downloadCsv, parseCsv } from '../core/csv.js';
import { logAction, nowStamp } from '../data/stores.js';
import { blocked as deny } from './guard.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOOD = ['Hoạt động', 'Đang làm'];

const optList = f => (typeof f.options === 'function' ? f.options() : f.options);

// So sánh không phân biệt hoa thường và dấu tiếng Việt
export const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

const optValues = f => optList(f).map(o => (typeof o === 'string' ? o : o.value));

function valueError(f, v) {
  if (!v) return f.required ? `Thiếu ${f.label}` : '';
  if (f.type === 'email' && !EMAIL.test(v)) return `${f.label} không hợp lệ`;
  if (f.type === 'url' && !/^https:\/\/\S+$/i.test(v)) return `${f.label} phải bắt đầu bằng https://`;
  if (f.type === 'number' && !(Number.isFinite(Number(v)) && Number(v) >= 0)) return `${f.label} phải là số không âm`;
  if (f.type === 'select' && !optValues(f).includes(v)) return `${f.label} không thuộc danh sách`;
  return '';
}

// fields: [{ key, label, type: text|email|number|select, options, required, unique, def, list }]
// tools: 'add' | 'import' | 'export' | 'dup'
export function createCrud({ noun, prefix, fields, get, set, exportName, tools = ['add', 'export'], dupKey = 'name', pageSize = 8, canRemove, afterSave, log = logAction }) {
  const listFields = fields.filter(f => f.list !== false);
  const maxNum = () => Math.max(0, ...get().map(r => parseInt(String(r.id).split('-').pop(), 10) || 0));
  const nextId = () => `${prefix}-${String(maxNum() + 1).padStart(3, '0')}`;
  const entry = text => ({ ts: Date.now(), time: nowStamp(), text });
  const selectOptions = (f, current) => {
    const base = optList(f);
    const list = f.required ? base : [{ value: '', label: '—' }, ...base];
    const has = list.some(o => (typeof o === 'string' ? o : o.value) === current);
    return current && !has ? [current, ...list] : list;
  };
  let table;
  const refresh = o => table.setRows(get(), o);

  // ---------- Thêm / sửa ----------
  function openForm(id) {
    const cur = id ? get().find(r => r.id === id) : null;
    const controls = fields.map(f => {
      const value = String(cur?.[f.key] ?? f.def ?? '');
      const dup = v => (f.unique && get().some(r => r.id !== id && norm(r[f.key]) === norm(v)) ? `${f.label} đã tồn tại.` : '');
      const ctl = f.type === 'select'
        ? selectField({ label: f.label, options: selectOptions(f, value), value, required: f.required })
        : textField({
          label: f.label, value, required: f.required,
          type: f.type === 'number' ? 'number' : f.type === 'email' ? 'email' : 'text',
          validate: v => valueError(f, v) || dup(v)
        });
      return { f, ctl };
    });
    openModal({
      title: cur ? `Chỉnh sửa ${noun}` : `Thêm ${noun}`, variant: 'wide',
      body: h('div', { class: 'form-grid' }, ...controls.map(c => c.ctl.el)),
      actions: [{ label: 'Huỷ' }, {
        label: 'Lưu', variant: 'primary', onClick: () => {
          if (!validateAll(controls.map(c => c.ctl))) return false;
          const data = Object.fromEntries(controls.map(({ f, ctl }) => {
            const v = ctl.get();
            return [f.key, f.type === 'number' && v !== '' ? Number(v) : v];
          }));
          const label = data[dupKey] ?? data[fields[0].key];
          if (cur) {
            set(get().map(r => (r.id === id ? { ...r, ...data, history: [entry('Cập nhật thông tin'), ...(r.history ?? [])] } : r)));
            afterSave?.(cur, { ...cur, ...data });
            log(`Cập nhật ${noun}`, label);
          } else {
            set([{ id: nextId(), ...data, history: [entry('Tạo mới')] }, ...get()]);
            log(`Tạo ${noun}`, label);
          }
          toast.show({ type: 'success', title: cur ? 'Đã cập nhật' : 'Đã thêm', message: label });
          refresh({ resetPage: !cur });
        }
      }],
    });
  }

  // ---------- Xoá ----------
  async function remove(ids) {
    if (!ids.length) return false;
    const blocked = ids.map(id => get().find(r => r.id === id)).filter(Boolean).map(r => canRemove?.(r)).find(Boolean);
    if (blocked) { deny(`Xoá ${noun}`, `${ids.length} bản ghi`, blocked, 'Không thể xoá'); return false; }
    const ok = await confirmDialog({ title: `Xoá ${noun}`, message: `Xoá ${ids.length} bản ghi? Hành động này không thể hoàn tác.`, confirmLabel: 'Xoá', danger: true });
    if (!ok) return false;
    set(get().filter(r => !ids.includes(r.id)));
    log(`Xoá ${noun}`, `${ids.length} bản ghi`);
    toast.show({ type: 'success', title: 'Đã xoá' });
    refresh();
    return true;
  }

  // ---------- Lịch sử bản ghi ----------
  function openHistory(id) {
    const r = get().find(x => x.id === id);
    const items = r.history ?? [];
    openModal({
      title: `Lịch sử: ${r[dupKey] ?? r.id}`, variant: 'drawer',
      body: items.length
        ? h('ul', { class: 'plain-list' }, ...items.map(e => h('li', { class: 'list-row' }, h('span', { class: 'muted' }, e.time), h('span', { class: 'grow' }, e.text))))
        : h('p', { class: 'muted' }, 'Chưa có lịch sử.'),
      actions: [{ label: 'Đóng' }],
    });
  }

  // ---------- Xuất / Nhập CSV ----------
  function exportCsv() {
    const ids = table.getSelected();
    const rows = ids.length ? get().filter(r => ids.includes(r.id)) : table.getFiltered();
    downloadCsv(`${exportName}.csv`, fields.map(f => ({ label: f.label, value: r => r[f.key] })), rows);
    toast.show({ type: 'success', title: 'Đã xuất tệp CSV', message: `${rows.length} bản ghi` });
  }

  function openImport() {
    const input = h('input', { type: 'file', accept: '.csv,text/csv', 'aria-label': 'Chọn tệp CSV' });
    const preview = h('div', { class: 'stack' });
    let valid = [];

    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      const [head = [], ...body] = parseCsv((await file.text()).replace(/^\ufeff/, ''));
      const idx = fields.map(f => head.findIndex(x => norm(x) === norm(f.label)));
      const missing = fields.filter((f, i) => f.required && !f.def && idx[i] < 0);
      valid = [];
      if (missing.length) {
        preview.replaceChildren(h('p', { class: 'field__error', role: 'alert' }, `Thiếu cột bắt buộc: ${missing.map(f => f.label).join(', ')}. Tiêu đề cột phải trùng tên cột khi xuất tệp.`));
        return;
      }
      const seen = new Map(fields.filter(f => f.unique).map(f => [f.key, new Set(get().map(r => norm(r[f.key])))]));
      const results = body.filter(cells => cells.some(c => c.trim())).map(cells => {
        const data = {}, errs = [];
        fields.forEach((f, i) => {
          let v = idx[i] >= 0 ? (cells[idx[i]] ?? '').trim() : '';
          if (!v && f.def) v = f.def;
          const e = valueError(f, v);
          if (e) errs.push(e);
          else if (v && f.unique && seen.get(f.key).has(norm(v))) errs.push(`${f.label} "${v}" đã tồn tại`);
          data[f.key] = f.type === 'number' && v !== '' ? Number(v) : v;
        });
        if (!errs.length) fields.filter(f => f.unique).forEach(f => seen.get(f.key).add(norm(data[f.key])));
        return { data, errs };
      });
      valid = results.filter(r => !r.errs.length).map(r => r.data);
      preview.replaceChildren(
        h('p', {}, `${valid.length}/${results.length} dòng hợp lệ.`),
        h('div', { class: 'table-wrap', role: 'region', 'aria-label': 'B\u1ea3ng d\u1eef li\u1ec7u nh\u1eadp', tabindex: '0' }, h('table', { class: 'table' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '#'), h('th', { scope: 'col' }, fields[0].label), h('th', { scope: 'col' }, fields[1]?.label ?? ''), h('th', { scope: 'col' }, 'Kết quả'))),
          h('tbody', {}, ...results.slice(0, 50).map((r, i) => h('tr', {},
            h('td', {}, i + 1), h('td', {}, r.data[fields[0].key]), h('td', {}, fields[1] ? r.data[fields[1].key] : ''),
            h('td', {}, r.errs.length ? badge(r.errs.join('; '), 'danger') : badge('Hợp lệ', 'ok'))))))));
    });

    openModal({
      title: `Nhập ${noun} từ CSV`, variant: 'wide',
      body: h('div', { class: 'stack' },
        h('p', { class: 'muted' }, 'Chọn tệp CSV có dòng tiêu đề trùng tên cột (có thể dùng tệp vừa xuất). Dòng lỗi sẽ bị bỏ qua.'), input, preview),
      actions: [{ label: 'Huỷ' }, {
        label: 'Nhập dữ liệu', variant: 'primary', onClick: () => {
          if (!valid.length) { toast.show({ type: 'error', title: 'Không có dòng hợp lệ để nhập' }); return false; }
          let n = maxNum();
          const added = valid.map(d => ({ id: `${prefix}-${String(++n).padStart(3, '0')}`, ...d, history: [entry('Nhập từ tệp CSV')] }));
          set([...added, ...get()]);
          log(`Nhập ${noun} từ CSV`, `${added.length} bản ghi`);
          toast.show({ type: 'success', title: 'Đã nhập dữ liệu', message: `${added.length} bản ghi` });
          refresh({ resetPage: true });
        }
      }],
    });
  }

  // ---------- Phát hiện trùng lặp ----------
  function openDuplicates() {
    const body = h('div', { class: 'stack' });
    const paint = () => {
      const groups = new Map();
      get().forEach(r => { const k = norm(r[dupKey]); if (k) groups.set(k, [...(groups.get(k) ?? []), r]); });
      const dups = [...groups.values()].filter(g => g.length > 1);
      body.replaceChildren(...(dups.length
        ? [h('p', { class: 'muted' }, `Phát hiện ${dups.length} nhóm có tên giống nhau (không phân biệt hoa thường và dấu).`),
        ...dups.map(g => h('ul', { class: 'plain-list card' }, ...g.map(r => h('li', { class: 'list-row' },
          h('span', { class: 'grow' }, `${r[fields[0].key]} · ${r[dupKey]}`),
          button('Xoá', { size: 'sm', variant: 'danger', onClick: async () => { if (await remove([r.id])) paint(); } })))))]
        : [h('p', {}, 'Không phát hiện bản ghi trùng lặp.')]));
    };
    paint();
    openModal({ title: 'Kiểm tra trùng lặp', variant: 'wide', body, actions: [{ label: 'Đóng' }] });
  }

  // ---------- Bảng ----------
  function rowMenu(r) {
    const trigger = h('button', { class: 'btn btn--ghost btn--icon btn--sm', type: 'button', 'aria-label': `Thao tác cho ${r[dupKey] ?? r.id}` }, icon('more', 16));
    const item = (label, ic, fn, danger) => h('button', {
      class: `menu-item${danger ? ' menu-item--danger' : ''}`,
      type: 'button', role: 'menuitem', 'data-close': '', onclick: fn
    }, icon(ic, 16), label);
    return createDropdown({
      fixed: true, trigger, menu: h('div', { role: 'menu' },
        item('Chỉnh sửa', 'edit', () => openForm(r.id)),
        item('Lịch sử thay đổi', 'history', () => openHistory(r.id)),
        item('Xoá', 'trash', () => remove([r.id]), true))
    });
  }

  const columns = [
    ...listFields.map(f => ({
      key: f.key, label: f.label, sortable: true,
      render: f.key === 'status' ? r => badge(r.status, GOOD.includes(r.status) ? 'ok' : 'neutral') : null
    })),
    { key: 'actions', label: 'Thao tác', render: rowMenu },
  ];

  const count = h('strong', { 'aria-live': 'polite', 'aria-atomic': 'true' });
  const bulk = h('div', { class: 'bulkbar', role: 'region', 'aria-label': 'Thao tác hàng loạt', hidden: true }, count,
    button('Xoá', { size: 'sm', variant: 'danger', onClick: () => remove(table.getSelected()) }),
    button('Bỏ chọn', { size: 'sm', variant: 'ghost', onClick: () => table.clearSelection() }));

  const toolButtons = [
    tools.includes('dup') ? button('Kiểm tra trùng', { onClick: openDuplicates }) : null,
    tools.includes('import') ? button('Nhập CSV', { icon: 'upload', onClick: openImport }) : null,
    tools.includes('export') ? button('Xuất CSV', { icon: 'download', onClick: exportCsv }) : null,
    tools.includes('add') ? button(`Thêm ${noun}`, { variant: 'primary', icon: 'plus', onClick: () => openForm() }) : null,
  ];

  table = createDataTable({
    columns, rows: get(), pageSize, selectable: true,
    searchKeys: ['id', ...listFields.map(f => f.key)],
    onSelect: ids => { bulk.hidden = !ids.length; count.textContent = `Đã chọn ${ids.length}`; },
    toolbarExtra: [h('span', { style: 'flex:1' }), ...toolButtons],
  });

  return { el: h('div', {}, bulk, table.el), openForm };
}
