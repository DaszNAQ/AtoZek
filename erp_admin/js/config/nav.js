// Cấu trúc menu duy nhất của hệ thống. `phase` cho biết giai đoạn sẽ làm màn hình đó.
export const NAV = [
  { label: 'Tổng quan', items: [
    { label: 'Bảng điều khiển', icon: 'dashboard', path: '/dashboard', phase: 2 },
  ]},
  { label: 'Quản lý truy cập', items: [
    { label: 'Quản lý người dùng', icon: 'users', path: '/users', phase: 2 },
    { label: 'Vai trò & Phân quyền', icon: 'shield', path: '/roles', phase: 2 },
  ]},
  { label: 'Quản lý hệ thống', items: [
    { label: 'Quản lý tổ chức', icon: 'building', path: '/organization', phase: 3 },
    { label: 'Quản lý phân hệ', icon: 'modules', path: '/modules', phase: 3 },
    { label: 'Quản lý dữ liệu chủ', icon: 'database', path: '/master-data', phase: 3 },
    { label: 'Quản lý quy trình', icon: 'workflow', path: '/workflows', phase: 3 },
  ]},
  { label: 'Giám sát', items: [
    { label: 'Nhật ký kiểm toán', icon: 'log', path: '/audit-logs', phase: 4 },
    { label: 'Giám sát hệ thống', icon: 'activity', path: '/monitoring', phase: 4 },
    { label: 'Quản lý tích hợp', icon: 'plug', path: '/integrations', phase: 4 },
  ]},
  { label: 'Cấu hình', items: [
    { label: 'Cài đặt hệ thống', icon: 'settings', path: '/settings', phase: 4 },
    { label: 'Cài đặt thông báo', icon: 'bell', path: '/notification-settings', phase: 4 },
    { label: 'Quản lý tài liệu', icon: 'doc', path: '/documents', phase: 4 },
  ]},
];

export function findRoute(path) {
  for (const group of NAV) {
    const item = group.items.find(i => i.path === path);
    if (item) return { group, item };
  }
  return null;
}