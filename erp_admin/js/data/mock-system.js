import { DEPARTMENTS } from './mock.js';

export const STATUS_OPTIONS = ['Hoạt động', 'Ngừng hoạt động'];
const ST = STATUS_OPTIONS;
const F = (key, label, extra = {}) => ({ key, label, ...extra });
const fCode = (label = 'Mã') => F('code', label, { required: true, unique: true });
const fName = (label = 'Tên') => F('name', label, { required: true });
const fStatus = F('status', 'Trạng thái', { type: 'select', options: ST, required: true, def: ST[0] });
const R = (code, name, extra = {}) => ({ code, name, status: ST[0], ...extra });
const seedHistory = [{ ts: 0, time: 'Khởi tạo', text: 'Dữ liệu mẫu' }];
const withIds = (rows, prefix) => rows.map((r, i) => ({ id: `${prefix}-${String(i + 1).padStart(3, '0')}`, ...r, history: seedHistory }));

// ===== Dữ liệu chủ: 12 nhóm =====
export const MASTER_CATEGORIES = [
    {
        id: 'customers', name: 'Khách hàng', noun: 'khách hàng', prefix: 'KH',
        fields: [fCode(), fName('Tên khách hàng'), F('email', 'Email', { type: 'email' }), F('phone', 'Điện thoại'),
        F('region', 'Khu vực', { type: 'select', options: ['Miền Bắc', 'Miền Trung', 'Miền Nam'] }), fStatus],
        rows: [
            R('KH001', 'Công ty TNHH Minh Phát', { email: 'lienhe@minhphat.example', phone: '0236 000 001', region: 'Miền Trung' }),
            R('KH002', 'Công ty CP Đại Dương', { email: 'info@daiduong.example', phone: '028 000 002', region: 'Miền Nam' }),
            R('KH003', 'CÔNG TY TNHH MINH PHÁT', { email: 'kinhdoanh@minhphat.example', phone: '0236 000 009', region: 'Miền Trung' }),
            R('KH004', 'Cửa hàng Hoa Mai', { email: 'hoamai@example.com', phone: '024 000 004', region: 'Miền Bắc' }),
        ]
    },
    {
        id: 'suppliers', name: 'Nhà cung cấp', noun: 'nhà cung cấp', prefix: 'NCC',
        fields: [fCode(), fName('Tên nhà cung cấp'), F('email', 'Email', { type: 'email' }), F('phone', 'Điện thoại'),
        F('term', 'Điều khoản', { type: 'select', options: ['Thanh toán ngay', 'Net 15', 'Net 30', 'Net 60'] }), fStatus],
        rows: [
            R('NCC001', 'Công ty TNHH Sao Mai', { email: 'sales@saomai.example', phone: '0236 111 001', term: 'Net 30' }),
            R('NCC002', 'Công ty CP Thành Công', { email: 'order@thanhcong.example', phone: '028 111 002', term: 'Net 15' }),
            R('NCC003', 'Nhà phân phối Bình An', { email: 'binhan@example.com', phone: '024 111 003', term: 'Thanh toán ngay' }),
        ]
    },
    {
        id: 'products', name: 'Sản phẩm', noun: 'sản phẩm', prefix: 'SP',
        fields: [fCode('Mã SKU'), fName('Tên sản phẩm'), F('uom', 'ĐVT', { type: 'select', options: ['Cái', 'Hộp', 'Thùng', 'Kg'], required: true, def: 'Cái' }),
        F('price', 'Đơn giá (₫)', { type: 'number' }), fStatus],
        rows: [
            R('SKU-1001', 'Bàn làm việc 1m2', { uom: 'Cái', price: 1850000 }),
            R('SKU-1002', 'Ghế xoay văn phòng', { uom: 'Cái', price: 1250000 }),
            R('SKU-1003', 'Giấy A4 (thùng 5 ream)', { uom: 'Thùng', price: 380000 }),
        ]
    },
    {
        id: 'materials', name: 'Vật tư', noun: 'vật tư', prefix: 'VT',
        fields: [fCode(), fName('Tên vật tư'), F('uom', 'ĐVT', { type: 'select', options: ['Cái', 'Kg', 'Mét', 'Lít'], required: true, def: 'Cái' }), fStatus],
        rows: [R('VT001', 'Thép tấm 2mm', { uom: 'Kg' }), R('VT002', 'Ống nhựa PVC 27mm', { uom: 'Mét' }), R('VT003', 'Sơn chống gỉ', { uom: 'Lít' })]
    },
    {
        id: 'employees', name: 'Nhân viên', noun: 'nhân viên', prefix: 'NV', derived: 'users',
        fields: [fCode('Mã NV'), fName('Họ và tên'), F('dept', 'Phòng ban', { type: 'select', options: DEPARTMENTS, required: true, def: DEPARTMENTS[0] }), fStatus],
        rows: [R('NV001', 'Nguyễn Văn An', { dept: 'Ban Giám đốc' }), R('NV002', 'Trần Thị Bình', { dept: 'Nhân sự' }), R('NV004', 'Phạm Thu Dung', { dept: 'Kinh doanh' })]
    },
    {
        id: 'assets', name: 'Tài sản', noun: 'tài sản', prefix: 'TS',
        fields: [fCode('Mã tài sản'), fName('Tên tài sản'), F('location', 'Vị trí'), fStatus],
        rows: [R('TS001', 'Máy chủ lưu trữ', { location: 'Phòng IT' }), R('TS002', 'Xe nâng 2 tấn', { location: 'Kho vận' }), R('TS003', 'Máy in màu A3', { location: 'Văn phòng tầng 2' })]
    },
    {
        id: 'warehouses', name: 'Kho hàng', noun: 'kho hàng', prefix: 'KHO',
        fields: [fCode('Mã kho'), fName('Tên kho'), F('address', 'Địa chỉ'), fStatus],
        rows: [R('KHO01', 'Kho trung tâm', { address: '[Địa chỉ kho]' }), R('KHO02', 'Kho Hà Nội', { address: '[Địa chỉ kho]' }), R('KHO03', 'Kho TP.HCM', { address: '[Địa chỉ kho]' })]
    },
    {
        id: 'uoms', name: 'Đơn vị tính', noun: 'đơn vị tính', prefix: 'DVT',
        fields: [fCode(), fName('Tên đơn vị'), fStatus],
            rows: [R('PCS', 'Cái'), R('BOX', 'Hộp'), R('KG', 'Kg'), R('CTN', 'Thùng'), R('M', 'Mét'), R('L', 'Lít')] 
    },
    {
        id: 'currencies', name: 'Tiền tệ', noun: 'tiền tệ', prefix: 'TT',
        fields: [fCode('Mã ISO'), fName('Tên tiền tệ'), F('symbol', 'Ký hiệu'), fStatus],
        rows: [R('VND', 'Đồng Việt Nam', { symbol: '₫' }), R('USD', 'Đô la Mỹ', { symbol: '$' }), R('EUR', 'Euro', { symbol: '€' })]
    },
    {
        id: 'taxes', name: 'Nhóm thuế', noun: 'nhóm thuế', prefix: 'THUE',
        fields: [fCode(), fName('Tên nhóm thuế'), F('rate', 'Thuế suất (%)', { type: 'number' }), fStatus],
        rows: [R('VAT0', 'Thuế GTGT 0%', { rate: 0 }), R('VAT5', 'Thuế GTGT 5%', { rate: 5 }), R('VAT8', 'Thuế GTGT 8%', { rate: 8 }), R('VAT10', 'Thuế GTGT 10%', { rate: 10 })]
    },
    {
        id: 'regions', name: 'Quốc gia & Khu vực', noun: 'khu vực', prefix: 'KV',
        fields: [fCode(), fName('Tên khu vực'), F('country', 'Quốc gia'), fStatus],
        rows: [R('VN-DN', 'Đà Nẵng', { country: 'Việt Nam' }), R('VN-HN', 'Hà Nội', { country: 'Việt Nam' }), R('VN-SG', 'TP. Hồ Chí Minh', { country: 'Việt Nam' })]
    },
    {
        id: 'terms', name: 'Điều khoản thanh toán', noun: 'điều khoản', prefix: 'DK',
        fields: [fCode(), fName('Tên điều khoản'), F('days', 'Số ngày', { type: 'number' }), fStatus],
        rows: [R('NOW', 'Thanh toán ngay', { days: 0 }), R('N15', 'Net 15', { days: 15 }), R('N30', 'Net 30', { days: 30 }), R('N60', 'Net 60', { days: 60 })]
    },
];

