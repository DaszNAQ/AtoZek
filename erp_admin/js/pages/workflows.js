import { h } from '../core/dom.js';
import { blocked } from '../components/guard.js';
import { icon } from '../core/icons.js';
import { pageHeader, button, badge, tabs, emptyState } from '../components/ui.js';
import { createDataTable } from '../components/dataTable.js';
import { createDropdown } from '../components/dropdown.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, selectField, checkboxGroup, validateAll } from '../components/form.js';
import { norm } from '../components/crud.js';
import { workflowsStore, rolesStore, usersStore, logAction, nowStamp } from '../data/stores.js';

const TYPE_LABEL = { start: 'Khởi tạo', approval: 'Phê duyệt', condition: 'Điều kiện', action: 'Hành động', end: 'Kết thúc' };
const FIELDS = [{ value: 'amount', label: 'Giá trị chứng từ (₫)' }, { value: 'dept', label: 'Phòng ban' }, { value: 'type', label: 'Loại chứng từ' }];
const OPS = ['>', '>=', '<', '='];
const MODES = [
  { value: 'single', label: 'Một người duyệt (tuần tự)' },
  { value: 'all', label: 'Song song: cần tất cả duyệt' },
  { value: 'any', label: 'Song song: một người duyệt là đủ' },
];
const STATUS = { draft: ['Bản nháp', 'neutral'], active: ['Đang hoạt động', 'ok'], disabled: ['Ngừng', 'warn'] };
const OBJECTS = ['Mua hàng', 'Bán hàng', 'Kho', 'Nhân sự', 'Tài chính', 'Hệ thống'];

