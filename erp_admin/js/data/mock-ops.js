// Đọc "dd/mm/yyyy hh:mm" thành mốc thời gian (ms). Sai định dạng trả về 0.
export const parseStamp = s => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(String(s));
  return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime() : 0;
};

const seedHistory = [{ ts: 0, time: 'Khởi tạo', text: 'Dữ liệu mẫu' }];
const withIds = (rows, prefix) => rows.map((r, i) => ({ id: `${prefix}-${String(i + 1).padStart(3, '0')}`, ...r, history: seedHistory }));
const OK = 'Hoạt động';

// ===== Nhật ký kiểm toán (mô phỏng), mới nhất trước =====
// [thời gian, người thực hiện, hành động, phân hệ, danh mục, đối tượng, IP, kết quả, chi tiết]
const AUDIT = [
  ['09/12/2026 08:30', 'Phạm Thu Dung', 'Đăng nhập', 'Xác thực', 'Lịch sử đăng nhập', 'Phiên làm việc', '10.0.1.24', 'Thành công'],
  ['09/12/2026 08:12', 'Nguyễn Văn An', 'Đăng nhập', 'Xác thực', 'Lịch sử đăng nhập', 'Phiên làm việc', '10.0.1.10', 'Thành công'],
  ['09/12/2026 08:05', 'Bùi Thanh Lan', 'Duyệt đơn mua hàng', 'Mua hàng', 'Hoạt động người dùng', 'Đơn mua [#PO]', '10.0.1.31', 'Thành công'],
  ['09/12/2026 07:58', '[Không xác định]', 'Đăng nhập', 'Xác thực', 'Lịch sử đăng nhập', 'Tài khoản admin', '203.0.113.7', 'Thất bại', 'Sai mật khẩu 3 lần liên tiếp.'],
  ['09/12/2026 07:55', 'Trần Thị Bình', 'Đăng nhập', 'Xác thực', 'Lịch sử đăng nhập', 'Phiên làm việc', '10.0.1.18', 'Thành công'],
  ['09/12/2026 07:40', 'Đặng Quốc Việt', 'Tạo yêu cầu mua hàng', 'Mua hàng', 'Hoạt động người dùng', 'Yêu cầu [#PR]', '10.0.1.42', 'Thành công'],
  ['09/12/2026 06:58', 'Đỗ Quang Huy', 'Đổi mật khẩu', 'Người dùng', 'Thay đổi tài khoản', 'Đỗ Quang Huy', '10.0.1.5', 'Thành công'],
  ['08/12/2026 17:40', 'Lê Hoàng Cường', 'Xuất báo cáo tồn kho', 'Kho', 'Hoạt động người dùng', 'Báo cáo tồn kho', '10.0.2.11', 'Thành công'],
  ['08/12/2026 16:45', 'Nguyễn Văn An', 'Cập nhật phân quyền', 'Vai trò & Phân quyền', 'Thay đổi phân quyền', 'Finance Manager', '10.0.1.10', 'Thành công'],
  ['08/12/2026 16:20', 'Ngô Mai Phương', 'Đăng nhập', 'Xác thực', 'Lịch sử đăng nhập', 'Phiên làm việc', '10.0.3.9', 'Thành công'],
  ['08/12/2026 14:02', 'Đỗ Quang Huy', 'Cập nhật cấu hình hệ thống', 'Hệ thống', 'Cấu hình hệ thống', 'Chính sách mật khẩu', '10.0.1.5', 'Thành công'],
  ['08/12/2026 11:10', 'Nguyễn Văn An', 'Vô hiệu hoá người dùng', 'Người dùng', 'Thay đổi tài khoản', 'Trịnh Công Sơn', '10.0.1.10', 'Thành công'],
  ['08/12/2026 09:30', 'Đỗ Quang Huy', 'Bật phân hệ', 'Phân hệ', 'Cấu hình phân hệ', 'Quản lý bán lẻ', '10.0.1.5', 'Thất bại', 'Phân hệ phụ thuộc chưa được bật.'],
  ['07/12/2026 16:30', 'Trần Thị Bình', 'Tạo quy trình', 'Quy trình', 'Thay đổi quy trình', 'Duyệt chi phí vượt định mức', '10.0.1.18', 'Thành công'],
  ['07/12/2026 09:30', 'Nguyễn Văn An', 'Tạo người dùng', 'Người dùng', 'Thay đổi tài khoản', 'Hồ Gia Khang', '10.0.1.10', 'Thành công'],
  ['06/12/2026 21:15', '[Không xác định]', 'Đăng nhập', 'Xác thực', 'Lịch sử đăng nhập', 'Tài khoản kế toán', '198.51.100.23', 'Thất bại', 'Tài khoản không tồn tại.'],
  ['05/12/2026 10:20', 'Trần Thị Bình', 'Kích hoạt quy trình', 'Quy trình', 'Thay đổi quy trình', 'Duyệt yêu cầu mua hàng', '10.0.1.18', 'Thành công'],
  ['05/12/2026 09:10', 'Đỗ Quang Huy', 'Tạo vai trò', 'Vai trò & Phân quyền', 'Thay đổi vai trò', 'Auditor', '10.0.1.5', 'Thành công'],
  ['04/12/2026 15:45', 'Phạm Thu Dung', 'Xuất danh sách khách hàng', 'Dữ liệu chủ', 'Hoạt động người dùng', 'Khách hàng', '10.0.1.24', 'Thành công'],
  ['03/12/2026 14:05', 'Trần Thị Bình', 'Kích hoạt quy trình', 'Quy trình', 'Thay đổi quy trình', 'Duyệt đơn nghỉ phép', '10.0.1.18', 'Thành công'],
  ['02/12/2026 08:45', 'Nguyễn Văn An', 'Kích hoạt quy trình', 'Quy trình', 'Thay đổi quy trình', 'Duyệt tài khoản mới', '10.0.1.10', 'Thành công'],
  ['01/12/2026 17:20', 'Đỗ Quang Huy', 'Cập nhật tích hợp', 'Tích hợp', 'Cấu hình hệ thống', 'Cổng thanh toán', '10.0.1.5', 'Thất bại', 'Kết nối bị từ chối (HTTP 401).'],
  ['30/11/2026 11:05', 'Lê Hoàng Cường', 'Tạo phiếu nhập kho', 'Kho', 'Hoạt động người dùng', 'Phiếu nhập [#PN]', '10.0.2.11', 'Thành công'],
  ['28/11/2026 16:30', 'Bùi Thanh Lan', 'Đổi vai trò người dùng', 'Người dùng', 'Thay đổi tài khoản', 'Vũ Đình Tuấn', '10.0.1.31', 'Thành công'],
  ['25/11/2026 09:00', 'Nguyễn Văn An', 'Tạo đơn vị tổ chức', 'Tổ chức', 'Cấu hình hệ thống', 'Chi nhánh TP.HCM', '10.0.1.10', 'Thành công'],
  ['20/11/2026 13:15', 'Võ Minh Em', 'Đăng nhập', 'Xác thực', 'Lịch sử đăng nhập', 'Phiên làm việc', '10.0.1.77', 'Thành công'],
  ['18/11/2026 10:40', 'Đỗ Quang Huy', 'Nhân bản vai trò', 'Vai trò & Phân quyền', 'Thay đổi vai trò', 'Sales Manager', '10.0.1.5', 'Thành công'],
  ['15/11/2026 08:25', 'Nguyễn Văn An', 'Tắt phân hệ', 'Phân hệ', 'Cấu hình phân hệ', 'Quản lý bảo trì', '10.0.1.10', 'Thành công'],
];