export const buildMaster = () => Object.fromEntries(MASTER_CATEGORIES.map(c => [c.id, withIds(c.rows, c.prefix)]));

// ===== Tổ chức =====
const N = (id, parent, type, name, code, head = '', costCenter = '', profitCenter = '') =>
    ({ id, parent, type, name, code, head, costCenter, profitCenter });

export const ORG = [
    N('org-root', null, 'company', 'Công ty CP [Tên công ty]', 'CTY', 'U001', '', 'PC01'),
    N('org-dn', 'org-root', 'branch', 'Trụ sở Đà Nẵng', 'CN-DN', 'U001', 'CC01'),
    N('org-hn', 'org-root', 'branch', 'Chi nhánh Hà Nội', 'CN-HN', '', 'CC02'),
    N('org-hcm', 'org-root', 'branch', 'Chi nhánh TP.HCM', 'CN-HCM', '', 'CC02'),
    N('org-bu-ops', 'org-root', 'bu', 'Khối Vận hành', 'BU-OPS', 'U003', 'CC03'),
    N('org-d-bgd', 'org-dn', 'department', 'Ban Giám đốc', 'BGD', 'U001', 'CC01'),
    N('org-d-tc', 'org-dn', 'department', 'Tài chính', 'TC', 'U007', 'CC01'),
    N('org-d-kt', 'org-dn', 'department', 'Kế toán', 'KT', '', 'CC01'),
    N('org-d-ns', 'org-dn', 'department', 'Nhân sự', 'NS', 'U002', 'CC01'),
    N('org-d-it', 'org-dn', 'department', 'IT', 'IT', 'U006', 'CC01'),
    N('org-d-mh', 'org-hn', 'department', 'Mua hàng', 'MH', 'U010', 'CC02'),
    N('org-d-kd', 'org-hcm', 'department', 'Kinh doanh', 'KD', 'U004', 'CC02', 'PC02'),
    N('org-d-kv', 'org-bu-ops', 'department', 'Kho vận', 'KV', 'U003', 'CC03'),
];

