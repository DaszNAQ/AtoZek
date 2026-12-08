//data ảo, dùng để test giao diện, sau này sẽ xóa
export const demoUsers = [
  { id: 'U001', name: 'Nguyễn Văn An',  dept: 'Tài chính',  role: 'Finance Manager',    status: 'Hoạt động' },
  { id: 'U002', name: 'Trần Thị Bình',  dept: 'Nhân sự',    role: 'HR Manager',         status: 'Hoạt động' },
  { id: 'U003', name: 'Lê Hoàng Cường', dept: 'Kho vận',    role: 'Warehouse Manager',  status: 'Chờ duyệt' },
  { id: 'U004', name: 'Phạm Thu Dung',  dept: 'Kinh doanh', role: 'Sales Manager',      status: 'Hoạt động' },
  { id: 'U005', name: 'Võ Minh Em',     dept: 'Kế toán',    role: 'Auditor',            status: 'Ngừng hoạt động' },
  { id: 'U006', name: 'Đỗ Quang Huy',   dept: 'IT',         role: 'System Admin',       status: 'Hoạt động' },
  { id: 'U007', name: 'Bùi Thanh Lan',  dept: 'Kinh doanh', role: 'Employee',           status: 'Hoạt động' },
  { id: 'U008', name: 'Hồ Gia Khang',   dept: 'Kho vận',    role: 'Employee',           status: 'Chờ duyệt' },
];

export const notifications = [
  { id: 1, title: '[Số] yêu cầu phê duyệt đang chờ', time: '[Thời gian]', unread: true },
  { id: 2, title: 'Vai trò [Tên vai trò] vừa được cập nhật', time: '[Thời gian]', unread: true },
  { id: 3, title: 'Tích hợp [Tên dịch vụ] đồng bộ thất bại', time: '[Thời gian]', unread: false },
];