import { h } from '../core/dom.js';
import { blocked } from '../components/guard.js';
import { icon } from '../core/icons.js';
import { pageHeader, button, badge, avatar, tabs, emptyState } from '../components/ui.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, selectField, checkboxGroup, validateAll } from '../components/form.js';
import { usersStore, rolesStore, workflowsStore, modulesStore, logAction } from '../data/stores.js';
import { deptNames, branchNames } from '../data/relations.js';
import { inheritedPerms, wouldCycle, MODULE_OF } from '../core/permissions.js';
import { ACTIONS, ALL_FUNCS, PERMISSION_TREE, SCOPES } from '../data/mock.js';

const toMap = perms => new Map(Object.entries(perms).map(([k, v]) => [k, new Set(v)]));
const fromMap = m => Object.fromEntries([...m].filter(([, s]) => s.size).map(([k, s]) => [k, [...s]]));
const norm = m => JSON.stringify([...m.keys()].sort().map(k => [k, [...m.get(k)].sort()]).filter(([, a]) => a.length));
const newId = () => `role-${Date.now().toString(36)}`;
const modOff = id => modulesStore.get().find(x => x.id === MODULE_OF[id])?.enabled === false;

export default {
  render() {
    let selectedId = rolesStore.get()[0].id;
    let draft;
    let dirty = false;
    const role = () => rolesStore.get().find(r => r.id === selectedId);
    const members = r => usersStore.get().filter(u => u.roles.includes(r.id));
    const loadDraft = () => { draft = toMap(role().perms); dirty = false; };

    const listEl = h('div', { class: 'role-list' });
    const detail = h('div', { class: 'stack' });

    // ---------- Danh sách vai trò ----------
    function renderList() {
      listEl.replaceChildren(...rolesStore.get().map(r => h('button', {
        class: 'role-item', type: 'button', 'aria-current': String(r.id === selectedId), onclick: () => select(r.id) },
        h('span', { class: 'strong' }, r.name),
        h('span', { class: 'muted' }, `${members(r).length} người dùng${r.system ? ' · Hệ thống' : ''}`))));
    }

    async function select(id) {
      if (id === selectedId) return;
      if (dirty) {
        const ok = await confirmDialog({ title: 'Có thay đổi chưa lưu', message: 'Bỏ các thay đổi phân quyền và chuyển sang vai trò khác?', confirmLabel: 'Bỏ thay đổi' });
        if (!ok) return;
      }
      selectedId = id;
      loadDraft();
      renderList();
      renderDetail();
    }

    // ---------- Tạo / sửa / nhân bản / xoá ----------
        function openRoleForm(editing) {
      const cur = editing ? role() : null;
      const name = textField({ label: 'Tên vai trò', value: cur?.name, required: true,
        validate: v => (rolesStore.get().some(r => r.name.toLowerCase() === v.toLowerCase() && r.id !== cur?.id) ? 'Tên vai trò đã tồn tại.' : '') });
      const desc = textField({ label: 'Mô tả', value: cur?.desc });
      const parents = checkboxGroup({ legend: 'Kế thừa quyền từ vai trò', values: cur?.inherits ?? [],
        options: rolesStore.get().filter(r => r.id !== cur?.id).map(r => ({ value: r.id, label: r.name })) });
      openModal({
        title: cur ? 'Chỉnh sửa vai trò' : 'Tạo vai trò', variant: 'wide', body: h('div', {}, name.el, desc.el, parents.el),
        actions: [{ label: 'Huỷ' }, { label: 'Lưu', variant: 'primary', onClick: () => {
          if (!validateAll([name])) return false;
          const inherits = parents.get();
          if (cur && wouldCycle(cur.id, inherits, rolesStore.get())) {
            toast.show({ type: 'error', title: 'Kế thừa tạo vòng lặp', message: 'Một vai trò không thể kế thừa ngược lại chính nó.' });
            return false;
          }
          if (cur) {
            rolesStore.update(l => l.map(r => (r.id === cur.id ? { ...r, name: name.get(), desc: desc.get(), inherits } : r)));
            logAction('Cập nhật vai trò', name.get());
          } else {
            const id = newId();
            rolesStore.update(l => [...l, { id, name: name.get(), desc: desc.get(), inherits, system: false, perms: {}, scope: { level: 'company', departments: [], branches: [] } }]);
            logAction('Tạo vai trò', name.get());
            selectedId = id; loadDraft();
          }
          toast.show({ type: 'success', title: cur ? 'Đã cập nhật vai trò' : 'Đã tạo vai trò' });
          renderList(); renderDetail();
        } }],
      });
    }

    function duplicate() {
      const r = role();
      const id = newId();
      rolesStore.update(l => [...l, { ...structuredClone(r), id, name: `${r.name} (bản sao)`, system: false }]);
      logAction('Nhân bản vai trò', r.name);
      toast.show({ type: 'success', title: 'Đã nhân bản vai trò', message: `${r.name} (bản sao)` });
      selectedId = id; loadDraft(); renderList(); renderDetail();
    }

    async function removeRole() {
      const r = role();
      if (r.system) return blocked('Xoá vai trò', r.name, 'Vai trò hệ thống không thể xoá.', 'Không thể xoá vai trò hệ thống');
      const n = members(r).length;
      if (n) return blocked('Xoá vai trò', r.name, `Gỡ vai trò khỏi ${n} người dùng trước khi xoá.`, 'Vai trò đang được sử dụng');
      const kids = rolesStore.get().filter(x => (x.inherits ?? []).includes(r.id));
      if (kids.length) return blocked('Xoá vai trò', r.name, `Bỏ kế thừa ở: ${kids.map(x => x.name).join(', ')}.`, 'Vai trò đang được kế thừa');
      const wfs = workflowsStore.get().filter(w => w.nodes.some(x => x.type === 'approval' && x.approvers.includes(r.id)));
      if (wfs.length) return blocked('Xoá vai trò', r.name, wfs.map(w => w.name).join(', '), 'Vai trò đang dùng trong quy trình');
      const ok = await confirmDialog({ title: 'Xoá vai trò', message: `Xoá vai trò "${r.name}"?`, confirmLabel: 'Xoá', danger: true });
      if (!ok) return;
      rolesStore.update(l => l.filter(x => x.id !== r.id));
      logAction('Xoá vai trò', r.name);
      toast.show({ type: 'success', title: 'Đã xoá vai trò' });
      selectedId = rolesStore.get()[0].id; loadDraft(); renderList(); renderDetail();
    }

    function assignUsers() {
      const r = role();
      const group = checkboxGroup({ legend: 'Chọn người dùng', values: members(r).map(u => u.id),
        options: usersStore.get().map(u => ({ value: u.id, label: `${u.name} · ${u.dept}` })) });
      openModal({
        title: `Gán người dùng cho "${r.name}"`, variant: 'wide', body: group.el,
        actions: [{ label: 'Huỷ' }, { label: 'Lưu', variant: 'primary', onClick: () => {
          const chosen = group.get();
          usersStore.update(l => l.map(u => {
            const has = chosen.includes(u.id);
            const roles = has ? [...new Set([...u.roles, r.id])] : u.roles.filter(x => x !== r.id);
            return { ...u, roles };
          }));
          logAction('Gán người dùng cho vai trò', r.name);
          toast.show({ type: 'success', title: 'Đã cập nhật người dùng của vai trò' });
          renderList(); renderDetail();
        } }],
      });
    }

    // ---------- Tab: Tổng quan ----------
    function overviewTab() {
      const r = role();
      const users = members(r);
      const granted = Object.values(r.perms).reduce((c, a) => c + a.length, 0);
      return h('div', { class: 'stack' },
        h('p', {}, r.desc || 'Chưa có mô tả.'),
        r.inherits?.length ? h('p', { class: 'muted' }, `Kế thừa từ: ${r.inherits.map(i => rolesStore.get().find(x => x.id === i)?.name ?? i).join(', ')}`) : null,
        h('div', { class: 'row' }, badge(r.system ? 'Vai trò hệ thống' : 'Vai trò tuỳ chỉnh', r.system ? 'info' : 'neutral'),
          badge(`${users.length} người dùng`, 'neutral'), badge(`${granted} quyền được cấp`, 'neutral')),
        h('div', {}, button('Gán người dùng', { icon: 'users', onClick: assignUsers })),
        users.length
          ? h('ul', { class: 'plain-list' }, ...users.map(u => h('li', { class: 'list-row' }, avatar(u.name), h('span', { class: 'grow' }, u.name), h('span', { class: 'muted' }, u.dept))))
          : emptyState({ title: 'Chưa có người dùng', message: 'Dùng nút "Gán người dùng" để thêm.' }));
    }

    // ---------- Tab: Ma trận quyền ----------
    function matrixTab() {
      const locked = role().id === 'super-admin';
      const inh = inheritedPerms(role(), rolesStore.get());
      const expanded = new Set([PERMISSION_TREE[0].id]);
      const container = h('div', { class: 'stack tight' });
      let updaters = [];

      const has = (fid, a) => draft.get(fid)?.has(a) ?? false;
      const setAct = (fid, a, on) => {
        let set = draft.get(fid);
        if (!set) { set = new Set(); draft.set(fid, set); }
        if (on) set.add(a); else set.delete(a);
      };
      const countFor = ids => ids.reduce((c, i) => c + new Set([...(draft.get(i) ?? []), ...(inh.get(i) ?? [])]).size, 0);

      const saveBtn = button('Lưu thay đổi', { variant: 'primary', onClick: save });
      const resetBtn = button('Đặt lại', { onClick: () => { loadDraft(); paint(); sync(); } });
      const note = h('span', { class: 'muted', 'aria-live': 'polite' });

      function sync() {
        dirty = norm(draft) !== norm(toMap(role().perms));
        saveBtn.disabled = !dirty || locked;
        resetBtn.disabled = !dirty;
        note.textContent = dirty ? 'Có thay đổi chưa lưu' : '';
        updaters.forEach(u => u());
      }

      function save() {
        rolesStore.update(l => l.map(r => (r.id === selectedId ? { ...r, perms: fromMap(draft) } : r)));
        logAction('Cập nhật phân quyền', role().name);
        toast.show({ type: 'success', title: 'Đã lưu phân quyền', message: role().name });
        sync(); renderList();
      }

      function allBox(ids, label) {
        const cb = h('input', { type: 'checkbox', 'aria-label': label, disabled: locked,
          onchange: () => { ids.forEach(i => ACTIONS.forEach(a => setAct(i, a.id, cb.checked))); sync(); } });
        updaters.push(() => {
          const total = ids.length * ACTIONS.length, n = countFor(ids);
          cb.checked = n === total; cb.indeterminate = n > 0 && n < total;
        });
        return cb;
      }

      function cell(fn, a) {
        const inherited = inh.get(fn.id)?.has(a.id) ?? false;
        const cb = h('input', { type: 'checkbox', 'aria-label': `${fn.name}: ${a.label}${inherited ? ' (kế thừa)' : ''}`,
          title: inherited ? 'Kế thừa từ vai trò cha' : null, disabled: locked || inherited,
          onchange: () => { setAct(fn.id, a.id, cb.checked); sync(); } });
        updaters.push(() => { cb.checked = inherited || has(fn.id, a.id); });
        return cb;
      }

      function table(m) {
        return h('div', { class: 'table-wrap', role: 'region', 'aria-label': 'B\u1ea3ng ma tr\u1eadn quy\u1ec1n', tabindex: '0' }, h('table', { class: 'table perm-table' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Chức năng'),
            ...ACTIONS.map(a => h('th', { scope: 'col', class: 'c' }, a.label)), h('th', { scope: 'col', class: 'c' }, 'Tất cả'))),
          h('tbody', {}, ...m.subs.flatMap(sb => {
            const subIds = sb.menus.flatMap(mn => mn.funcs.map(x => x.id));
            return [
              h('tr', { class: 'perm-sub' }, h('th', { scope: 'rowgroup', colspan: ACTIONS.length + 1 }, sb.name),
                h('td', { class: 'c' }, allBox(subIds, `Chọn tất cả ${sb.name}`))),
              ...sb.menus.flatMap(mn => mn.funcs.map(fn => h('tr', {},
                h('th', { scope: 'row' }, h('span', { class: 'muted' }, `${mn.name} › `), fn.name),
                ...ACTIONS.map(a => h('td', { class: 'c' }, cell(fn, a))),
                h('td', { class: 'c' }, allBox([fn.id], `Chọn tất cả quyền của ${fn.name}`))))),
            ];
          }))));
      }

      function paint() {
        updaters = [];
        container.replaceChildren(...PERMISSION_TREE.map(m => {
          const open = expanded.has(m.id);
          const ids = ALL_FUNCS.filter(x => x.moduleId === m.id).map(x => x.id);
          const countEl = h('span', { class: 'muted' });
          updaters.push(() => { countEl.textContent = `${countFor(ids)}/${ids.length * ACTIONS.length} quyền`; });
          return h('section', { class: 'perm-module' },
            h('div', { class: 'perm-head' },
              h('button', { class: 'perm-toggle', type: 'button', 'aria-expanded': String(open),
                onclick: () => { if (open) expanded.delete(m.id); else expanded.add(m.id); paint(); sync(); } },
                icon('chevron', 16), h('strong', {}, m.name), modOff(m.id) ? badge('Phân hệ đang tắt', 'warn') : null),
              countEl,
              h('label', { class: 'perm-all' }, allBox(ids, `Chọn tất cả quyền của ${m.name}`), 'Tất cả')),
            open ? table(m) : null);
        }));
      }

      function setAll(on) {
        ALL_FUNCS.forEach(x => ACTIONS.forEach(a => setAct(x.id, a.id, on)));
        sync();
      }

      function copyFrom() {
        const others = rolesStore.get().filter(r => r.id !== selectedId);
        const src = selectField({ label: 'Sao chép quyền từ vai trò', options: others.map(r => ({ value: r.id, label: r.name })), value: others[0].id });
        openModal({
          title: 'Sao chép phân quyền', body: src.el,
          actions: [{ label: 'Huỷ' }, { label: 'Sao chép', variant: 'primary', onClick: () => {
            draft = toMap(rolesStore.get().find(r => r.id === src.get()).perms);
            paint(); sync();
            toast.show({ title: 'Đã sao chép', message: 'Nhấn "Lưu thay đổi" để áp dụng.' });
          } }],
        });
      }

      paint();
      sync();
      return h('div', { class: 'stack tight' },
        locked ? h('p', { class: 'muted' }, 'Super Admin luôn có toàn quyền và không thể chỉnh sửa.') : null,
        h('div', { class: 'row' },
          button('Chọn tất cả', { size: 'sm', onClick: () => setAll(true), disabled: locked }),
          button('Bỏ chọn tất cả', { size: 'sm', onClick: () => setAll(false), disabled: locked }),
          button('Sao chép quyền', { size: 'sm', icon: 'copy', onClick: copyFrom, disabled: locked }),
          h('span', { style: 'flex:1' }), note, resetBtn, saveBtn),
        container);
    }

    // ---------- Tab: Phạm vi dữ liệu ----------
    function scopeTab() {
      const r = role();
      const level = selectField({ label: 'Phạm vi dữ liệu', value: r.scope.level, options: SCOPES.map(s => ({ value: s.id, label: s.label })) });
      const branches = checkboxGroup({ legend: 'Giới hạn theo chi nhánh', options: branchNames(), values: r.scope.branches });
      const depts = checkboxGroup({ legend: 'Giới hạn theo phòng ban', options: deptNames(), values: r.scope.departments });
      return h('div', { class: 'stack tight' }, level.el, branches.el, depts.el,
        h('div', {}, button('Lưu phạm vi', { variant: 'primary', onClick: () => {
          rolesStore.update(l => l.map(x => (x.id === r.id ? { ...x, scope: { level: level.get(), branches: branches.get(), departments: depts.get() } } : x)));
          logAction('Cập nhật phạm vi dữ liệu', r.name);
          toast.show({ type: 'success', title: 'Đã lưu phạm vi dữ liệu' });
        } })));
    }

    // ---------- Khung chi tiết ----------
    function renderDetail() {
      const r = role();
      detail.replaceChildren(
        h('div', { class: 'card' },
          h('div', { class: 'page-header', style: 'margin-bottom:var(--sp-4)' },
            h('div', {}, h('h2', { style: 'margin:0' }, r.name), h('p', { class: 'muted', style: 'margin:4px 0 0' }, r.desc)),
            h('div', { class: 'page-header__actions' },
              button('Sửa', { size: 'sm', icon: 'edit', onClick: () => openRoleForm(true) }),
              button('Nhân bản', { size: 'sm', icon: 'copy', onClick: duplicate }),
              button('Xoá', { size: 'sm', variant: 'danger', icon: 'trash', onClick: removeRole }))),
          tabs([
            { label: 'Tổng quan', render: overviewTab },
            { label: 'Ma trận quyền', render: matrixTab },
            { label: 'Phạm vi dữ liệu', render: scopeTab },
          ])));
    }

    loadDraft();
    renderList();
    renderDetail();
    return h('div', {},
      pageHeader({ title: 'Vai trò & Phân quyền', description: 'Quản lý vai trò và quyền theo phân hệ, chức năng, hành động.',
        actions: [button('Tạo vai trò', { variant: 'primary', icon: 'plus', onClick: () => openRoleForm(false) })] }),
      h('div', { class: 'split' }, h('div', { class: 'card' }, h('h2', { class: 'card__title' }, 'Danh sách vai trò'), listEl), detail));
  },
};