export const POSITIONS_SEED = withIds([
    { name: 'Giám đốc', level: 'Lãnh đạo', status: ST[0] },
    { name: 'Trưởng phòng', level: 'Quản lý', status: ST[0] },
    { name: 'Chuyên viên', level: 'Chuyên viên', status: ST[0] },
    { name: 'Nhân viên', level: 'Nhân viên', status: ST[0] },
    { name: 'Kiểm toán viên', level: 'Chuyên viên', status: ST[0] },
    { name: 'Quản trị hệ thống', level: 'Chuyên viên', status: ST[0] },
], 'CV');

export const CENTERS = withIds([
    { code: 'CC01', name: 'Chi phí quản lý', kind: 'Chi phí', owner: 'Bùi Thanh Lan', status: ST[0] },
    { code: 'CC02', name: 'Chi phí kinh doanh', kind: 'Chi phí', owner: 'Phạm Thu Dung', status: ST[0] },
    { code: 'CC03', name: 'Chi phí vận hành', kind: 'Chi phí', owner: 'Lê Hoàng Cường', status: ST[0] },
    { code: 'PC01', name: 'Lợi nhuận toàn công ty', kind: 'Lợi nhuận', owner: 'Nguyễn Văn An', status: ST[0] },
    { code: 'PC02', name: 'Lợi nhuận bán lẻ', kind: 'Lợi nhuận', owner: 'Phạm Thu Dung', status: ST[0] },
], 'TT');

