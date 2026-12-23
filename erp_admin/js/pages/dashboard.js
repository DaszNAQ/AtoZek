import { h } from '../core/dom.js';
import { pageHeader, button, badge, kpiCard, avatar, emptyState } from '../components/ui.js';
import { lineChart, CHART_COLORS } from '../components/chart.js';
import { toast } from '../components/toast.js';
import { confirmDialog } from '../components/modal.js';
import { usersStore, rolesStore, auditStore, modulesStore, logAction, resetDemo } from '../data/stores.js';
import { DASH } from '../data/mock.js';

const card = (title, cls, ...kids) =>
  h('section', { class: `card ${cls}` }, h('h2', { class: 'card__title' }, title), ...kids);

export default {
  render() {
    const root = h('div', { class: 'stack' });

    function decide(user, status, label) {
      usersStore.update(l => l.map(u => (u.id === user.id ? { ...u, status } : u)));
      logAction(label, user.name);
      toast.show({ type: 'success', title: `${label}: ${user.name}` });
      paint();
    }

    function build() {
      const users = usersStore.get();
      const pending = users.filter(u => u.status === 'pending');
      const count = st => users.filter(u => u.status === st).length;

      const kpis = [
        ['Tổng người dùng', users.length, 'Tất cả tài khoản'],
        ['Đang hoạt động', count('active'), 'Tài khoản đang dùng'],
        ['Ngừng hoạt động', count('inactive'), 'Tài khoản bị vô hiệu'],
        ['Phân hệ đang bật', `${modulesStore.get().filter(m => m.enabled).length}/${modulesStore.get().length}`, 'Theo trang Quản lý phân hệ'],        ['Vai trò', rolesStore.get().length, 'Gồm vai trò hệ thống'],
        ['Chờ phê duyệt', pending.length, 'Tài khoản mới'],
        ['Cảnh báo hệ thống', DASH.alerts.length, 'Dữ liệu mô phỏng'],
      ];

      const pendingList = pending.length
        ? h('ul', { class: 'plain-list' }, ...pending.map(u => h('li', { class: 'list-row' },
            avatar(u.name), h('div', { class: 'grow' }, h('div', { class: 'strong' }, u.name), h('div', { class: 'muted' }, `${u.dept} · ${u.position}`)),
            button('Duyệt', { size: 'sm', variant: 'primary', onClick: () => decide(u, 'active', 'Duyệt tài khoản') }),
            button('Từ chối', { size: 'sm', onClick: () => decide(u, 'inactive', 'Từ chối tài khoản') }))))
        : emptyState({ title: 'Không có việc cần xử lý', message: 'Mọi tài khoản đều đã được duyệt.' });

      const activity = [...auditStore.get()].sort((a, b) => b.ts - a.ts).slice(0, 6);
      
      return [
        pageHeader({
          title: 'Bảng điều khiển',
          description: 'Tổng quan quản trị. Một số số liệu là dữ liệu mô phỏng.',
          actions: [button('Khôi phục dữ liệu mẫu', { onClick: async () => {
            const ok = await confirmDialog({ title: 'Khôi phục dữ liệu mẫu', message: 'Mọi thay đổi người dùng, vai trò sẽ bị xoá và trở về dữ liệu ban đầu.', confirmLabel: 'Khôi phục', danger: true });
            if (ok) resetDemo();
          } })],
        }),
        h('div', { class: 'grid-kpi' }, ...kpis.map(([label, value, hint]) => kpiCard({ label, value, hint }))),

        h('div', { class: 'dash-grid' },
          card('Hoạt động người dùng (7 ngày)', 'col-8',
            h('div', { class: 'chart-legend' }, ...DASH.logins.series.map((sr, i) =>
              h('span', {}, h('i', { class: 'swatch', style: `background:${CHART_COLORS[i]}` }), sr.name))),
            lineChart({ labels: DASH.logins.labels, series: DASH.logins.series, label: 'Biểu đồ đường lượt đăng nhập và người dùng hoạt động trong 7 ngày' })),

          card('Tình trạng hệ thống', 'col-4',
            h('ul', { class: 'plain-list' }, ...DASH.health.map(([name, tone, text]) =>
              h('li', { class: 'list-row' }, h('span', { class: 'grow' }, name), badge(text, tone)))),
            h('p', { class: 'muted' }, 'Dữ liệu mô phỏng.')),

          card('Mức sử dụng theo phân hệ', 'col-6',
            ...DASH.moduleUsage.map(([name, pct]) => h('div', { class: 'bar-row' },
              name, h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: `width:${pct}%` })), `${pct}%`))),

          card('Việc cần xử lý', 'col-6', pendingList),

          card('Hoạt động gần đây', 'col-4',
            h('ul', { class: 'plain-list' }, ...DASH.recent.map(([who, what, when]) =>
              h('li', { class: 'list-row' }, avatar(who, 'sm'),
                h('span', { class: 'grow' }, h('strong', {}, who), ` ${what}`), h('span', { class: 'muted' }, when))))),

          card('Thao tác quản trị gần đây', 'col-8',
            h('div', { class: 'table-wrap', role: 'region', 'aria-label': 'B\u1ea3ng ho\u1ea1t \u0111\u1ed9ng', tabindex: '0' }, h('table', { class: 'table' },
              h('thead', {}, h('tr', {}, ...['Thời gian', 'Người thực hiện', 'Hành động', 'Đối tượng'].map(t => h('th', { scope: 'col' }, t)))),
              h('tbody', {}, ...activity.map(a => h('tr', {}, h('td', {}, a.time), h('td', {}, a.actor), h('td', {}, a.action), h('td', {}, a.target))))))),

          card('Thông báo hệ thống', 'col-12',
            h('ul', { class: 'plain-list' }, ...DASH.alerts.map(a =>
              h('li', { class: 'list-row' }, badge({ danger: 'Nghiêm trọng', warn: 'Cảnh báo', info: 'Thông tin' }[a.tone], a.tone), h('span', { class: 'grow' }, a.text))))),
        ),
      ];
    }

    function paint() { root.replaceChildren(...build()); }
    paint();
    return root;
  },
};