export const AUDIT_SEED = AUDIT.map(([time, actor, action, module, category, target, ip, result, detail], i) => ({
  id: `EV-${String(1000 + AUDIT.length - i).padStart(4, '0')}`, ts: parseStamp(time), time, actor, action, module, category, target, ip, result,
  detail: detail || `${actor} thực hiện "${action}" trên ${target}.`,
}));

// ===== Tích hợp =====
const err = (time, message) => ({ ts: parseStamp(time), time, message });
export const INTEGRATIONS = [
  { id: 'INT-001', name: 'Cổng thanh toán [Tên]', kind: 'API', endpoint: 'https://api.payment.example/v1', auth: 'OAuth 2.0', interval: 15, status: 'error', lastSync: '08/12/2026 22:10',
    errors: [err('09/12/2026 07:30', 'Kết nối bị từ chối (HTTP 401): token hết hạn'), err('09/12/2026 06:15', 'Kết nối bị từ chối (HTTP 401): token hết hạn'), err('08/12/2026 22:10', 'Hết thời gian chờ sau 30 giây')] },
  { id: 'INT-002', name: 'Dịch vụ email giao dịch', kind: 'Dịch vụ ngoài', endpoint: 'https://mail.example/api', auth: 'API Key', interval: 5, status: 'connected', lastSync: '09/12/2026 08:25', errors: [] },
  { id: 'INT-003', name: 'Đồng bộ ngân hàng', kind: 'API', endpoint: 'https://bank.example/open-api', auth: 'OAuth 2.0', interval: 60, status: 'connected', lastSync: '09/12/2026 08:00', errors: [err('05/12/2026 08:00', 'Phản hồi sai định dạng (JSON không hợp lệ)')] },
  { id: 'INT-004', name: 'Dịch vụ vận chuyển', kind: 'Dịch vụ ngoài', endpoint: 'https://ship.example/v2', auth: 'API Key', interval: 30, status: 'disabled', lastSync: '—', errors: [] },
  { id: 'INT-005', name: 'Hệ thống hoá đơn điện tử', kind: 'API', endpoint: 'https://einvoice.example/api', auth: 'Basic', interval: 120, status: 'connected', lastSync: '09/12/2026 06:00', errors: [] },
];

