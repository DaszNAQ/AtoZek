import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { pageHeader, button, badge, avatar, tabs } from '../components/ui.js';
import { createDataTable } from '../components/dataTable.js';
import { createDropdown } from '../components/dropdown.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, selectField, checkboxGroup, validateAll } from '../components/form.js';
import { downloadCsv } from '../core/csv.js';
import { effectivePerms } from '../core/permissions.js';
import { usersStore, rolesStore, logAction } from '../data/stores.js';
import { DEPARTMENTS, POSITIONS, ACTIONS, ALL_FUNCS, PERMISSION_TREE } from '../data/mock.js';

const STATUS = { active: ['Hoạt động', 'ok'], inactive: ['Ngừng hoạt động', 'neutral'], pending: ['Chờ duyệt', 'warn'] };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const roleName = id => rolesStore.get().find(r => r.id === id)?.name ?? id;
const toRow = u => ({ ...u, roleNames: u.roles.map(roleName).join(', '), statusLabel: STATUS[u.status][0] });
const today = () => new Date().toISOString().slice(0, 10);

export default {
  render() {
    const f = { status: '', dept: '', role: '' };
    let table;
    const rows = () => usersStore.get()
      .filter(u => (!f.status || u.status === f.status) && (!f.dept || u.dept === f.dept) && (!f.role || u.roles.includes(f.role)))
      .map(toRow);
    const refresh = opts => table.setRows(rows(), opts);

    // ---------- Hành động ----------
    function setStatus(ids, status) {
      if (!ids.length) return;
      usersStore.update(l => l.map(u => (ids.includes(u.id) ? { ...u, status } : u)));
      logAction(`Đổi trạng thái → ${STATUS[status][0]}`, `${ids.length} người dùng`);
      toast.show({ type: 'success', title: 'Đã cập nhật trạng thái', message: `${ids.length} người dùng → ${STATUS[status][0]}` });
      refresh();
    }

    async function remove(ids) {
      if (!ids.length) return;
      const users = usersStore.get();
      const loseAdmin = users.some(u => ids.includes(u.id) && u.roles.includes('super-admin'))
        && !users.some(u => !ids.includes(u.id) && u.roles.includes('super-admin'));
      if (loseAdmin) return toast.show({ type: 'error', title: 'Không thể xoá', message: 'Hệ thống phải còn ít nhất một Super Admin.' });
      const ok = await confirmDialog({ title: 'Xoá người dùng', message: `Xoá ${ids.length} người dùng? Hành động này không thể hoàn tác.`, confirmLabel: 'Xoá', danger: true });
      if (!ok) return;
      usersStore.update(l => l.filter(u => !ids.includes(u.id)).map(u => (ids.includes(u.manager) ? { ...u, manager: '' } : u)));
      logAction('Xoá người dùng', `${ids.length} người dùng`);
      toast.show({ type: 'success', title: 'Đã xoá người dùng' });
      refresh();
    }

    function exportCsv() {
      const ids = table.getSelected();
      const list = ids.length ? rows().filter(r => ids.includes(r.id)) : table.getFiltered();
      downloadCsv('nguoi-dung.csv', [
        { label: 'Mã', value: r => r.id }, { label: 'Họ tên', value: r => r.name }, { label: 'Email', value: r => r.email },
        { label: 'Điện thoại', value: r => r.phone }, { label: 'Mã nhân viên', value: r => r.empId },
        { label: 'Phòng ban', value: r => r.dept }, { label: 'Chức vụ', value: r => r.position },
        { label: 'Vai trò', value: r => r.roleNames }, { label: 'Trạng thái', value: r => r.statusLabel },
        { label: 'Đăng nhập gần nhất', value: r => r.lastLogin }, { label: 'Ngày tạo', value: r => r.created },
      ], list);
      toast.show({ type: 'success', title: 'Đã xuất danh sách', message: `${list.length} người dùng` });
    }

    // ---------- Form tạo / sửa ----------
    function openForm(id) {
      const all = usersStore.get();
      const cur = id ? all.find(u => u.id === id) : null;
      const unique = (key, msg) => v => (all.some(u => u[key].toLowerCase() === v.toLowerCase() && u.id !== id) ? msg : '');

      const fld = {
        name: textField({ label: 'Họ và tên', value: cur?.name, required: true }),
        email: textField({ label: 'Email', type: 'email', value: cur?.email, required: true,
          validate: v => (!EMAIL.test(v) ? 'Email không hợp lệ.' : unique('email', 'Email đã tồn tại.')(v)) }),
        phone: textField({ label: 'Số điện thoại', value: cur?.phone,
          validate: v => (/^(0|\+84)\d{9,10}$/.test(v.replace(/\s/g, '')) ? '' : 'Số điện thoại không hợp lệ.') }),
        empId: textField({ label: 'Mã nhân viên', value: cur?.empId, required: true, validate: unique('empId', 'Mã nhân viên đã tồn tại.') }),
        dept: selectField({ label: 'Phòng ban', options: DEPARTMENTS, value: cur?.dept, required: true }),
        position: selectField({ label: 'Chức vụ', options: POSITIONS, value: cur?.position, required: true }),
        manager: selectField({ label: 'Quản lý trực tiếp', value: cur?.manager ?? '',
          options: [{ value: '', label: 'Không có' }, ...all.filter(u => u.id !== id).map(u => ({ value: u.id, label: u.name }))] }),
        status: selectField({ label: 'Trạng thái', value: cur?.status ?? 'active',
          options: Object.entries(STATUS).map(([value, [label]]) => ({ value, label })) }),
        roles: checkboxGroup({ legend: 'Vai trò *', values: cur?.roles ?? ['employee'],
          options: rolesStore.get().map(r => ({ value: r.id, label: r.name })) }),
      };
      fld.roles.el.classList.add('full');

      openModal({
        title: cur ? 'Chỉnh sửa người dùng' : 'Thêm người dùng', variant: 'wide',
        body: h('div', { class: 'form-grid' }, fld.name.el, fld.email.el, fld.phone.el, fld.empId.el,
          fld.dept.el, fld.position.el, fld.manager.el, fld.status.el, fld.roles.el),
        actions: [{ label: 'Huỷ' }, { label: 'Lưu', variant: 'primary', onClick: () => {
          if (!validateAll([fld.name, fld.email, fld.phone, fld.empId, fld.dept, fld.position])) return false;
          const roles = fld.roles.get();
          if (!roles.length) { toast.show({ type: 'error', title: 'Chọn ít nhất một vai trò' }); return false; }
          const data = { name: fld.name.get(), email: fld.email.get(), phone: fld.phone.get(), empId: fld.empId.get(),
            dept: fld.dept.get(), position: fld.position.get(), manager: fld.manager.get(), status: fld.status.get(), roles };
          if (cur) {
            usersStore.update(l => l.map(u => (u.id === id ? { ...u, ...data } : u)));
            logAction('Cập nhật người dùng', data.name);
          } else {
            const next = Math.max(...all.map(u => parseInt(u.id.slice(1), 10))) + 1;
            usersStore.update(l => [{ id: `U${String(next).padStart(3, '0')}`, ...data, lastLogin: '—', created: today(), overrides: [] }, ...l]);
            logAction('Tạo người dùng', data.name);
          }
          toast.show({ type: 'success', title: cur ? 'Đã cập nhật người dùng' : 'Đã tạo người dùng', message: data.name });
          refresh({ resetPage: !cur });
        } }],
      });
    }

    // ---------- Chi tiết (drawer) ----------
    function openDetail(id) {
      const get = () => usersStore.get().find(x => x.id === id);

      const info = () => {
        const x = get();
        const mgr = usersStore.get().find(m => m.id === x.manager);
        const [label, tone] = STATUS[x.status];
        const pairs = [['Mã người dùng', x.id], ['Mã nhân viên', x.empId], ['Email', x.email], ['Điện thoại', x.phone || '—'],
          ['Phòng ban', x.dept], ['Chức vụ', x.position], ['Quản lý', mgr?.name ?? '—'],
          ['Vai trò', x.roles.map(roleName).join(', ') || '—'], ['Đăng nhập gần nhất', x.lastLogin], ['Ngày tạo', x.created]];
        return h('dl', { class: 'def-list' }, ...pairs.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]),
          h('dt', {}, 'Trạng thái'), h('dd', {}, badge(label, tone)));
      };

      const permsTab = () => {
        const box = h('div', { class: 'stack' });
        const paint = () => {
          const x = get();
          const eff = effectivePerms(x, rolesStore.get());
          const summary = PERMISSION_TREE.map(m => {
            const ids = ALL_FUNCS.filter(fn => fn.moduleId === m.id).map(fn => fn.id);
            const total = ids.length * ACTIONS.length;
            const n = ids.reduce((c, i) => c + (eff.get(i)?.size ?? 0), 0);
            return h('div', { class: 'bar-row' }, m.name,
              h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: `width:${total ? (n / total) * 100 : 0}%` })), `${n}/${total}`);
          });

          const fn = selectField({ label: 'Chức năng', options: ALL_FUNCS.map(x2 => ({ value: x2.id, label: x2.path })) });
          const act = selectField({ label: 'Hành động', options: ACTIONS.map(a => ({ value: a.id, label: a.label })) });
          const eft = selectField({ label: 'Hiệu lực', options: [{ value: 'allow', label: 'Cho phép' }, { value: 'deny', label: 'Từ chối' }] });

          const list = (x.overrides ?? []).map((o, i) => h('li', { class: 'list-row' },
            badge(o.effect === 'allow' ? 'Cho phép' : 'Từ chối', o.effect === 'allow' ? 'ok' : 'danger'),
            h('span', { class: 'grow' }, `${ALL_FUNCS.find(q => q.id === o.func)?.name} · ${ACTIONS.find(a => a.id === o.action)?.label}`),
            button('Xoá', { size: 'sm', onClick: () => {
              usersStore.update(l => l.map(y => (y.id === id ? { ...y, overrides: y.overrides.filter((_, j) => j !== i) } : y)));
              logAction('Xoá ngoại lệ quyền', x.name);
              paint();
            } })));

          box.replaceChildren(
            h('h3', { class: 'card__title' }, 'Quyền hiệu lực theo phân hệ'), ...summary,
            h('h3', { class: 'card__title' }, 'Ngoại lệ quyền riêng'),
            list.length ? h('ul', { class: 'plain-list' }, ...list) : h('p', { class: 'muted' }, 'Chưa có ngoại lệ.'),
            h('div', { class: 'form-grid' }, fn.el, act.el, eft.el),
            button('Thêm ngoại lệ', { icon: 'plus', onClick: () => {
              const o = { func: fn.get(), action: act.get(), effect: eft.get() };
              usersStore.update(l => l.map(y => (y.id === id
                ? { ...y, overrides: [...(y.overrides ?? []).filter(p => !(p.func === o.func && p.action === o.action)), o] } : y)));
              logAction('Thêm ngoại lệ quyền', x.name);
              toast.show({ type: 'success', title: 'Đã thêm ngoại lệ quyền' });
              paint();
            } }));
        };
        paint();
        return box;
      };

      const x = get();
      openModal({
        title: 'Chi tiết người dùng', variant: 'drawer',
        body: h('div', { class: 'stack' },
          h('div', { class: 'row' }, avatar(x.name), h('div', {}, h('div', { class: 'strong' }, x.name), h('div', { class: 'muted' }, x.email))),
          tabs([{ label: 'Thông tin', render: info }, { label: 'Quyền hiệu lực', render: permsTab }])),
        actions: [{ label: 'Đóng' }, { label: 'Chỉnh sửa', variant: 'primary', onClick: () => { openForm(id); } }],
      });
    }

    // ---------- Menu thao tác từng dòng ----------
    function rowMenu(u) {
      const trigger = h('button', { class: 'btn btn--ghost btn--icon btn--sm', type: 'button', 'aria-label': `Thao tác cho ${u.name}` }, icon('more', 16));
      const item = (label, ic, fn, danger) => h('button', { class: `menu-item${danger ? ' menu-item--danger' : ''}`,
        type: 'button', role: 'menuitem', 'data-close': '', onclick: fn }, icon(ic, 16), label);
      const menu = h('div', { role: 'menu' },
        item('Xem chi tiết', 'eye', () => openDetail(u.id)),
        item('Chỉnh sửa', 'edit', () => openForm(u.id)),
        u.status === 'active'
          ? item('Vô hiệu hoá', 'lock', () => setStatus([u.id], 'inactive'))
          : item(u.status === 'pending' ? 'Duyệt tài khoản' : 'Kích hoạt lại', 'check', () => setStatus([u.id], 'active')),
        item('Xoá', 'trash', () => remove([u.id]), true));
      return createDropdown({ trigger, menu, fixed: true });
    }

    // ---------- Giao diện ----------
    const filter = (label, key, options) => h('select', { class: 'input', 'aria-label': label,
      onchange: e => { f[key] = e.target.value; refresh({ resetPage: true }); } },
      h('option', { value: '' }, label), ...options.map(([v, t]) => h('option', { value: v }, t)));

    const count = h('strong', {});
    const bulk = h('div', { class: 'bulkbar', role: 'region', 'aria-label': 'Thao tác hàng loạt', hidden: true }, count,
      button('Kích hoạt', { size: 'sm', onClick: () => setStatus(table.getSelected(), 'active') }),
      button('Vô hiệu hoá', { size: 'sm', onClick: () => setStatus(table.getSelected(), 'inactive') }),
      button('Xoá', { size: 'sm', variant: 'danger', onClick: () => remove(table.getSelected()) }),
      button('Bỏ chọn', { size: 'sm', variant: 'ghost', onClick: () => table.clearSelection() }));

    table = createDataTable({
      rows: rows(), pageSize: 8, selectable: true,
      searchKeys: ['id', 'name', 'email', 'phone', 'dept', 'position', 'roleNames'],
      onSelect: ids => { bulk.hidden = !ids.length; count.textContent = `Đã chọn ${ids.length}`; },
      toolbarExtra: [
        filter('Mọi trạng thái', 'status', Object.entries(STATUS).map(([v, [t]]) => [v, t])),
        filter('Mọi phòng ban', 'dept', DEPARTMENTS.map(d => [d, d])),
        filter('Mọi vai trò', 'role', rolesStore.get().map(r => [r.id, r.name])),
      ],
      columns: [
        { key: 'id', label: 'Mã', sortable: true },
        { key: 'name', label: 'Người dùng', sortable: true, render: r => h('div', { class: 'row' }, avatar(r.name),
          h('div', {}, h('div', { class: 'strong' }, r.name), h('div', { class: 'muted' }, r.email))) },
        { key: 'phone', label: 'Điện thoại' },
        { key: 'dept', label: 'Phòng ban', sortable: true },
        { key: 'position', label: 'Chức vụ', sortable: true },
        { key: 'roleNames', label: 'Vai trò', render: r => h('div', { class: 'row tight' }, ...r.roles.map(id => badge(roleName(id), 'info'))) },
        { key: 'status', label: 'Trạng thái', sortable: true, render: r => badge(STATUS[r.status][0], STATUS[r.status][1]) },
        { key: 'lastLogin', label: 'Đăng nhập gần nhất', sortable: true },
        { key: 'created', label: 'Ngày tạo', sortable: true },
        { key: 'actions', label: 'Thao tác', render: rowMenu },
      ],
    });

    return h('div', {},
      pageHeader({
        title: 'Quản lý người dùng', description: 'Tạo, phân quyền và quản lý tài khoản người dùng.',
        actions: [button('Xuất danh sách', { icon: 'download', onClick: exportCsv }),
          button('Thêm người dùng', { variant: 'primary', icon: 'plus', onClick: () => openForm() })],
      }),
      bulk, table.el);
  },
};