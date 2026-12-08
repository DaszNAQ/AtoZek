import { h } from '../core/dom.js';
import { pageHeader, button, badge, avatar, kpiCard, tabs, toggle, emptyState } from '../components/ui.js';
import { toast } from '../components/toast.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { createDataTable } from '../components/dataTable.js';
import { demoUsers } from '../data/mock.js';

const TONE = { 'Hoạt động': 'ok', 'Chờ duyệt': 'warn', 'Ngừng hoạt động': 'neutral' };
const section = (title, ...children) => h('section', { class: 'card' }, h('h2', { class: 'card__title' }, title), ...children);

function openFormModal() {
  const input = h('input', { id: 'demo-name', class: 'input', placeholder: 'Nhập họ và tên' });
  const error = h('div', { class: 'field__error', role: 'alert' });
  openModal({
    title: 'Thêm người dùng (mẫu)',
    body: h('div', { class: 'field' }, h('label', { for: 'demo-name' }, 'Họ và tên'), input, error),
    actions: [
      { label: 'Huỷ' },
      { label: 'Lưu', variant: 'primary', onClick: () => {
        if (!input.value.trim()) {
          error.textContent = 'Vui lòng nhập họ và tên.';
          input.setAttribute('aria-invalid', 'true');
          input.focus();
          return false;
        }
        toast.show({ type: 'success', title: 'Đã lưu', message: input.value.trim() });
      } },
    ],
  });
}

export default {
  render() {
    const table = createDataTable({
      columns: [
        { key: 'name', label: 'Họ và tên', sortable: true, render: r => h('div', { class: 'row' }, avatar(r.name), r.name) },
        { key: 'dept', label: 'Phòng ban', sortable: true },
        { key: 'role', label: 'Vai trò', sortable: true },
        { key: 'status', label: 'Trạng thái', sortable: true, render: r => badge(r.status, TONE[r.status]) },
      ],
      rows: demoUsers, pageSize: 5, searchKeys: ['name', 'dept', 'role'], selectable: true,
    });

    return h('div', { class: 'stack' },
      pageHeader({ title: 'Thư viện component', description: 'Trang kiểm tra giao diện chung (Phase 1), không thuộc menu chính.' }),

      section('Nút bấm',
        h('div', { class: 'row' },
          button('Chính', { variant: 'primary', icon: 'plus' }), button('Phụ'),
          button('Xoá', { variant: 'danger' }), button('Ghost', { variant: 'ghost' }),
          button('Vô hiệu', { disabled: true }))),

      section('Thông báo, hộp thoại, drawer',
        h('div', { class: 'row' },
          button('Toast thành công', { onClick: () => toast.show({ type: 'success', title: 'Đã lưu thay đổi' }) }),
          button('Toast lỗi', { onClick: () => toast.show({ type: 'error', title: 'Có lỗi xảy ra', message: 'Vui lòng thử lại.' }) }),
          button('Modal có form', { onClick: openFormModal }),
          button('Xác nhận xoá', { onClick: async () => {
            const ok = await confirmDialog({ title: 'Xoá bản ghi', message: 'Hành động này không thể hoàn tác.', confirmLabel: 'Xoá', danger: true });
            if (ok) toast.show({ type: 'success', title: 'Đã xoá' });
          } }),
          button('Mở drawer', { onClick: () => openModal({ title: 'Chi tiết (drawer)', variant: 'drawer',
            body: h('p', {}, 'Nội dung chi tiết sẽ hiển thị ở đây.'), actions: [{ label: 'Đóng' }] }) }))),

      section('Badge, avatar, công tắc',
        h('div', { class: 'row' },
          badge('Hoạt động', 'ok'), badge('Chờ duyệt', 'warn'), badge('Lỗi', 'danger'), badge('Thông tin', 'info'), badge('Ngừng', 'neutral'),
          avatar('Nguyễn Văn An'), avatar('Trần Thị Bình'),
          toggle({ label: 'Bật tính năng', checked: true, onChange: on => toast.show({ title: on ? 'Đã bật' : 'Đã tắt' }) }))),

      h('div', { class: 'grid-kpi' },
        kpiCard({ label: 'Tổng người dùng', value: '[số]', hint: 'Dữ liệu mẫu' }),
        kpiCard({ label: 'Đang hoạt động', value: '[số]' }),
        kpiCard({ label: 'Chờ phê duyệt', value: '[số]' }),
        kpiCard({ label: 'Cảnh báo hệ thống', value: '[số]' })),

      section('Tabs',
        tabs([
          { label: 'Tổng quan', render: () => h('p', {}, 'Nội dung tab Tổng quan.') },
          { label: 'Chi tiết', render: () => h('p', {}, 'Nội dung tab Chi tiết.') },
          { label: 'Lịch sử', render: () => h('p', {}, 'Nội dung tab Lịch sử.') },
        ])),

      section('Bảng dữ liệu (tìm kiếm, sắp xếp, phân trang, chọn dòng)', table.el),

      emptyState({ title: 'Trạng thái rỗng', message: 'Dùng khi chưa có dữ liệu hoặc không có kết quả tìm kiếm.' }));
  },
};