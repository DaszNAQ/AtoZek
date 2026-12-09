// ===== Hằng số dùng chung =====
export const ACTIONS = [
  { id: 'view', label: 'Xem' }, { id: 'create', label: 'Tạo' }, { id: 'edit', label: 'Sửa' },
  { id: 'delete', label: 'Xoá' }, { id: 'approve', label: 'Duyệt' }, { id: 'reject', label: 'Từ chối' },
  { id: 'export', label: 'Xuất' }, { id: 'import', label: 'Nhập' }, { id: 'print', label: 'In' },
];
export const DEPARTMENTS = ['Ban Giám đốc', 'Tài chính', 'Kế toán', 'Kinh doanh', 'Nhân sự', 'Kho vận', 'Mua hàng', 'IT'];
export const POSITIONS = ['Giám đốc', 'Trưởng phòng', 'Chuyên viên', 'Nhân viên', 'Kiểm toán viên', 'Quản trị hệ thống'];
export const BRANCHES = ['Trụ sở Đà Nẵng', 'Chi nhánh Hà Nội', 'Chi nhánh TP.HCM'];
export const SCOPES = [
  { id: 'company', label: 'Toàn công ty' }, { id: 'branch', label: 'Theo chi nhánh' },
  { id: 'department', label: 'Theo phòng ban' }, { id: 'self', label: 'Chỉ dữ liệu cá nhân' },
];

// ===== Cây quyền: PHÂN HỆ → PHÂN HỆ CON → MENU → CHỨC NĂNG (× HÀNH ĐỘNG) =====
const fn = (id, name) => ({ id, name });
const mn = (id, name, funcs) => ({ id, name, funcs });
const sub = (id, name, menus) => ({ id, name, menus });
const mod = (id, name, subs) => ({ id, name, subs });

export const PERMISSION_TREE = [
  mod('fin', 'Tài chính & Kế toán', [
    sub('fin.gl', 'Sổ cái', [mn('fin.gl.journal', 'Bút toán', [fn('fin.gl.journal.entry', 'Chứng từ ghi sổ'), fn('fin.gl.journal.close', 'Khoá sổ kỳ')])]),
    sub('fin.ap', 'Công nợ phải trả', [mn('fin.ap.invoice', 'Hoá đơn mua', [fn('fin.ap.invoice.manage', 'Quản lý hoá đơn'), fn('fin.ap.invoice.pay', 'Thanh toán')])]),
  ]),
  mod('pur', 'Mua hàng', [
    sub('pur.order', 'Đơn mua', [mn('pur.order.req', 'Yêu cầu mua', [fn('pur.order.req.manage', 'Yêu cầu mua hàng')]), mn('pur.order.po', 'Đơn mua hàng', [fn('pur.order.po.manage', 'Đơn mua hàng')])]),
    sub('pur.supplier', 'Nhà cung cấp', [mn('pur.supplier.list', 'Danh bạ', [fn('pur.supplier.list.manage', 'Hồ sơ nhà cung cấp')])]),
  ]),
  mod('sal', 'Bán hàng', [
    sub('sal.order', 'Đơn bán', [mn('sal.order.quote', 'Báo giá', [fn('sal.order.quote.manage', 'Báo giá')]), mn('sal.order.so', 'Đơn hàng', [fn('sal.order.so.manage', 'Đơn bán hàng')])]),
    sub('sal.customer', 'Khách hàng', [mn('sal.customer.list', 'Danh bạ', [fn('sal.customer.list.manage', 'Hồ sơ khách hàng')])]),
  ]),
  mod('inv', 'Kho & Tồn kho', [
    sub('inv.stock', 'Tồn kho', [mn('inv.stock.balance', 'Số dư', [fn('inv.stock.balance.view', 'Tồn theo kho')])]),
    sub('inv.doc', 'Phiếu kho', [mn('inv.doc.move', 'Nhập xuất', [fn('inv.doc.move.receipt', 'Phiếu nhập'), fn('inv.doc.move.issue', 'Phiếu xuất'), fn('inv.doc.move.stocktake', 'Kiểm kê')])]),
  ]),
  mod('hr', 'Nhân sự', [
    sub('hr.profile', 'Hồ sơ', [mn('hr.profile.emp', 'Nhân viên', [fn('hr.profile.emp.manage', 'Hồ sơ nhân viên')])]),
    sub('hr.pay', 'Chấm công & Lương', [mn('hr.pay.att', 'Chấm công', [fn('hr.pay.att.manage', 'Bảng chấm công')]), mn('hr.pay.payroll', 'Bảng lương', [fn('hr.pay.payroll.manage', 'Tính lương')])]),
  ]),
];

export const ALL_FUNCS = PERMISSION_TREE.flatMap(m => m.subs.flatMap(s => s.menus.flatMap(menu =>
  menu.funcs.map(f => ({ id: f.id, name: f.name, moduleId: m.id, path: `${m.name} › ${s.name} › ${menu.name} › ${f.name}` })))));

