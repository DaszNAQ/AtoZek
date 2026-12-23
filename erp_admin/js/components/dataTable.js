import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { emptyState } from './ui.js';

// columns: [{ key, label, sortable, render(row) }]; mỗi dòng cần có `id`.
export function createDataTable({ columns, rows, pageSize = 10, searchKeys = [], selectable = false, toolbarExtra = [], onSelect, ariaLabel = 'B\u1ea3ng d\u1eef li\u1ec7u' }) {
  const s = { rows, q: '', sortKey: null, dir: 1, page: 1, selected: new Set() };
  const body = h('div');
  const search = h('input', {
    class: 'input', type: 'search', placeholder: 'Tìm kiếm…', 'aria-label': 'Tìm trong bảng',
    oninput: e => { s.q = e.target.value.trim().toLowerCase(); s.page = 1; render(); },
  });
  const el = h('div', { class: 'datatable' }, h('div', { class: 'table-toolbar' }, search, ...toolbarExtra), body);

  function filtered() {
    let list = s.rows.filter(r => !s.q || searchKeys.some(k => String(r[k]).toLowerCase().includes(s.q)));
    if (s.sortKey) {
      list = [...list].sort((a, b) =>
        String(a[s.sortKey]).localeCompare(String(b[s.sortKey]), 'vi', { numeric: true }) * s.dir);
    }
    return list;
  }

  function render() {
    const focusId = document.activeElement?.dataset?.fid;
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / pageSize));
    s.page = Math.min(s.page, pages);
    const start = (s.page - 1) * pageSize;
    const slice = list.slice(start, start + pageSize);
    const allOn = slice.length > 0 && slice.every(r => s.selected.has(r.id));
    const someOn = slice.some(r => s.selected.has(r.id));

    const head = h('tr', {},
      selectable ? h('th', { scope: 'col', style: 'width:44px' },
        h('input', { type: 'checkbox', checked: allOn, 'aria-label': 'Chọn tất cả dòng trong trang', 'data-fid': 'all',
          onchange: e => { slice.forEach(r => (e.target.checked ? s.selected.add(r.id) : s.selected.delete(r.id))); render(); } })) : null,
      columns.map(c => h('th', {
        scope: 'col',
        'aria-sort': s.sortKey === c.key ? (s.dir === 1 ? 'ascending' : 'descending') : null,
      }, c.sortable
        ? h('button', { class: 'th-sort', type: 'button', 'aria-label': `S\u1eafp x\u1ebfp theo ${c.label}`, 'data-fid': `sort-${c.key}`,
            onclick: () => { s.dir = s.sortKey === c.key ? -s.dir : 1; s.sortKey = c.key; render(); } },
            c.label, icon('sort', 14))
        : c.label)));
    const headerCheck = head.querySelector('input');
    if (headerCheck) headerCheck.indeterminate = someOn && !allOn;

    const trs = slice.map(r => h('tr', { class: s.selected.has(r.id) ? 'is-selected' : '' },
      selectable ? h('td', {}, h('input', { type: 'checkbox', checked: s.selected.has(r.id), 'aria-label': `Ch\u1ecdn ${r.name ?? r.fullName ?? r.id}`, 'data-fid': `row-${r.id}`,
        onchange: e => { e.target.checked ? s.selected.add(r.id) : s.selected.delete(r.id); render(); } })) : null,
      columns.map(c => h('td', {}, c.render ? c.render(r) : r[c.key]))));

    const table = list.length
      ? h('div', { class: 'table-wrap', role: 'region', 'aria-label': ariaLabel, tabindex: '0' }, h('table', { class: 'table' }, h('thead', {}, head), h('tbody', {}, trs)))
      : emptyState({ title: 'Không có dữ liệu', message: s.q ? 'Không có kết quả khớp với từ khoá.' : 'Chưa có bản ghi nào.' });

    const pager = h('div', { class: 'pagination' },
      h('span', { class: 'muted pagination__info' },
        list.length ? `${start + 1}–${start + slice.length} / ${list.length}` : '0 / 0'),
      h('button', { class: 'btn btn--sm', type: 'button', 'aria-label': 'Trang tr\u01b0\u1edbc', 'data-fid': 'prev', disabled: s.page <= 1, onclick: () => { s.page--; render(); } }, 'Trước'),
      h('span', { 'aria-live': 'polite', 'aria-atomic': 'true' }, `Trang ${s.page}/${pages}`),
      h('button', { class: 'btn btn--sm', type: 'button', 'aria-label': 'Trang sau', 'data-fid': 'next', disabled: s.page >= pages, onclick: () => { s.page++; render(); } }, 'Sau'));

    body.replaceChildren(table, pager);
    if (focusId) body.querySelector(`[data-fid="${focusId}"]`)?.focus();
    onSelect?.([...s.selected]);
  }

  render();
  return {
    el,
    // Giữ nguyên trang hiện tại, trừ khi truyền { resetPage: true } (ví dụ khi đổi bộ lọc)
    setRows(next, { resetPage = false } = {}) {
      s.rows = next;
      if (resetPage) s.page = 1;
      const ids = new Set(next.map(r => r.id));
      s.selected = new Set([...s.selected].filter(i => ids.has(i)));
      render();
    },
    clearSelection() { s.selected.clear(); render(); },
    getSelected: () => [...s.selected],
    getFiltered: () => filtered(),
  };
}