// ===== Phân hệ =====
export const MODULE_CATS = [['core', 'Nghiệp vụ lõi'], ['ops', 'Vận hành'], ['biz', 'Quản lý kinh doanh'], ['intel', 'Phân tích & Quản trị'], ['ext', 'Mở rộng']];

const M = (id, name, cat, desc, deps = [], enabled = false, users = []) =>
    ({ id, name, cat, desc, deps, enabled, users, config: { displayName: name, maxUsers: 100, mobile: true } });

export const MODULES = [
    M('finance', 'Tài chính & Kế toán', 'core', 'Sổ cái, công nợ, thu chi và báo cáo tài chính.', [], true, ['U001', 'U007']),
    M('procurement', 'Mua hàng', 'core', 'Yêu cầu mua, đơn mua và quản lý nhà cung cấp.', ['finance', 'inventory'], true, ['U010']),
    M('sales', 'Bán hàng', 'core', 'Báo giá, đơn bán và quản lý khách hàng.', ['finance', 'inventory'], true, ['U004', 'U009', 'U014']),
    M('inventory', 'Tồn kho', 'core', 'Theo dõi tồn, nhập xuất và kiểm kê.', ['warehouse'], true, ['U003', 'U008']),
    M('warehouse', 'Kho', 'core', 'Quản lý kho, vị trí và sức chứa.', [], true, ['U003']),
    M('supply-chain', 'Chuỗi cung ứng', 'core', 'Hoạch định cung ứng và theo dõi giao nhận.', ['inventory', 'procurement']),
    M('manufacturing', 'Sản xuất', 'ops', 'Lệnh sản xuất, định mức nguyên vật liệu.', ['inventory']),
    M('quality', 'Quản lý chất lượng', 'ops', 'Kiểm tra chất lượng và xử lý không phù hợp.'),
    M('asset', 'Quản lý tài sản', 'ops', 'Sổ tài sản, khấu hao và kiểm kê tài sản.', ['finance']),
    M('maintenance', 'Bảo trì', 'ops', 'Kế hoạch và lệnh bảo trì thiết bị.', ['asset']),
    M('hrm', 'Nhân sự (HRM)', 'biz', 'Hồ sơ, chấm công, nghỉ phép và lương.', [], true, ['U002', 'U011']),
    M('crm', 'Quản lý khách hàng (CRM)', 'biz', 'Cơ hội kinh doanh, chăm sóc khách hàng.', [], true, ['U004']),
    M('customer-service', 'Dịch vụ khách hàng', 'biz', 'Tiếp nhận và xử lý yêu cầu hỗ trợ.', ['crm']),
    M('project', 'Quản lý dự án', 'biz', 'Kế hoạch, công việc và theo dõi tiến độ.'),
    M('plm', 'Vòng đời sản phẩm (PLM)', 'biz', 'Quản lý thiết kế và phiên bản sản phẩm.', ['manufacturing']),
    M('epm', 'Quản trị hiệu suất (EPM)', 'intel', 'Ngân sách, dự báo và theo dõi KPI.', ['finance']),
    M('bi', 'Phân tích kinh doanh (BI)', 'intel', 'Báo cáo, biểu đồ và bảng điều khiển phân tích.', [], true, ['U001', 'U006']),
    M('grc', 'Quản trị, rủi ro, tuân thủ (GRC)', 'intel', 'Chính sách, kiểm soát nội bộ và rủi ro.'),
    M('retail', 'Quản lý bán lẻ', 'ext', 'Điểm bán hàng và quản lý cửa hàng.', ['sales', 'inventory']),
    M('marketing', 'Marketing', 'ext', 'Chiến dịch, khách hàng tiềm năng.', ['crm']),
    M('contract', 'Quản lý hợp đồng', 'ext', 'Soạn thảo, theo dõi hiệu lực hợp đồng.'),
    M('subscription', 'Quản lý thuê bao', 'ext', 'Gói dịch vụ định kỳ và thanh toán lặp.', ['sales', 'finance']),
    M('fleet', 'Quản lý đội xe', 'ext', 'Phương tiện, lịch trình và chi phí vận tải.', ['asset']),
    M('ehs', 'An toàn, sức khoẻ, môi trường (EHS)', 'ext', 'Sự cố, kiểm tra an toàn và tuân thủ môi trường.'),
];