// ===== Vai trò mặc định =====
const ALLA = ACTIONS.map(a => a.id);
const grant = (prefixes, actions) => Object.fromEntries(
  ALL_FUNCS.filter(f => prefixes.some(p => f.id.startsWith(p))).map(f => [f.id, [...actions]]));
const MGR = ['view', 'create', 'edit', 'approve', 'reject', 'export', 'print'];
const role = (id, name, desc, perms, system = false, level = 'company') =>
  ({ id, name, desc, system, perms, scope: { level, departments: [], branches: [] } });

export const ROLES = [
  role('super-admin', 'Super Admin', 'Toàn quyền hệ thống, không thể chỉnh sửa', grant([''], ALLA), true),
  role('system-admin', 'System Admin', 'Quản trị cấu hình và vận hành hệ thống', grant([''], ['view', 'create', 'edit', 'delete', 'export', 'import', 'print']), true),
  role('org-admin', 'Organization Admin', 'Quản lý cơ cấu tổ chức và nhân sự', grant(['hr'], ALLA), true),
  role('dept-manager', 'Department Manager', 'Xem và phê duyệt trong phòng ban', grant([''], ['view', 'approve', 'reject', 'export']), true, 'department'),
  role('finance-manager', 'Finance Manager', 'Quản lý tài chính, kế toán', { ...grant(['pur'], ['view']), ...grant(['fin'], MGR) }),
  role('sales-manager', 'Sales Manager', 'Quản lý bán hàng và khách hàng', { ...grant(['inv'], ['view']), ...grant(['sal'], MGR) }),
  role('hr-manager', 'HR Manager', 'Quản lý hồ sơ, chấm công, lương', grant(['hr'], MGR)),
  role('warehouse-manager', 'Warehouse Manager', 'Quản lý kho và tồn kho', { ...grant(['pur'], ['view']), ...grant(['inv'], MGR) }),
  role('employee', 'Employee', 'Nhân viên, chỉ xem dữ liệu được giao', { ...grant(['sal'], ['view']), ...grant(['inv'], ['view']) }, true, 'self'),
  role('auditor', 'Auditor', 'Kiểm toán: chỉ xem và xuất dữ liệu', grant([''], ['view', 'export']), true),
];

// ===== Người dùng =====
const U = (id, name, email, phone, empId, dept, position, manager, roles, status, lastLogin, created) =>
  ({ id, name, email, phone, empId, dept, position, manager, roles, status, lastLogin, created, overrides: [] });

export const USERS = [
  U('U001', 'Nguyễn Văn An', 'an.nguyen@example.com', '0905000001', 'NV001', 'Ban Giám đốc', 'Giám đốc', '', ['super-admin'], 'active', '2026-12-09 08:12', '2024-01-15'),
  U('U002', 'Trần Thị Bình', 'binh.tran@example.com', '0905000002', 'NV002', 'Nhân sự', 'Trưởng phòng', 'U001', ['hr-manager', 'dept-manager'], 'active', '2026-12-09 07:55', '2024-02-01'),
  U('U003', 'Lê Hoàng Cường', 'cuong.le@example.com', '0905000003', 'NV003', 'Kho vận', 'Trưởng phòng', 'U001', ['warehouse-manager'], 'active', '2026-12-08 17:40', '2024-02-20'),
  U('U004', 'Phạm Thu Dung', 'dung.pham@example.com', '0905000004', 'NV004', 'Kinh doanh', 'Trưởng phòng', 'U001', ['sales-manager'], 'active', '2026-12-09 08:30', '2024-03-05'),
  U('U005', 'Võ Minh Em', 'em.vo@example.com', '0905000005', 'NV005', 'Kế toán', 'Kiểm toán viên', 'U007', ['auditor'], 'inactive', '2026-10-02 09:10', '2024-03-18'),
  U('U006', 'Đỗ Quang Huy', 'huy.do@example.com', '0905000006', 'NV006', 'IT', 'Quản trị hệ thống', 'U001', ['system-admin'], 'active', '2026-12-09 06:58', '2024-04-02'),
  U('U007', 'Bùi Thanh Lan', 'lan.bui@example.com', '0905000007', 'NV007', 'Tài chính', 'Trưởng phòng', 'U001', ['finance-manager', 'dept-manager'], 'active', '2026-12-09 08:05', '2024-04-22'),
  U('U008', 'Hồ Gia Khang', 'khang.ho@example.com', '0905000008', 'NV008', 'Kho vận', 'Nhân viên', 'U003', ['employee'], 'pending', '—', '2026-12-07'),
  U('U009', 'Ngô Mai Phương', 'phuong.ngo@example.com', '0905000009', 'NV009', 'Kinh doanh', 'Nhân viên', 'U004', ['employee'], 'active', '2026-12-08 16:20', '2025-01-10'),
  U('U010', 'Đặng Quốc Việt', 'viet.dang@example.com', '0905000010', 'NV010', 'Mua hàng', 'Chuyên viên', 'U007', ['employee'], 'active', '2026-12-09 07:40', '2025-02-14'),
  U('U011', 'Lý Thuỳ Trang', 'trang.ly@example.com', '0905000011', 'NV011', 'Nhân sự', 'Chuyên viên', 'U002', ['employee'], 'active', '2026-12-05 11:00', '2025-03-03'),
  U('U012', 'Trịnh Công Sơn', 'son.trinh@example.com', '0905000012', 'NV012', 'IT', 'Chuyên viên', 'U006', ['employee'], 'inactive', '2026-09-12 14:25', '2025-05-19'),
  U('U013', 'Phan Bảo Ngọc', 'ngoc.phan@example.com', '0905000013', 'NV013', 'Kế toán', 'Nhân viên', 'U007', ['employee'], 'pending', '—', '2026-12-08'),
  U('U014', 'Vũ Đình Tuấn', 'tuan.vu@example.com', '0905000014', 'NV014', 'Kinh doanh', 'Nhân viên', 'U004', ['employee'], 'active', '2026-12-09 08:01', '2025-06-30'),
];