export const WEBHOOKS = withIds([
  { name: 'Đồng bộ người dùng', url: 'https://hooks.example/users', event: 'Người dùng được tạo', status: OK },
  { name: 'Thông báo phân quyền', url: 'https://hooks.example/roles', event: 'Vai trò thay đổi', status: OK },
  { name: 'Báo duyệt đơn mua', url: 'https://hooks.example/po', event: 'Đơn mua được duyệt', status: 'Ngừng hoạt động' },
], 'WH');
export const WEBHOOK_EVENTS = ['Người dùng được tạo', 'Vai trò thay đổi', 'Đơn mua được duyệt', 'Tích hợp báo lỗi'];

// ===== Giám sát (mô phỏng) =====
const S = (name, group, status, base, uptime) => ({ id: name, name, group, status, base, latency: base, uptime });
export const MONITOR = {
  services: [
    S('Ứng dụng web', 'Ứng dụng', 'ok', 120, '99.98'), S('Dịch vụ xác thực', 'Ứng dụng', 'ok', 85, '99.99'),
    S('API công khai', 'API', 'ok', 210, '99.95'), S('API nội bộ', 'API', 'ok', 95, '99.97'),
    S('Cơ sở dữ liệu chính', 'Cơ sở dữ liệu', 'warn', 310, '99.80'), S('Bản sao cơ sở dữ liệu', 'Cơ sở dữ liệu', 'ok', 140, '99.90'),
    S('Hàng đợi tác vụ', 'Dịch vụ nền', 'ok', 60, '99.96'), S('Dịch vụ email', 'Dịch vụ nền', 'ok', 450, '99.70'),
    S('Dịch vụ tệp', 'Dịch vụ nền', 'danger', 0, '97.20'),
  ],
  perf: { labels: ['00h', '04h', '08h', '12h', '16h', '20h', 'Nay'], api: [140, 130, 210, 260, 240, 190, 210], db: [90, 85, 160, 210, 300, 220, 310] },
  resources: [['CPU', 42], ['Bộ nhớ (RAM)', 68], ['Ổ đĩa', 74], ['Mạng', 31]],
  errorTypes: [['Lỗi xác thực', 23], ['HTTP 5xx', 12], ['Hết thời gian chờ', 7], ['Lỗi truy vấn cơ sở dữ liệu', 4]],
  errorTrend: { labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], values: [38, 52, 41, 60, 47, 33, 46] },
};
export const ALERTS = [
  { id: 'AL-1', level: 'danger', text: 'Dịch vụ tệp không phản hồi', time: '09/12/2026 07:30', ack: false },
  { id: 'AL-2', level: 'warn', text: 'Độ trễ cơ sở dữ liệu chính vượt ngưỡng 300 ms', time: '09/12/2026 08:10', ack: false },
  { id: 'AL-3', level: 'warn', text: 'Ổ đĩa đã dùng hơn 70%', time: '08/12/2026 22:00', ack: true },
  { id: 'AL-4', level: 'info', text: 'Đã hoàn tất sao lưu hằng ngày', time: '09/12/2026 02:00', ack: true },
];

// ===== Cài đặt =====
export const SETTINGS = {
  general: { companyName: 'Công ty CP [Tên công ty]', taxCode: '', address: '', email: '', phone: '', systemName: 'ERP Admin' },
  regional: { language: 'vi', timezone: 'Asia/Ho_Chi_Minh', dateFormat: 'DD/MM/YYYY', currency: 'VND', numberFormat: '1.234,56', weekStart: 'monday' },
  account: { minLength: 8, requireUpper: true, requireNumber: true, requireSymbol: false, expiryDays: 90, maxAttempts: 5, sessionMinutes: 30, singleSession: false, mfa: false },
  branding: { logoText: 'E', primaryColor: '#2B4FD8', density: 'comfortable', showFooter: true },
  preferences: { autoSave: true, confirmDelete: true, allowExport: true, maintenanceMode: false, auditRetentionDays: 365 },
  inapp: { enabled: true, showBadge: true, autoReadDays: 7, sound: false },
  storage: { provider: 'Lưu trữ nội bộ', quotaGb: 20, maxFileMb: 25, extensions: 'pdf, docx, xlsx, png, jpg', versioning: true, autoArchive: false },
};

