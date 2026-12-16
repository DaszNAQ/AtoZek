import { toast } from './toast.js';
import { logBlocked } from '../data/stores.js';

// Thao tác bị từ chối: vừa báo người dùng, vừa ghi nhật ký với kết quả "Thất bại".
export function blocked(action, target, message, title = 'Không thể thực hiện') {
  logBlocked(action, target, message);
  toast.show({ type: 'error', title, message });
}