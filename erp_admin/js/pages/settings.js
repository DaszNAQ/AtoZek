import { h } from '../core/dom.js';
import { pageHeader, tabs } from '../components/ui.js';
import { createSettingsForm } from '../components/settingsForm.js';
import { createCrud } from '../components/crud.js';
import { confirmDialog } from '../components/modal.js';
import { settingsStore, numberingStore, customFieldsStore } from '../data/stores.js';
import { applyBranding, contrastOnWhite } from '../core/branding.js';

const opt = pairs => pairs.map(([value, label]) => ({ value, label }));
const ST = { key: 'status', label: 'Trạng thái', type: 'select', options: ['Hoạt động', 'Ngừng hoạt động'], required: true, def: 'Hoạt động' };
const num = (key, label, min, max) => ({ key, label, type: 'number', min, max, required: true });

const form = (key, title, sections, onSaved) => () => createSettingsForm({
  title, sections, onSaved,
  get: () => settingsStore.get()[key],
  save: v => settingsStore.update(s => ({ ...s, [key]: v })),
});

const general = form('general', 'Thông tin chung', [
  { title: 'Thông tin công ty', fields: [
    { key: 'companyName', label: 'Tên công ty', required: true },
    { key: 'taxCode', label: 'Mã số thuế', pattern: /^\d{10}(-\d{3})?$/, patternMsg: 'Mã số thuế gồm 10 số, hoặc 10 số kèm -XXX.' },
    { key: 'address', label: 'Địa chỉ' },
    { key: 'email', label: 'Email liên hệ', type: 'email' },
    { key: 'phone', label: 'Điện thoại', pattern: /^[+\d\s]{8,16}$/, patternMsg: 'Số điện thoại không hợp lệ.' },
  ] },
  { title: 'Hệ thống', fields: [{ key: 'systemName', label: 'Tên hệ thống (hiển thị ở thanh bên)', required: true }] },
], applyBranding);

const regional = form('regional', 'Khu vực & Ngôn ngữ', [
  { title: 'Ngôn ngữ và khu vực', fields: [
    { key: 'language', label: 'Ngôn ngữ mặc định', type: 'select', options: opt([['vi', 'Tiếng Việt'], ['en', 'English (chưa có bản dịch)']]) },
    { key: 'timezone', label: 'Múi giờ', type: 'select', options: opt([['Asia/Ho_Chi_Minh', '(UTC+7) Hà Nội, TP.HCM'], ['Asia/Bangkok', '(UTC+7) Bangkok'], ['UTC', 'UTC']]) },
    { key: 'dateFormat', label: 'Định dạng ngày', type: 'select', options: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] },
    { key: 'currency', label: 'Tiền tệ mặc định', type: 'select', options: ['VND', 'USD', 'EUR'] },
    { key: 'numberFormat', label: 'Định dạng số', type: 'select', options: ['1.234,56', '1,234.56'] },
    { key: 'weekStart', label: 'Ngày bắt đầu tuần', type: 'select', options: opt([['monday', 'Thứ Hai'], ['sunday', 'Chủ nhật']]) },
  ] },
]);

const account = form('account', 'Tài khoản & Bảo mật', [
  { title: 'Chính sách mật khẩu', fields: [
    num('minLength', 'Độ dài tối thiểu', 6, 32), num('expiryDays', 'Hết hạn sau (ngày, 0 = không hết hạn)', 0, 365),
    { key: 'requireUpper', label: 'Yêu cầu chữ hoa', type: 'toggle' }, { key: 'requireNumber', label: 'Yêu cầu chữ số', type: 'toggle' },
    { key: 'requireSymbol', label: 'Yêu cầu ký tự đặc biệt', type: 'toggle' },
  ] },
  { title: 'Phiên đăng nhập', fields: [
    num('maxAttempts', 'Số lần đăng nhập sai tối đa', 3, 10), num('sessionMinutes', 'Hết phiên sau (phút không hoạt động)', 5, 480),
    { key: 'singleSession', label: 'Chỉ cho phép một phiên đăng nhập mỗi tài khoản', type: 'toggle' },
    { key: 'mfa', label: 'Bắt buộc xác thực hai bước', type: 'toggle' },
  ] },
]);

