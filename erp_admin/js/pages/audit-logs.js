import { h } from '../core/dom.js';
import { pageHeader, button, badge } from '../components/ui.js';
import { createDataTable } from '../components/dataTable.js';
import { openModal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { downloadCsv } from '../core/csv.js';
import { auditStore } from '../data/stores.js';
import { parseStamp } from '../data/mock-ops.js';

// Suy ra phân hệ và danh mục cho thao tác quản trị ghi từ giao diện này.
// const RULES = [
//   [/đăng nhập|đăng xuất/i, 'Xác thực', 'Lịch sử đăng nhập'],
//   [/phân quyền|ngoại lệ quyền|phạm vi dữ liệu/i, 'Vai trò & Phân quyền', 'Thay đổi phân quyền'],
//   [/vai trò/i, 'Vai trò & Phân quyền', 'Thay đổi vai trò'],
//   [/quy trình/i, 'Quy trình', 'Thay đổi quy trình'],
//   [/phân hệ/i, 'Phân hệ', 'Cấu hình phân hệ'],
//   [/đơn vị tổ chức|phòng ban|chức vụ|trung tâm/i, 'Tổ chức', 'Cấu hình hệ thống'],
//   [/cài đặt|tích hợp|webhook|cấu hình|mẫu email|thông báo/i, 'Hệ thống', 'Cấu hình hệ thống'],
//   [/khách hàng|nhà cung cấp|sản phẩm|vật tư|tài sản|kho hàng|đơn vị tính|tiền tệ|nhóm thuế|khu vực|điều khoản/i, 'Dữ liệu chủ', 'Hoạt động người dùng'],
//   [/người dùng|tài khoản|nhân viên/i, 'Người dùng', 'Thay đổi tài khoản'],
// ];
// const infer = action => {
//   const r = RULES.find(([re]) => re.test(action));
//   return { module: r?.[1] ?? 'Hệ thống', category: r?.[2] ?? 'Hoạt động người dùng' };
// };

// const live = () => activityStore.get().map(a => ({
//   id: `LIVE-${String(a.id).slice(-6)}`, ts: parseStamp(a.time), time: a.time, actor: a.actor, action: a.action, ...infer(a.action),
//   target: a.target, ip: 'Trình duyệt này', result: 'Thành công', detail: 'Thao tác quản trị được ghi nhận từ giao diện này.',
// }));

const allEvents = () => [...auditStore.get()].sort((a, b) => b.ts - a.ts);
const uniq = key => [...new Set(allEvents().map(e => e[key]))].sort((a, b) => a.localeCompare(b, 'vi'));

export default {
  render() {
    const f = { actor: '', module: '', category: '', result: '', from: '', to: '' };
    const controls = {};
    const summary = h('p', { class: 'muted', 'aria-live': 'polite' });
    let table;

    const rows = () => {
      const from = f.from ? new Date(`${f.from}T00:00:00`).getTime() : 0;
      const to = f.to ? new Date(`${f.to}T00:00:00`).getTime() + 86400000 : Infinity;
      return allEvents().filter(e => (!f.actor || e.actor === f.actor) && (!f.module || e.module === f.module)
        && (!f.category || e.category === f.category) && (!f.result || e.result === f.result) && e.ts >= from && e.ts < to);
    };
    const refresh = () => {
      const list = rows();
      table.setRows(list, { resetPage: true });
      summary.textContent = `${list.length} sự kiện, ${list.filter(e => e.result === 'Thất bại').length} thất bại.`;
    };

    const select = (label, key, values) => {
      const el = h('select', { class: 'input', 'aria-label': label, onchange: e => { f[key] = e.target.value; refresh(); } },
        h('option', { value: '' }, label), ...values.map(v => h('option', { value: v }, v)));
      controls[key] = el;
      return el;
    };
    const date = (label, key) => {
      const el = h('input', { class: 'input', type: 'date', 'aria-label': label, onchange: e => { f[key] = e.target.value; refresh(); } });
      controls[key] = el;
      return h('label', { class: 'row tight' }, h('span', { class: 'muted' }, label), el);
    };

    function openDetail(e) {
      const pairs = [['Mã sự kiện', e.id], ['Thời gian', e.time], ['Người thực hiện', e.actor], ['Hành động', e.action], ['Phân hệ', e.module],
        ['Danh mục', e.category], ['Đối tượng', e.target], ['Địa chỉ IP', e.ip]];
      openModal({ title: 'Chi tiết sự kiện', variant: 'drawer',
        body: h('div', { class: 'stack' },
          h('dl', { class: 'def-list' }, ...pairs.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]),
            h('dt', {}, 'Kết quả'), h('dd', {}, badge(e.result, e.result === 'Thành công' ? 'ok' : 'danger'))),
          h('div', {}, h('h3', { class: 'card__title' }, 'Mô tả'), h('p', {}, e.detail))),
        actions: [{ label: 'Đóng' }] });
    }

    function exportCsv() {
      const list = table.getFiltered();
      downloadCsv('nhat-ky-kiem-toan.csv', [
        { label: 'Mã sự kiện', value: r => r.id }, { label: 'Thời gian', value: r => r.time }, { label: 'Người thực hiện', value: r => r.actor },
        { label: 'Hành động', value: r => r.action }, { label: 'Phân hệ', value: r => r.module }, { label: 'Danh mục', value: r => r.category },
        { label: 'Đối tượng', value: r => r.target }, { label: 'Địa chỉ IP', value: r => r.ip }, { label: 'Kết quả', value: r => r.result },
      ], list);
      toast.show({ type: 'success', title: 'Đã xuất nhật ký', message: `${list.length} sự kiện` });
    }

    function resetFilters() {
      Object.keys(f).forEach(k => { f[k] = ''; controls[k].value = ''; });
      refresh();
    }

    table = createDataTable({
      rows: rows(), pageSize: 10, searchKeys: ['id', 'actor', 'action', 'module', 'target', 'ip', 'category'],
      columns: [
        { key: 'id', label: 'Mã sự kiện', sortable: true },
        { key: 'ts', label: 'Thời gian', sortable: true, render: r => r.time },
        { key: 'actor', label: 'Người thực hiện', sortable: true },
        { key: 'action', label: 'Hành động', sortable: true },
        { key: 'module', label: 'Phân hệ', sortable: true },
        { key: 'target', label: 'Đối tượng' },
        { key: 'ip', label: 'IP' },
        { key: 'result', label: 'Kết quả', sortable: true, render: r => badge(r.result, r.result === 'Thành công' ? 'ok' : 'danger') },
        { key: 'view', label: 'Chi tiết', render: r => button('Xem', { size: 'sm', onClick: () => openDetail(r) }) },
      ],
    });

    const page = h('div', { class: 'stack' },
      pageHeader({ title: 'Nhật ký kiểm toán', description: 'Theo dõi hoạt động người dùng, đăng nhập, thay đổi phân quyền, vai trò, phân hệ, quy trình và cấu hình.',
        actions: [button('Xuất nhật ký', { icon: 'download', onClick: exportCsv })] }),
      h('div', { class: 'notice', role: 'note' }, 'Các sự kiện có mã EV là dữ liệu mô phỏng. Sự kiện có mã LIVE là thao tác bạn vừa thực hiện trên giao diện này.'),
      h('div', { class: 'card filter-bar' },
        select('Mọi người dùng', 'actor', uniq('actor')), select('Mọi phân hệ', 'module', uniq('module')),
        select('Mọi danh mục', 'category', uniq('category')), select('Mọi kết quả', 'result', ['Thành công', 'Thất bại']),
        date('Từ ngày', 'from'), date('Đến ngày', 'to'), button('Xoá bộ lọc', { size: 'sm', onClick: resetFilters })),
      summary, table.el);
    refresh();
    return page;
  },
};