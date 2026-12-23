# Hướng nối API

Ứng dụng đang dùng dữ liệu mô phỏng trong `js/data/stores.js` và localStorage.
Các trang nên gọi hàm dịch vụ đồng bộ, nhận dữ liệu sao chép hoặc `Result`.
`js/services/master-data.js` hiện là dịch vụ mẫu cho nhóm dữ liệu chủ.
Khi nối API, thay phần đọc/ghi store trong dịch vụ bằng adapter HTTP bất đồng bộ.
Sau đó cập nhật các call site để dùng `await` và xử lý trạng thái tải/lỗi.
Giữ quy tắc nghiệp vụ và ghi nhật ký trong services; UI vẫn giữ modal, toast và xác nhận.
Không lưu mật khẩu, token hay bí mật trong localStorage.