export const SEED_ACTIVITY = [
  { id: 1, time: '09/12/2026 08:20', actor: 'Quản trị viên', action: 'Tạo người dùng', target: 'Phan Bảo Ngọc' },
  { id: 2, time: '08/12/2026 16:45', actor: 'Quản trị viên', action: 'Cập nhật phân quyền', target: 'Finance Manager' },
  { id: 3, time: '08/12/2026 11:10', actor: 'Quản trị viên', action: 'Vô hiệu hoá người dùng', target: 'Trịnh Công Sơn' },
  { id: 4, time: '07/12/2026 09:30', actor: 'Quản trị viên', action: 'Tạo người dùng', target: 'Hồ Gia Khang' },
];

// ===== Dữ liệu mô phỏng cho Dashboard (không phải số liệu thật) =====
export const DASH = {
  logins: {
    labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
    series: [
      { name: 'Lượt đăng nhập', values: [120, 150, 138, 170, 162, 64, 48] },
      { name: 'Người dùng hoạt động', values: [86, 102, 97, 118, 110, 40, 31] },
    ],
  },
  modules: { active: 14, total: 23 },
  moduleUsage: [['Bán hàng', 92], ['Kho & Tồn kho', 81], ['Tài chính & Kế toán', 74], ['Mua hàng', 63], ['Nhân sự', 48]],
  health: [['Ứng dụng', 'ok', 'Bình thường'], ['API', 'ok', 'Bình thường'], ['Cơ sở dữ liệu', 'warn', 'Độ trễ cao'], ['Dịch vụ email', 'ok', 'Bình thường']],
  alerts: [
    { tone: 'danger', text: 'Tích hợp thanh toán đồng bộ thất bại 3 lần liên tiếp' },
    { tone: 'warn', text: 'Dung lượng lưu trữ tài liệu đã dùng hơn 80%' },
    { tone: 'info', text: 'Có bản cập nhật cấu hình bảo mật chờ áp dụng' },
  ],
  recent: [
    ['Trần Thị Bình', 'đăng nhập hệ thống', '07:55'],
    ['Bùi Thanh Lan', 'duyệt đơn mua hàng', '08:05'],
    ['Phạm Thu Dung', 'xuất báo cáo doanh thu', '08:30'],
    ['Đỗ Quang Huy', 'đổi mật khẩu', '06:58'],
    ['Lê Hoàng Cường', 'đăng nhập từ thiết bị mới', 'Hôm qua'],
  ],
};

// ===== Dữ liệu cũ của Phase 1 (trang thư viện component còn dùng) =====
export const demoUsers = [
  { id: 'U001', name: 'Nguyễn Văn An',  dept: 'Tài chính',  role: 'Finance Manager',   status: 'Hoạt động' },
  { id: 'U002', name: 'Trần Thị Bình',  dept: 'Nhân sự',    role: 'HR Manager',        status: 'Hoạt động' },
  { id: 'U003', name: 'Lê Hoàng Cường', dept: 'Kho vận',    role: 'Warehouse Manager', status: 'Chờ duyệt' },
  { id: 'U004', name: 'Phạm Thu Dung',  dept: 'Kinh doanh', role: 'Sales Manager',     status: 'Hoạt động' },
  { id: 'U005', name: 'Võ Minh Em',     dept: 'Kế toán',    role: 'Auditor',           status: 'Ngừng hoạt động' },
  { id: 'U006', name: 'Đỗ Quang Huy',   dept: 'IT',         role: 'System Admin',      status: 'Hoạt động' },
  { id: 'U007', name: 'Bùi Thanh Lan',  dept: 'Kinh doanh', role: 'Employee',          status: 'Hoạt động' },
  { id: 'U008', name: 'Hồ Gia Khang',   dept: 'Kho vận',    role: 'Employee',          status: 'Chờ duyệt' },
];

export const notifications = [
  { id: 1, title: '2 tài khoản mới đang chờ phê duyệt', time: 'Hôm nay', unread: true },
  { id: 2, title: 'Vai trò Finance Manager vừa được cập nhật', time: 'Hôm qua', unread: true },
  { id: 3, title: 'Tích hợp thanh toán đồng bộ thất bại', time: '2 ngày trước', unread: false },
];