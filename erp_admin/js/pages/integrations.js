import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { pageHeader, button, badge, kpiCard, tabs, emptyState } from '../components/ui.js';
import { createDataTable } from '../components/dataTable.js';
import { createDropdown } from '../components/dropdown.js';
import { createCrud, norm } from '../components/crud.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, selectField, validateAll } from '../components/form.js';
import { integrationsStore, webhooksStore, logAction, nowStamp } from '../data/stores.js';
import { WEBHOOK_EVENTS } from '../data/mock-ops.js';

const STATUS = { connected: ['Đang kết nối', 'ok'], error: ['Lỗi', 'danger'], disabled: ['Đã tắt', 'neutral'], pending: ['Chưa kiểm tra', 'warn'] };
const KINDS = ['API', 'Dịch vụ ngoài'];
const AUTHS = ['API Key', 'OAuth 2.0', 'Basic'];
const list = () => integrationsStore.get();
const patch = (id, fn) => integrationsStore.update(l => l.map(x => (x.id === id ? fn(x) : x)));

export default {
  render() {
    const kpiBox = h('div', { class: 'grid-kpi' });
    let table;

    const paintKpis = () => {
      const l = list();
      const n = s => l.filter(x => x.status === s).length;
      kpiBox.replaceChildren(
        kpiCard({ label: 'Tổng kết nối', value: l.length }), kpiCard({ label: 'Đang kết nối', value: n('connected') }),
        kpiCard({ label: 'Đang lỗi', value: n('error') }), kpiCard({ label: 'Đã tắt hoặc chưa kiểm tra', value: n('disabled') + n('pending') }));
    };
    const refresh = () => { table?.setRows(list()); paintKpis(); };

    // Kiểm tra kết nối / đồng bộ (mô phỏng): thành công trừ khi địa chỉ chứa "invalid"
    function run(i, label) {
      if (i.status === 'disabled') return toast.show({ type: 'error', title: 'Kết nối đang tắt', message: 'Hãy bật kết nối trước.' });
      toast.show({ title: `${label} (mô phỏng)…`, message: i.name, duration: 1200 });
      setTimeout(() => {
        const ok = !/invalid/i.test(i.endpoint);
        patch(i.id, x => (ok ? { ...x, status: 'connected', lastSync: nowStamp() }
          : { ...x, status: 'error', errors: [{ ts: Date.now(), time: nowStamp(), message: 'Không thể kết nối tới máy chủ (mô phỏng)' }, ...x.errors] }));
        logAction(`${label} tích hợp`, i.name);
        toast.show({ type: ok ? 'success' : 'error', title: `${label} ${ok ? 'thành công' : 'thất bại'}`, message: i.name });
        refresh();
      }, 800);
    }

    function openForm(id) {
      const cur = id ? list().find(x => x.id === id) : null;
      const name = textField({ label: 'Tên kết nối', value: cur?.name, required: true,
        validate: v => (list().some(x => x.id !== id && norm(x.name) === norm(v)) ? 'Tên kết nối đã tồn tại.' : '') });
      const kind = selectField({ label: 'Loại', options: KINDS, value: cur?.kind ?? KINDS[0] });
      const endpoint = textField({ label: 'Địa chỉ (URL)', type: 'url', value: cur?.endpoint, required: true,
        validate: v => (/^https:\/\/\S+$/i.test(v) ? '' : 'Địa chỉ phải bắt đầu bằng https://') });
      const auth = selectField({ label: 'Phương thức xác thực', options: AUTHS, value: cur?.auth ?? AUTHS[0] });
      const interval = textField({ label: 'Chu kỳ đồng bộ (phút)', type: 'number', value: cur?.interval ?? 15, required: true,
        validate: v => (/^\d+$/.test(v) && +v >= 1 && +v <= 1440 ? '' : 'Nhập số nguyên từ 1 đến 1440.') });
      const enabled = selectField({ label: 'Trạng thái', options: ['Bật', 'Tắt'], value: cur && cur.status === 'disabled' ? 'Tắt' : 'Bật' });
      openModal({
        title: cur ? 'Chỉnh sửa kết nối' : 'Thêm kết nối', variant: 'wide',
        body: h('div', {}, h('div', { class: 'notice', role: 'note', style: 'margin-bottom:var(--sp-4)' }, 'Bản mô phỏng không lưu khoá API, mật khẩu hay token của kết nối.'),
          h('div', { class: 'form-grid' }, name.el, kind.el, endpoint.el, auth.el, interval.el, enabled.el)),
        actions: [{ label: 'Huỷ' }, { label: 'Lưu', variant: 'primary', onClick: () => {
          if (!validateAll([name, endpoint, interval])) return false;
          const on = enabled.get() === 'Bật';
          const data = { name: name.get(), kind: kind.get(), endpoint: endpoint.get(), auth: auth.get(), interval: Number(interval.get()) };
          if (cur) {
            patch(id, x => ({ ...x, ...data, status: !on ? 'disabled' : x.status === 'disabled' ? 'pending' : x.status }));
            logAction('Cập nhật tích hợp', data.name);
          } else {
            const next = Math.max(0, ...list().map(x => parseInt(x.id.slice(4), 10))) + 1;
            integrationsStore.update(l => [{ id: `INT-${String(next).padStart(3, '0')}`, ...data, status: on ? 'pending' : 'disabled', lastSync: '—', errors: [] }, ...l]);
            logAction('Tạo tích hợp', data.name);
          }
          toast.show({ type: 'success', title: cur ? 'Đã cập nhật kết nối' : 'Đã thêm kết nối', message: data.name });
          refresh();
        } }],
      });
    }

    function openErrors(id) {
      const body = h('div', { class: 'stack' });
      const paint = () => {
        const i = list().find(x => x.id === id);
        body.replaceChildren(
          i.errors.length ? h('ul', { class: 'plain-list' }, ...i.errors.map(e => h('li', { class: 'list-row' }, h('span', { class: 'muted' }, e.time), h('span', { class: 'grow' }, e.message))))
            : emptyState({ title: 'Không có lỗi', message: 'Kết nối này chưa ghi nhận lỗi nào.' }),
          i.errors.length ? h('div', {}, button('Xoá lịch sử lỗi', { size: 'sm', onClick: () => {
            patch(id, x => ({ ...x, errors: [] }));
            logAction('Xoá lịch sử lỗi tích hợp', i.name);
            paint(); refresh();
          } })) : null);
      };
      paint();
      openModal({ title: `Lịch sử lỗi: ${list().find(x => x.id === id).name}`, variant: 'drawer', body, actions: [{ label: 'Đóng' }] });
    }

    async function remove(i) {
      const ok = await confirmDialog({ title: 'Xoá kết nối', message: `Xoá kết nối "${i.name}"?`, confirmLabel: 'Xoá', danger: true });
      if (!ok) return;
      integrationsStore.update(l => l.filter(x => x.id !== i.id));
      logAction('Xoá tích hợp', i.name);
      toast.show({ type: 'success', title: 'Đã xoá kết nối' });
      refresh();
    }

    function rowMenu(i) {
      const trigger = h('button', { class: 'btn btn--ghost btn--icon btn--sm', type: 'button', 'aria-label': `Thao tác cho ${i.name}` }, icon('more', 16));
      const item = (label, ic, fn, danger) => h('button', { class: `menu-item${danger ? ' menu-item--danger' : ''}`, type: 'button', role: 'menuitem', 'data-close': '', onclick: fn }, icon(ic, 16), label);
      return createDropdown({ fixed: true, trigger, menu: h('div', { role: 'menu' },
        item('Kiểm tra kết nối', 'check', () => run(i, 'Kiểm tra kết nối')),
        item('Đồng bộ ngay', 'history', () => run(i, 'Đồng bộ')),
        item('Chỉnh sửa', 'edit', () => openForm(i.id)),
        item('Lịch sử lỗi', 'log', () => openErrors(i.id)),
        item(i.status === 'disabled' ? 'Bật kết nối' : 'Tắt kết nối', 'lock', () => {
          patch(i.id, x => ({ ...x, status: x.status === 'disabled' ? 'pending' : 'disabled' }));
          logAction(i.status === 'disabled' ? 'Bật tích hợp' : 'Tắt tích hợp', i.name);
          refresh();
        }),
        item('Xoá', 'trash', () => remove(i), true)) });
    }

    const connectionsTab = () => {
      table = createDataTable({
        rows: list(), pageSize: 8, searchKeys: ['name', 'endpoint', 'kind', 'auth'],
        columns: [
          { key: 'name', label: 'Kết nối', sortable: true, render: r => h('div', {}, h('div', { class: 'strong' }, r.name), h('div', { class: 'muted' }, r.endpoint)) },
          { key: 'kind', label: 'Loại', sortable: true },
          { key: 'auth', label: 'Xác thực' },
          { key: 'status', label: 'Trạng thái', sortable: true, render: r => badge(STATUS[r.status][0], STATUS[r.status][1]) },
          { key: 'interval', label: 'Chu kỳ', sortable: true, render: r => `${r.interval} phút` },
          { key: 'lastSync', label: 'Đồng bộ gần nhất', sortable: true },
          { key: 'errCount', label: 'Lỗi', render: r => r.errors.length },
          { key: 'actions', label: 'Thao tác', render: rowMenu },
        ],
      });
      return table.el;
    };

    const webhooksTab = () => createCrud({
      noun: 'webhook', prefix: 'WH', exportName: 'webhook', tools: ['add', 'export'],
      get: () => webhooksStore.get(), set: rows => webhooksStore.set(rows),
      fields: [
        { key: 'name', label: 'Tên webhook', required: true, unique: true },
        { key: 'url', label: 'Địa chỉ nhận (URL)', type: 'url', required: true },
        { key: 'event', label: 'Sự kiện', type: 'select', options: WEBHOOK_EVENTS, required: true, def: WEBHOOK_EVENTS[0] },
        { key: 'status', label: 'Trạng thái', type: 'select', options: ['Hoạt động', 'Ngừng hoạt động'], required: true, def: 'Hoạt động' },
      ],
    }).el;

    const errorsTab = () => {
      const all = list().flatMap(i => i.errors.map(e => ({ ...e, name: i.name }))).sort((a, b) => b.ts - a.ts);
      return all.length
        ? h('div', { class: 'table-wrap', role: 'region', 'aria-label': 'B\u1ea3ng t\u00edch h\u1ee3p', tabindex: '0' }, h('table', { class: 'table' },
          h('thead', {}, h('tr', {}, ...['Thời gian', 'Kết nối', 'Nội dung lỗi'].map(t => h('th', { scope: 'col' }, t)))),
          h('tbody', {}, ...all.map(e => h('tr', {}, h('td', {}, e.time), h('td', {}, e.name), h('td', {}, e.message))))))
        : emptyState({ title: 'Không có lỗi', message: 'Chưa có kết nối nào ghi nhận lỗi.' });
    };

    paintKpis();
    return h('div', { class: 'stack' },
      pageHeader({ title: 'Quản lý tích hợp', description: 'Kết nối API, webhook và dịch vụ bên ngoài.',
        actions: [button('Thêm kết nối', { variant: 'primary', icon: 'plus', onClick: () => openForm() })] }),
      h('div', { class: 'notice', role: 'note' }, 'Mô phỏng: kiểm tra kết nối và đồng bộ chỉ đổi trạng thái trên giao diện, không gọi dịch vụ thật.'),
      kpiBox,
      tabs([{ label: 'Kết nối API & dịch vụ ngoài', render: connectionsTab }, { label: 'Webhook', render: webhooksTab }, { label: 'Lịch sử lỗi', render: errorsTab }]));
  },
};