// ===== Quy trình phê duyệt =====
const T = s => Date.parse(s);
const hist = (iso, time, text) => ({ ts: T(iso), time, text });
const approval = (id, label, approvers, extra = {}) =>
    ({ id, type: 'approval', label, approvers, mode: 'single', delegate: '', escalateHours: '', escalateTo: 'director', ...extra });
const start = text => ({ id: 'start', type: 'start', label: 'Bắt đầu', text });
const end = { id: 'end', type: 'end', label: 'Hoàn tất', text: '' };

export const WORKFLOWS = [
    {
        id: 'wf-pr', name: 'Duyệt yêu cầu mua hàng', object: 'Mua hàng', status: 'active', updated: '05/12/2026 10:20',
        history: [hist('2026-12-05T10:20', '05/12/2026 10:20', 'Kích hoạt quy trình'), hist('2026-12-01T09:00', '01/12/2026 09:00', 'Tạo quy trình')],
        nodes: [
            start('Khi nhân viên gửi yêu cầu mua hàng'),
            approval('a1', 'Trưởng phòng duyệt', ['dept-manager']),
            approval('a2', 'Tài chính duyệt', ['finance-manager'], { delegate: 'U002', escalateHours: '24' }),
            { id: 'c1', type: 'condition', label: 'Giá trị lớn?', field: 'amount', op: '>', value: '50000000', falseTo: 'x1' },
            approval('a3', 'Giám đốc duyệt', ['director']),
            { id: 'x1', type: 'action', label: 'Tạo đơn mua hàng', text: 'Tự động tạo đơn mua hàng từ yêu cầu đã duyệt' },
            end,
        ]
    },
    {
        id: 'wf-leave', name: 'Duyệt đơn nghỉ phép', object: 'Nhân sự', status: 'active', updated: '03/12/2026 14:05',
        history: [hist('2026-12-03T14:05', '03/12/2026 14:05', 'Kích hoạt quy trình')],
        nodes: [start('Khi nhân viên gửi đơn nghỉ phép'), approval('a1', 'Trưởng phòng duyệt', ['dept-manager'], { escalateHours: '48' }),
        approval('a2', 'Nhân sự xác nhận', ['hr-manager']), end]
    },
    {
        id: 'wf-expense', name: 'Duyệt chi phí vượt định mức', object: 'Tài chính', status: 'draft', updated: '07/12/2026 16:30',
        history: [hist('2026-12-07T16:30', '07/12/2026 16:30', 'Tạo quy trình (bản nháp)')],
        nodes: [start('Khi chi phí vượt định mức'), approval('a1', 'Tài chính và Kiểm toán cùng duyệt', ['finance-manager', 'auditor'], { mode: 'all' }),
        { id: 'x1', type: 'action', label: 'Ghi nhận chi phí', text: 'Ghi nhận chi phí vào sổ' }, end]
    },
    {
        id: 'wf-user', name: 'Duyệt tài khoản mới', object: 'Hệ thống', status: 'active', updated: '02/12/2026 08:45',
        history: [hist('2026-12-02T08:45', '02/12/2026 08:45', 'Kích hoạt quy trình')],
        nodes: [start('Khi có tài khoản mới chờ duyệt'), approval('a1', 'Quản trị tổ chức duyệt', ['org-admin']),
        { id: 'x1', type: 'action', label: 'Kích hoạt tài khoản', text: 'Chuyển trạng thái tài khoản sang Hoạt động' }, end]
    },
];