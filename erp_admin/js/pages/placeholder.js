import { h } from '../core/dom.js';
import { pageHeader, emptyState } from '../components/ui.js';

export default {
  render({ meta }) {
    const item = meta?.item;
    return h('div', {},
      pageHeader({ title: item?.label ?? 'Không tìm thấy trang' }),
      emptyState({
        title: item ? `Màn hình này sẽ được xây dựng ở Phase ${item.phase}` : 'Đường dẫn không tồn tại',
        message: item
          ? 'Khung giao diện đã sẵn sàng. Bạn có thể xem thư viện component để kiểm tra giao diện chung.'
          : 'Hãy chọn một mục trong menu bên trái.',
        action: item ? h('a', { class: 'btn', href: '#/components' }, 'Xem thư viện component') : null,
      }));
  },
};