const branding = () => h('div', { class: 'stack' },
  h('div', { class: 'notice', role: 'note' }, 'Màu chủ đạo, mật độ hiển thị và chân trang áp dụng ngay sau khi lưu.'),
  form('branding', 'Giao diện & Thương hiệu', [
    { title: 'Thương hiệu', fields: [
      { key: 'logoText', label: 'Ký hiệu logo (tối đa 2 ký tự)', required: true, pattern: /^.{1,2}$/, patternMsg: 'Nhập 1 đến 2 ký tự.' },
      { key: 'primaryColor', label: 'Màu chủ đạo', type: 'color',
        validate: v => (contrastOnWhite(v) >= 4.5 ? '' : 'Màu quá sáng, chữ trắng trên nút sẽ khó đọc. Hãy chọn màu đậm hơn.') },
    ] },
    { title: 'Giao diện', fields: [
      { key: 'density', label: 'Mật độ hiển thị', type: 'select', options: opt([['comfortable', 'Thoải mái'], ['compact', 'Gọn']]) },
      { key: 'showFooter', label: 'Hiện chân trang', type: 'toggle' },
    ] },
  ], applyBranding)());

const prefs = form('preferences', 'Tuỳ chọn hệ thống', [
  { title: 'Tuỳ chọn chung', fields: [
    { key: 'autoSave', label: 'Tự động lưu bản nháp', type: 'toggle' },
    { key: 'confirmDelete', label: 'Luôn yêu cầu xác nhận khi xoá', type: 'toggle' },
    { key: 'allowExport', label: 'Cho phép xuất dữ liệu', type: 'toggle' },
    { key: 'maintenanceMode', label: 'Chế độ bảo trì', type: 'toggle', hint: 'Mô phỏng: chỉ lưu cấu hình, không chặn người dùng.' },
    num('auditRetentionDays', 'Lưu nhật ký kiểm toán (ngày)', 30, 3650),
  ] },
]);

const numbering = () => createCrud({
  noun: 'quy tắc', prefix: 'NUM', exportName: 'quy-tac-danh-so', tools: ['add', 'export'],
  get: () => numberingStore.get(), set: rows => numberingStore.set(rows),
  fields: [
    { key: 'name', label: 'Loại chứng từ', required: true, unique: true }, { key: 'prefix', label: 'Tiền tố', required: true },
    num('digits', 'Số chữ số', 1, 12), num('next', 'Số kế tiếp', 1, 1e9),
    { key: 'reset', label: 'Đặt lại số', type: 'select', options: ['Không', 'Hằng năm', 'Hằng tháng'], required: true, def: 'Hằng năm' }, ST,
  ],
}).el;

const customFields = () => createCrud({
  noun: 'trường tuỳ chỉnh', prefix: 'CF', exportName: 'truong-tuy-chinh', tools: ['add', 'export'],
  get: () => customFieldsStore.get(), set: rows => customFieldsStore.set(rows),
  fields: [
    { key: 'entity', label: 'Đối tượng', type: 'select', options: ['Người dùng', 'Khách hàng', 'Sản phẩm', 'Đơn mua hàng'], required: true, def: 'Người dùng' },
    { key: 'name', label: 'Tên trường', required: true },
    { key: 'type', label: 'Kiểu dữ liệu', type: 'select', options: ['Văn bản', 'Số', 'Ngày', 'Danh sách'], required: true, def: 'Văn bản' },
    { key: 'required', label: 'Bắt buộc', type: 'select', options: ['Có', 'Không'], required: true, def: 'Không' }, ST,
  ],
}).el;

export default {
  render() {
    // Chuyển tab khi form còn thay đổi chưa lưu thì hỏi xác nhận
    const canLeave = async () => !page.querySelector('[data-dirty="true"]')
      || confirmDialog({ title: 'Có thay đổi chưa lưu', message: 'Chuyển tab sẽ bỏ các thay đổi chưa lưu. Tiếp tục?', confirmLabel: 'Bỏ thay đổi' });

    const page = h('div', { class: 'stack' },
      pageHeader({ title: 'Cài đặt hệ thống', description: 'Thông tin chung, khu vực, bảo mật, giao diện, quy tắc đánh số và trường tuỳ chỉnh.' }),
      tabs([
        { label: 'Thông tin chung', render: general }, { label: 'Khu vực & Ngôn ngữ', render: regional },
        { label: 'Tài khoản & Bảo mật', render: account }, { label: 'Giao diện & Thương hiệu', render: branding },
        { label: 'Quy tắc đánh số', render: numbering }, { label: 'Trường tuỳ chỉnh', render: customFields },
        { label: 'Tuỳ chọn hệ thống', render: prefs },
      ], { canLeave }));
    return page;
  },
};