const all = () => workflowsStore.get();
const approvers = () => [...rolesStore.get().map(r => ({ value: r.id, label: r.name })), { value: 'director', label: 'Giám đốc' }];
const apName = id => approvers().find(a => a.value === id)?.label ?? id;
const fieldLabel = v => FIELDS.find(f => f.value === v)?.label ?? v;
const entry = text => ({ ts: Date.now(), time: nowStamp(), text });
const idx = (nodes, id) => nodes.findIndex(n => n.id === id);
const uid = () => `n${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

// Các vấn đề cần xử lý trước khi kích hoạt
function problemsOf(w) {
  const out = [];
  if (!w.nodes.some(n => n.type === 'approval')) out.push('Quy trình cần ít nhất một bước phê duyệt.');
  w.nodes.forEach((n, i) => {
    if (n.type === 'approval') {
      if (n.approvers.some(a => !approvers().some(x => x.value === a))) out.push(`Bước "${n.label}" có vai trò đã bị xoá.`);
      if (!n.approvers.length) out.push(`Bước "${n.label}" chưa có người duyệt.`);
      else if (n.mode === 'single' && n.approvers.length !== 1) out.push(`Bước "${n.label}": chế độ một người duyệt chỉ chọn 1 vai trò.`);
      else if (n.mode !== 'single' && n.approvers.length < 2) out.push(`Bước "${n.label}": duyệt song song cần ít nhất 2 vai trò.`);
    }
    if (n.type === 'condition') {
      if (!String(n.value).trim()) out.push(`Điều kiện "${n.label}" chưa có giá trị.`);
      if (idx(w.nodes, n.falseTo) <= i) out.push(`Điều kiện "${n.label}": nhánh "Sai" phải trỏ tới bước phía sau.`);
    }
  });
  return out;
}

function summary(n, nodes) {
  if (n.type === 'approval') {
    const who = n.approvers.map(apName).join(n.mode === 'any' ? ' hoặc ' : ' + ') || 'Chưa chọn người duyệt';
    return who + (n.escalateHours ? ` · Leo thang sau ${n.escalateHours} giờ` : '');
  }
  if (n.type === 'condition') {
    const i = idx(nodes, n.falseTo);
    return `${fieldLabel(n.field)} ${n.op} ${n.value || '…'} · Sai → ${i >= 0 ? `Bước ${i + 1}: ${nodes[i].label}` : 'chưa chọn'}`;
  }
  return n.text || '';
}

export default {
  render() {
    const root = h('div', { class: 'stack' });
    let table = null;
    let draft = null, isNew = false, dirty = false, selId = null, hf = null;
    let flowBox, propsBox, flowStatus;

    const rowsOf = () => all().map(w => ({ ...w, steps: w.nodes.filter(n => n.type === 'approval').length, statusLabel: STATUS[w.status][0] }));
    const refresh = () => table?.setRows(rowsOf());

    // ================= DANH SÁCH =================
    function showList() {
      table = createDataTable({
        rows: rowsOf(), pageSize: 8, searchKeys: ['name', 'object', 'statusLabel'],
        columns: [
          { key: 'name', label: 'Quy trình', sortable: true, render: r => h('strong', {}, r.name) },
          { key: 'object', label: 'Đối tượng', sortable: true },
          { key: 'steps', label: 'Bước phê duyệt', sortable: true },
          { key: 'statusLabel', label: 'Trạng thái', sortable: true, render: r => badge(STATUS[r.status][0], STATUS[r.status][1]) },
          { key: 'updated', label: 'Cập nhật', sortable: true },
          { key: 'actions', label: 'Thao tác', render: rowMenu },
        ],
      });
      const historyTab = () => {
        const items = all().flatMap(w => (w.history ?? []).map(e => ({ ...e, wf: w.name }))).sort((a, b) => b.ts - a.ts).slice(0, 50);
        return items.length
          ? h('ul', { class: 'plain-list card' }, ...items.map(e => h('li', { class: 'list-row' }, h('span', { class: 'muted' }, e.time), h('span', { class: 'grow' }, `${e.wf}: ${e.text}`))))
          : emptyState({ title: 'Chưa có lịch sử', message: 'Mọi thay đổi quy trình sẽ được ghi lại ở đây.' });
      };
      root.replaceChildren(
        pageHeader({ title: 'Quản lý quy trình', description: 'Thiết kế quy trình phê duyệt: tuần tự, song song, có điều kiện, uỷ quyền và leo thang.',
          actions: [button('Tạo quy trình', { variant: 'primary', icon: 'plus', onClick: () => openDesigner(null) })] }),
        tabs([{ label: 'Danh sách quy trình', render: () => table.el }, { label: 'Lịch sử thay đổi', render: historyTab }]));
    }

    function rowMenu(w) {
      const trigger = h('button', { class: 'btn btn--ghost btn--icon btn--sm', type: 'button', 'aria-label': `Thao tác cho ${w.name}` }, icon('more', 16));
      const item = (label, ic, fn, danger) => h('button', { class: `menu-item${danger ? ' menu-item--danger' : ''}`,
        type: 'button', role: 'menuitem', 'data-close': '', onclick: fn }, icon(ic, 16), label);
      return createDropdown({ fixed: true, trigger, menu: h('div', { role: 'menu' },
        item('Thiết kế', 'edit', () => openDesigner(w.id)),
        item('Nhân bản', 'copy', () => duplicate(w)),
        w.status === 'active' ? item('Ngừng hoạt động', 'lock', () => setStatus(w, 'disabled')) : item('Kích hoạt', 'check', () => setStatus(w, 'active')),
        item('Lịch sử', 'history', () => openHistory(w)),
        item('Xoá', 'trash', () => removeWf(w), true)) });
    }

    function setStatus(w, status) {
      if (status === 'active') {
        const issues = problemsOf(w);
        if (issues.length) return blocked('Kích hoạt quy trình', w.name, issues[0], 'Chưa thể kích hoạt');  
      }
      workflowsStore.update(l => l.map(x => (x.id === w.id
        ? { ...x, status, updated: nowStamp(), history: [entry(status === 'active' ? 'Kích hoạt quy trình' : 'Ngừng quy trình'), ...(x.history ?? [])] } : x)));
      logAction(status === 'active' ? 'Kích hoạt quy trình' : 'Ngừng quy trình', w.name);
      toast.show({ type: 'success', title: status === 'active' ? 'Đã kích hoạt' : 'Đã ngừng', message: w.name });
      refresh();
    }

    function duplicate(w) {
      const copy = { ...structuredClone(w), id: `wf-${Date.now().toString(36)}`, name: `${w.name} (bản sao)`, status: 'draft', updated: nowStamp(), history: [entry(`Nhân bản từ "${w.name}"`)] };
      workflowsStore.update(l => [copy, ...l]);
      logAction('Nhân bản quy trình', w.name);
      toast.show({ type: 'success', title: 'Đã nhân bản quy trình', message: copy.name });
      refresh();
    }

    async function removeWf(w) {
      const ok = await confirmDialog({ title: 'Xoá quy trình', message: `Xoá quy trình "${w.name}"? Hành động này không thể hoàn tác.`, confirmLabel: 'Xoá', danger: true });
      if (!ok) return;
      workflowsStore.update(l => l.filter(x => x.id !== w.id));
      logAction('Xoá quy trình', w.name);
      toast.show({ type: 'success', title: 'Đã xoá quy trình' });
      refresh();
    }

    function openHistory(w) {
      const items = w.history ?? [];
      openModal({ title: `Lịch sử: ${w.name}`, variant: 'drawer',
        body: items.length ? h('ul', { class: 'plain-list' }, ...items.map(e => h('li', { class: 'list-row' }, h('span', { class: 'muted' }, e.time), h('span', { class: 'grow' }, e.text))))
          : h('p', { class: 'muted' }, 'Chưa có lịch sử.'),
        actions: [{ label: 'Đóng' }] });
    }

    // ================= TRÌNH THIẾT KẾ =================
    function openDesigner(id) {
      const w = id ? all().find(x => x.id === id) : null;
      isNew = !w;
      draft = w ? structuredClone(w) : {
        id: `wf-${Date.now().toString(36)}`, name: '', object: OBJECTS[0], status: 'draft', updated: '', history: [],
        nodes: [{ id: 'start', type: 'start', label: 'Bắt đầu', text: '' }, { id: 'end', type: 'end', label: 'Hoàn tất', text: '' }],
      };
      selId = null;
      dirty = false;

      hf = {
        name: textField({ label: 'Tên quy trình', value: draft.name, required: true,
          validate: v => (all().some(x => x.id !== draft.id && norm(x.name) === norm(v)) ? 'Tên quy trình đã tồn tại.' : '') }),
        object: selectField({ label: 'Áp dụng cho', options: OBJECTS, value: draft.object }),
        status: selectField({ label: 'Trạng thái', value: draft.status, options: Object.entries(STATUS).map(([value, [label]]) => ({ value, label })) }),
      };
      const header = h('div', { class: 'card' }, h('div', { class: 'form-grid' }, hf.name.el, hf.object.el, hf.status.el));
      ['input', 'change'].forEach(ev => header.addEventListener(ev, () => { dirty = true; }));

      flowBox = h('div', { class: 'card' });
      flowStatus = h('span', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
      propsBox = h('div', {});
      root.replaceChildren(
        pageHeader({ title: isNew ? 'Tạo quy trình' : 'Thiết kế quy trình', description: 'Chọn một bước trong sơ đồ để chỉnh sửa. Bước đầu và cuối cố định.',
          actions: [button('Quay lại', { onClick: back }), button('Lưu quy trình', { variant: 'primary', onClick: save })] }),
        header, h('div', { class: 'designer' }, flowBox, propsBox), flowStatus);
      paintFlow();
    }

    async function back() {
      if (dirty) {
        const ok = await confirmDialog({ title: 'Có thay đổi chưa lưu', message: 'Thoát và bỏ các thay đổi?', confirmLabel: 'Bỏ thay đổi' });
        if (!ok) return;
      }
      showList();
    }

    function save() {
      if (!validateAll([hf.name])) return;
      const status = hf.status.get();
      const issues = problemsOf(draft);
      if (status === 'active' && issues.length) return blocked('Kích hoạt quy trình', hf.name.get(), issues[0], 'Chưa thể kích hoạt');
      const w = { ...draft, name: hf.name.get(), object: hf.object.get(), status, updated: nowStamp(),
        history: [entry(isNew ? 'Tạo quy trình' : 'Cập nhật quy trình'), ...(draft.history ?? [])] };
      workflowsStore.update(l => (isNew ? [w, ...l] : l.map(x => (x.id === w.id ? w : x))));
      logAction(isNew ? 'Tạo quy trình' : 'Cập nhật quy trình', w.name);
      toast.show({ type: 'success', title: 'Đã lưu quy trình', message: issues.length ? `Còn ${issues.length} vấn đề cần xử lý trước khi kích hoạt.` : w.name });
      dirty = false;
      showList();
    }

    function addNode(type) {
      const base = { id: uid(), type };
      const n = type === 'approval'
        ? { ...base, label: 'Phê duyệt mới', approvers: [], mode: 'single', delegate: '', escalateHours: '', escalateTo: 'director' }
        : type === 'condition'
          ? { ...base, label: 'Kiểm tra điều kiện', field: 'amount', op: '>', value: '', falseTo: 'end' }
          : { ...base, label: 'Hành động mới', text: '' };
      draft.nodes.splice(draft.nodes.length - 1, 0, n);
      selId = n.id;
      dirty = true;
      paintFlow(true);
    }

    function move(i, d) {
      [draft.nodes[i], draft.nodes[i + d]] = [draft.nodes[i + d], draft.nodes[i]];
      if (flowStatus) flowStatus.textContent = `B\u01b0\u1edbc ${i + d + 1}: ${draft.nodes[i + d].label}`;
      dirty = true;
      paintFlow(true);
    }

    async function removeNode(n) {
      const ok = await confirmDialog({ title: 'Xoá bước', message: `Xoá bước "${n.label}"?`, confirmLabel: 'Xoá', danger: true });
      if (!ok) return;
      draft.nodes = draft.nodes.filter(x => x.id !== n.id);
      draft.nodes.forEach(x => { if (x.type === 'condition' && x.falseTo === n.id) x.falseTo = 'end'; });
      selId = null;
      dirty = true;
      paintFlow();
    }

    function paintFlow(focus) {
      const nodes = draft.nodes;
      const add = (type, label) => button(label, { size: 'sm', icon: 'plus', onClick: () => addNode(type) });
      const list = h('ol', { class: 'flow' }, ...nodes.map((n, i) => h('li', { class: 'flow__item' },
        h('button', { class: `flow-node flow-node--${n.type}`, type: 'button', 'data-nid': n.id, 'aria-pressed': String(n.id === selId),
          onclick: () => { selId = n.id; paintFlow(true); } },
          h('span', { class: 'flow-node__type' }, `Bước ${i + 1} · ${TYPE_LABEL[n.type]}`),
          h('strong', {}, n.label),
          h('span', { class: 'muted' }, summary(n, nodes))),
        i < nodes.length - 1
          ? h('div', { class: 'flow-link', 'aria-hidden': 'true' }, n.type === 'condition' ? h('span', { class: 'flow-link__label' }, 'Đúng') : null)
          : null)));
      flowBox.replaceChildren(
        h('div', { class: 'row' }, add('approval', 'Phê duyệt'), add('condition', 'Điều kiện'), add('action', 'Hành động')),
        list);
      propsBox.replaceChildren(propsView());
      if (focus && selId) flowBox.querySelector(`[data-nid="${selId}"]`)?.focus();
    }

    function propsView() {
      const n = draft.nodes.find(x => x.id === selId);
      if (!n) return h('div', { class: 'card' }, h('p', { class: 'muted' }, 'Chọn một bước trong sơ đồ để chỉnh sửa thuộc tính.'));
      const i = idx(draft.nodes, n.id);
      const movable = n.type !== 'start' && n.type !== 'end';
      const label = textField({ label: 'Tên bước', value: n.label, required: true });
      const fl = [label];
      let extra = [];
      let collect = () => ({});
      let customCheck = () => '';

      if (n.type === 'approval') {
        const who = checkboxGroup({ legend: 'Người duyệt (vai trò) *', options: approvers(), values: n.approvers });
        const mode = selectField({ label: 'Cách duyệt', options: MODES, value: n.mode });
        const deleg = selectField({ label: 'Người uỷ quyền khi vắng mặt', value: n.delegate || '',
          options: [{ value: '', label: 'Không uỷ quyền' }, ...usersStore.get().map(u => ({ value: u.id, label: u.name }))] });
        const hours = textField({ label: 'Leo thang sau (giờ)', type: 'number', value: n.escalateHours ?? '', placeholder: 'Để trống nếu không dùng',
          validate: v => (/^[1-9]\d*$/.test(v) ? '' : 'Nhập số giờ nguyên dương.') });
        const esc = selectField({ label: 'Leo thang đến', value: n.escalateTo || 'director', options: approvers() });
        fl.push(hours);
        extra = [who.el, mode.el, deleg.el, hours.el, esc.el];
        customCheck = () => {
          const a = who.get();
          if (!a.length) return 'Chọn ít nhất một người duyệt.';
          if (mode.get() === 'single' && a.length !== 1) return 'Chế độ một người duyệt chỉ chọn đúng 1 vai trò.';
          if (mode.get() !== 'single' && a.length < 2) return 'Duyệt song song cần chọn ít nhất 2 vai trò.';
          return '';
        };
        collect = () => ({ approvers: who.get(), mode: mode.get(), delegate: deleg.get(), escalateHours: hours.get(), escalateTo: esc.get() });
      } else if (n.type === 'condition') {
        const field = selectField({ label: 'Trường dữ liệu', options: FIELDS, value: n.field });
        const op = selectField({ label: 'Toán tử', options: OPS, value: n.op });
        const value = textField({ label: 'Giá trị', value: n.value, required: true,
          validate: v => (field.get() === 'amount' && !/^\d+$/.test(v) ? 'Nhập số nguyên (đơn vị đồng).' : '') });
        const after = draft.nodes.slice(i + 1);
        const target = selectField({ label: 'Nếu SAI, chuyển tới', value: after.some(x => x.id === n.falseTo) ? n.falseTo : 'end',
          options: after.map(x => ({ value: x.id, label: `Bước ${idx(draft.nodes, x.id) + 1}: ${x.label}` })) });
        fl.push(value);
        extra = [field.el, op.el, value.el, target.el];
        collect = () => ({ field: field.get(), op: op.get(), value: value.get(), falseTo: target.get() });
      } else {
        const text = textField({ label: n.type === 'start' ? 'Sự kiện kích hoạt' : 'Mô tả', value: n.text });
        extra = [text.el];
        collect = () => ({ text: text.get() });
      }

      const apply = () => {
        if (!validateAll(fl)) return;
        const msg = customCheck();
        if (msg) return toast.show({ type: 'error', title: msg });
        Object.assign(n, { label: label.get(), ...collect() });
        dirty = true;
        toast.show({ type: 'success', title: 'Đã áp dụng thay đổi cho bước' });
        paintFlow(true);
      };

      return h('div', { class: 'card' },
        h('h2', { class: 'card__title' }, `Thuộc tính · ${TYPE_LABEL[n.type]}`),
        label.el, ...extra,
        h('div', { class: 'row' },
          button('Áp dụng', { variant: 'primary', onClick: apply }),
          movable ? button('Lên', { size: 'sm', icon: 'up', disabled: i <= 1, onClick: () => move(i, -1) }) : null,
          movable ? button('Xuống', { size: 'sm', icon: 'down', disabled: i >= draft.nodes.length - 2, onClick: () => move(i, 1) }) : null,
          movable ? button('Xoá bước', { size: 'sm', icon: 'trash', variant: 'danger', onClick: () => removeNode(n) }) : null));
    }

    showList();
    return root;
  },
};
