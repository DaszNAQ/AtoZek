import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { pageHeader, button, badge, avatar, kpiCard, tabs, emptyState } from '../components/ui.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, selectField, checkboxGroup, validateAll } from '../components/form.js';
import { createCrud, norm } from '../components/crud.js';
import { orgStore, positionsStore, centersStore, usersStore, logAction } from '../data/stores.js';
import { STATUS_OPTIONS } from '../data/mock-system.js';
import { renameOrgRef, dropOrgRef } from '../data/relations.js';

const TYPE = { company: 'Công ty', branch: 'Chi nhánh', bu: 'Đơn vị kinh doanh', department: 'Phòng ban' };
const TYPE_ICON = { company: 'building', branch: 'building', bu: 'modules', department: 'users' };
const CHILD = { company: ['branch', 'bu', 'department'], branch: ['department'], bu: ['department'], department: ['department'] };
const STATUS_FIELD = { key: 'status', label: 'Trạng thái', type: 'select', options: STATUS_OPTIONS, required: true, def: STATUS_OPTIONS[0] };

export default {
  render() {
    const nodes = () => orgStore.get();
    const node = id => nodes().find(n => n.id === id);
    const kids = id => nodes().filter(n => n.parent === id);
    const descendants = id => kids(id).flatMap(k => [k, ...descendants(k.id)]);
    const rootNode = () => nodes().find(n => !n.parent);
    const deptNames = id => [node(id), ...descendants(id)].filter(n => n.type === 'department').map(n => n.name);
    const staffOf = id => usersStore.get().filter(u => deptNames(id).includes(u.dept));
    const centerLabel = code => { const c = centersStore.get().find(x => x.code === code); return c ? `${c.code} · ${c.name}` : '—'; };

    let selId = rootNode().id;
    const expanded = new Set(nodes().filter(n => kids(n.id).length).map(n => n.id));
    const kpiBox = h('div', { class: 'grid-kpi' });

    function paintKpis() {
      const depts = nodes().filter(n => n.type === 'department');
      const names = new Set(depts.map(n => n.name));
      const users = usersStore.get();
      kpiBox.replaceChildren(
        kpiCard({ label: 'Đơn vị tổ chức', value: nodes().length, hint: 'Công ty, chi nhánh, khối, phòng ban' }),
        kpiCard({ label: 'Chi nhánh', value: nodes().filter(n => n.type === 'branch').length }),
        kpiCard({ label: 'Phòng ban', value: depts.length }),
        kpiCard({ label: 'Nhân sự', value: users.length, hint: `${users.filter(u => !names.has(u.dept)).length} người chưa thuộc phòng ban nào` }));
    }

    // ---------- Tab 1: Cơ cấu tổ chức ----------
    function structureTab() {
      const treeBox = h('div');
      const detailBox = h('div', { class: 'stack' });

      function buildItem(n) {
        const ks = kids(n.id);
        const open = expanded.has(n.id);
        return h('li', {},
          h('div', { class: 'tree-row' },
            ks.length
              ? h('button', { class: 'tree-toggle', type: 'button', 'data-tid': `t-${n.id}`, 'aria-expanded': String(open),
                  'aria-label': `${open ? 'Thu gọn' : 'Mở rộng'} ${n.name}`,
                  onclick: () => { if (open) expanded.delete(n.id); else expanded.add(n.id); paint(`[data-tid="t-${n.id}"]`); } }, icon('chevron', 14))
              : h('span', { class: 'tree-spacer' }),
            h('button', { class: 'tree-node', type: 'button', 'data-tid': `n-${n.id}`, 'aria-current': String(n.id === selId),
              onclick: () => { selId = n.id; paint(`[data-tid="n-${n.id}"]`); } },
              icon(TYPE_ICON[n.type], 16), n.name, h('span', { class: 'muted', title: 'Số nhân sự' }, staffOf(n.id).length))),
          ks.length && open ? h('ul', { class: 'tree' }, ...ks.map(buildItem)) : null);
      }

      function detailCard() {
        const n = node(selId);
        const parent = n.parent ? node(n.parent) : null;
        const head = usersStore.get().find(u => u.id === n.head);
        const staff = staffOf(n.id);
        const pairs = [['Loại', TYPE[n.type]], ['Mã đơn vị', n.code], ['Trực thuộc', parent?.name ?? '—'], ['Người đứng đầu', head?.name ?? 'Chưa chỉ định'],
          ['Trung tâm chi phí', centerLabel(n.costCenter)], ['Trung tâm lợi nhuận', centerLabel(n.profitCenter)],
          ['Đơn vị trực thuộc', kids(n.id).length], ['Nhân sự', staff.length]];
        return h('div', { class: 'card' },
          h('div', { class: 'page-header', style: 'margin-bottom:var(--sp-4)' },
            h('div', {}, h('h2', { style: 'margin:0' }, n.name), h('p', { class: 'muted', style: 'margin:4px 0 0' }, `${TYPE[n.type]} · ${n.code}`)),
            h('div', { class: 'page-header__actions' },
              button('Thêm đơn vị con', { size: 'sm', icon: 'plus', variant: 'primary', onClick: () => openNodeForm({ parentId: n.id }) }),
              button('Sửa', { size: 'sm', icon: 'edit', onClick: () => openNodeForm({ id: n.id }) }),
              n.parent ? button('Xoá', { size: 'sm', icon: 'trash', variant: 'danger', onClick: removeNode }) : null)),
          h('dl', { class: 'def-list' }, ...pairs.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
          h('div', { class: 'row', style: 'margin:var(--sp-5) 0 var(--sp-2)' },
            h('h3', { class: 'card__title', style: 'margin:0;flex:1' }, `Nhân sự (${staff.length})`),
            n.type === 'department' ? button('Gán nhân viên', { size: 'sm', icon: 'users', onClick: openAssign }) : null),
          staff.length
            ? h('ul', { class: 'plain-list' }, ...staff.map(u => h('li', { class: 'list-row' }, avatar(u.name), h('span', { class: 'grow' }, u.name), h('span', { class: 'muted' }, `${u.position} · ${u.dept}`))))
            : emptyState({ title: 'Chưa có nhân sự', message: 'Dùng "Gán nhân viên" ở phòng ban để thêm.' }));
      }

      function paint(focusSel) {
        treeBox.replaceChildren(h('ul', { class: 'tree tree--root' }, buildItem(rootNode())));
        detailBox.replaceChildren(detailCard());
        paintKpis();
        if (focusSel) treeBox.querySelector(focusSel)?.focus();
      }

      function openNodeForm({ parentId, id }) {
        const cur = id ? node(id) : null;
        const parent = cur ? (cur.parent ? node(cur.parent) : null) : node(parentId);
        const types = cur ? [cur.type] : CHILD[parent.type];
        const taken = key => v => (nodes().some(n => n.id !== id && norm(n[key]) === norm(v)) ? 'Đã tồn tại.' : '');
        const type = selectField({ label: 'Loại đơn vị', options: types.map(t => ({ value: t, label: TYPE[t] })), value: types[0] });
        const name = textField({ label: 'Tên đơn vị', value: cur?.name, required: true, validate: taken('name') });
        const code = textField({ label: 'Mã đơn vị', value: cur?.code, required: true, validate: taken('code') });
        const head = selectField({ label: 'Người đứng đầu', value: cur?.head ?? '',
          options: [{ value: '', label: 'Chưa chỉ định' }, ...usersStore.get().map(u => ({ value: u.id, label: u.name }))] });
        const centerOpts = kind => [{ value: '', label: 'Không' },
          ...centersStore.get().filter(c => c.kind === kind && c.status === 'Hoạt động').map(c => ({ value: c.code, label: `${c.code} · ${c.name}` }))];
        const cc = selectField({ label: 'Trung tâm chi phí', value: cur?.costCenter ?? '', options: centerOpts('Chi phí') });
        const pc = selectField({ label: 'Trung tâm lợi nhuận', value: cur?.profitCenter ?? '', options: centerOpts('Lợi nhuận') });

        // Chuyển sang cấp cha khác: chỉ cho phép cấp cha hợp lệ và không tạo vòng lặp
        const blocked = cur ? new Set([cur.id, ...descendants(cur.id).map(d => d.id)]) : new Set();
        const parentOpts = cur?.parent
          ? nodes().filter(p => !blocked.has(p.id) && CHILD[p.type].includes(cur.type)).map(p => ({ value: p.id, label: `${p.name} (${TYPE[p.type]})` }))
          : [];
        const parentSel = parentOpts.length > 1 ? selectField({ label: 'Trực thuộc', options: parentOpts, value: cur.parent }) : null;

        openModal({
          title: cur ? 'Chỉnh sửa đơn vị' : `Thêm đơn vị con của "${parent.name}"`, variant: 'wide',
          body: h('div', { class: 'form-grid' }, type.el, name.el, code.el, parentSel?.el, head.el, cc.el, pc.el),
          actions: [{ label: 'Huỷ' }, { label: 'Lưu', variant: 'primary', onClick: () => {
            if (!validateAll([name, code])) return false;
            const data = { name: name.get(), code: code.get(), head: head.get(), costCenter: cc.get(), profitCenter: pc.get() };
            if (cur) {
              const newParent = parentSel?.get() ?? cur.parent;
              orgStore.update(l => l.map(n => (n.id === id ? { ...n, ...data, parent: newParent } : n)));
              if (cur.name !== data.name) renameOrgRef(cur.type, cur.name, data.name);
              if (newParent !== cur.parent) expanded.add(newParent);
              logAction(newParent !== cur.parent ? 'Chuyển đơn vị tổ chức' : 'Cập nhật đơn vị tổ chức', data.name);
            } else {
              const newId = `org-${Date.now().toString(36)}`;
              orgStore.update(l => [...l, { id: newId, parent: parent.id, type: type.get(), ...data }]);
              expanded.add(parent.id);
              selId = newId;
              logAction('Tạo đơn vị tổ chức', data.name);
            }
            toast.show({ type: 'success', title: cur ? 'Đã cập nhật đơn vị' : 'Đã thêm đơn vị', message: data.name });
            paint();
          } }],
        });
      }

      async function removeNode() {
        const n = node(selId);
        if (kids(n.id).length) return toast.show({ type: 'error', title: 'Không thể xoá', message: 'Hãy xoá hoặc chuyển các đơn vị trực thuộc trước.' });
        if (n.type === 'department' && staffOf(n.id).length) return toast.show({ type: 'error', title: 'Không thể xoá', message: 'Phòng ban còn nhân viên. Hãy chuyển họ sang phòng ban khác trước.' });
        const ok = await confirmDialog({ title: 'Xoá đơn vị', message: `Xoá "${n.name}"?`, confirmLabel: 'Xoá', danger: true });
        if (!ok) return;
        orgStore.update(l => l.filter(x => x.id !== n.id));
        dropOrgRef(n.type, n.name);
        logAction('Xoá đơn vị tổ chức', n.name);
        selId = n.parent;
        toast.show({ type: 'success', title: 'Đã xoá đơn vị' });
        paint();
      }

      function openAssign() {
        const n = node(selId);
        const others = usersStore.get().filter(u => u.dept !== n.name);
        if (!others.length) return toast.show({ title: 'Tất cả nhân viên đã thuộc phòng ban này' });
        const group = checkboxGroup({ legend: 'Chọn nhân viên chuyển về phòng ban này',
          options: others.map(u => ({ value: u.id, label: `${u.name} · ${u.dept || 'chưa có phòng ban'}` })) });
        openModal({
          title: `Gán nhân viên vào "${n.name}"`, variant: 'wide', body: group.el,
          actions: [{ label: 'Huỷ' }, { label: 'Gán', variant: 'primary', onClick: () => {
            const ids = group.get();
            if (!ids.length) { toast.show({ type: 'error', title: 'Chưa chọn nhân viên' }); return false; }
            usersStore.update(l => l.map(u => (ids.includes(u.id) ? { ...u, dept: n.name } : u)));
            logAction('Gán nhân viên vào phòng ban', n.name);
            toast.show({ type: 'success', title: 'Đã gán nhân viên', message: `${ids.length} người → ${n.name}` });
            paint();
          } }],
        });
      }

      paint();
      return h('div', { class: 'split' }, h('div', { class: 'card' }, h('h2', { class: 'card__title' }, 'Sơ đồ tổ chức'), treeBox), detailBox);
    }

    // ---------- Tab 2, 3: dùng CRUD chung ----------
        const positionsTab = () => createCrud({
      noun: 'chức vụ', prefix: 'CV', exportName: 'chuc-vu', pageSize: 8, tools: ['add', 'export'],
      get: () => positionsStore.get(), set: rows => positionsStore.set(rows),
      canRemove: r => {
        const n = usersStore.get().filter(u => u.position === r.name).length;
        return n ? `Đang có ${n} người dùng giữ chức vụ này.` : '';
      },
      afterSave: (prev, next) => {
        if (prev.name !== next.name) usersStore.update(l => l.map(u => (u.position === prev.name ? { ...u, position: next.name } : u)));
      },
      fields: [
        { key: 'name', label: 'Tên chức vụ', required: true, unique: true },
        { key: 'level', label: 'Cấp bậc', type: 'select', options: ['Lãnh đạo', 'Quản lý', 'Chuyên viên', 'Nhân viên'], required: true, def: 'Nhân viên' },
        STATUS_FIELD,
      ],
    }).el;

    const centersTab = () => createCrud({
      noun: 'trung tâm', prefix: 'TT', exportName: 'trung-tam', pageSize: 8, tools: ['add', 'export'],
      get: () => centersStore.get(), set: rows => centersStore.set(rows),
      canRemove: r => {
        const n = orgStore.get().filter(o => o.costCenter === r.code || o.profitCenter === r.code).length;
        return n ? `Đang được gán cho ${n} đơn vị tổ chức.` : '';
      },
      afterSave: (prev, next) => {
        if (prev.code !== next.code) {
          orgStore.update(l => l.map(o => ({
            ...o,
            costCenter: o.costCenter === prev.code ? next.code : o.costCenter,
            profitCenter: o.profitCenter === prev.code ? next.code : o.profitCenter,
          })));
        }
      },
      fields: [
        { key: 'code', label: 'Mã', required: true, unique: true },
        { key: 'name', label: 'Tên trung tâm', required: true },
        { key: 'kind', label: 'Loại', type: 'select', options: ['Chi phí', 'Lợi nhuận'], required: true, def: 'Chi phí' },
        { key: 'owner', label: 'Người phụ trách' },
        STATUS_FIELD,
      ],
    }).el;
    
    paintKpis();
    return h('div', { class: 'stack' },
      pageHeader({ title: 'Quản lý tổ chức', description: 'Cơ cấu công ty, chi nhánh, phòng ban, chức vụ và trung tâm chi phí / lợi nhuận.' }),
      kpiBox,
      tabs([
        { label: 'Cơ cấu tổ chức', render: structureTab },
        { label: 'Chức vụ', render: positionsTab },
        { label: 'Trung tâm chi phí & lợi nhuận', render: centersTab },
      ]));
  },
};