export const NUMBERING = withIds([
  { name: 'Đơn mua hàng', prefix: 'PO', digits: 6, next: 1024, reset: 'Hằng năm', status: OK },
  { name: 'Đơn bán hàng', prefix: 'SO', digits: 6, next: 2310, reset: 'Hằng năm', status: OK },
  { name: 'Phiếu nhập kho', prefix: 'GR', digits: 6, next: 512, reset: 'Hằng năm', status: OK },
  { name: 'Hoá đơn', prefix: 'INV', digits: 7, next: 8801, reset: 'Không', status: OK },
], 'NUM');

export const CUSTOM_FIELDS = withIds([
  { entity: 'Người dùng', name: 'Số CCCD', type: 'Văn bản', required: 'Không', status: OK },
  { entity: 'Khách hàng', name: 'Nguồn khách hàng', type: 'Danh sách', required: 'Có', status: OK },
  { entity: 'Sản phẩm', name: 'Xuất xứ', type: 'Văn bản', required: 'Không', status: OK },
], 'CF');

// ===== Thông báo =====
export const NOTIF_EVENTS = [
  { id: 'approval', label: 'Có yêu cầu phê duyệt mới', inapp: true, email: true },
  { id: 'rejected', label: 'Yêu cầu của tôi bị từ chối', inapp: true, email: false },
  { id: 'newuser', label: 'Có tài khoản mới chờ duyệt', inapp: true, email: true },
  { id: 'loginfail', label: 'Phát hiện đăng nhập bất thường', inapp: true, email: true },
  { id: 'integration', label: 'Tích hợp đồng bộ lỗi', inapp: true, email: false },
  { id: 'storage', label: 'Dung lượng lưu trữ gần đầy', inapp: true, email: true },
  { id: 'perm', label: 'Phân quyền bị thay đổi', inapp: false, email: true },
];
export const EMAIL_TEMPLATES = [
  { id: 'welcome', name: 'Chào mừng người dùng mới', subject: 'Chào mừng bạn đến với {{he_thong}}',
    body: 'Xin chào {{ten_nguoi_dung}},\n\nTài khoản của bạn đã được tạo. Vui lòng đăng nhập và đổi mật khẩu ở lần đầu sử dụng.\n\nTrân trọng,\n{{he_thong}}', status: OK, updated: 'Mặc định' },
  { id: 'approval', name: 'Yêu cầu phê duyệt', subject: 'Bạn có yêu cầu cần phê duyệt',
    body: 'Xin chào {{ten_nguoi_dung}},\n\nCó một yêu cầu đang chờ bạn phê duyệt trên {{he_thong}}.\n\nTrân trọng.', status: OK, updated: 'Mặc định' },
  { id: 'reset', name: 'Đặt lại mật khẩu', subject: 'Yêu cầu đặt lại mật khẩu',
    body: 'Xin chào {{ten_nguoi_dung}},\n\nChúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nếu không phải bạn, hãy bỏ qua email này.\n\n{{he_thong}}', status: OK, updated: 'Mặc định' },
  { id: 'alert', name: 'Cảnh báo hệ thống', subject: 'Cảnh báo từ {{he_thong}}',
    body: 'Xin chào {{ten_nguoi_dung}},\n\nHệ thống vừa ghi nhận một cảnh báo cần bạn xem xét.\n\n{{he_thong}}', status: OK, updated: 'Mặc định' },
];

// ===== Tài liệu =====
export const DOC_CATEGORIES = withIds([
  { name: 'Hợp đồng', retention: 10, status: OK }, { name: 'Chứng từ kế toán', retention: 10, status: OK },
  { name: 'Biên bản', retention: 5, status: OK }, { name: 'Báo cáo nội bộ', retention: 3, status: OK },
], 'DC');
export const DOC_TEMPLATES = withIds([
  { name: 'Hợp đồng mua bán', category: 'Hợp đồng', format: 'DOCX', status: OK },
  { name: 'Biên bản bàn giao', category: 'Biên bản', format: 'DOCX', status: OK },
  { name: 'Phiếu đề nghị thanh toán', category: 'Chứng từ kế toán', format: 'XLSX', status: OK },
  { name: 'Báo cáo tháng', category: 'Báo cáo nội bộ', format: 'PDF', status: 'Ngừng hoạt động' },
], 'DT');