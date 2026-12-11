import { h } from '../core/dom.js';
import { pageHeader, button, badge, kpiCard, tabs, emptyState } from '../components/ui.js';
import { createDataTable } from '../components/dataTable.js';
import { lineChart, CHART_COLORS } from '../components/chart.js';
import { toast } from '../components/toast.js';
import { alertsStore, nowStamp, logAction } from '../data/stores.js';
import { MONITOR } from '../data/mock-ops.js';

const LABEL = { ok: 'Bình thường', warn: 'Suy giảm', danger: 'Gián đoạn' };
const worst = list => (list.some(s => s.status === 'danger') ? 'danger' : list.some(s => s.status === 'warn') ? 'warn' : 'ok');
const jitter = (v, pct) => Math.round(v * (1 - pct + Math.random() * pct * 2));

export default {
  render() {
    const sim = structuredClone(MONITOR);
    let updated = nowStamp();
    const rp = {};
    const stamp = h('span', { class: 'muted', 'aria-live': 'polite' });
    const kpiBox = h('div', { class: 'grid-kpi' });

    const group = name => sim.services.filter(s => s.group === name);
    const avg = list => { const l = list.filter(s => s.status !== 'danger'); return l.length ? Math.round(l.reduce((a, s) => a + s.latency, 0) / l.length) : 0; };

    rp.kpi = () => {
      const card = (label, name) => {
        const list = group(name);
        return kpiCard({ label, value: LABEL[worst(list)], hint: `Độ trễ trung bình: ${avg(list)} ms` });
      };
      const okCount = sim.services.filter(s => s.status === 'ok').length;
      kpiBox.replaceChildren(card('Ứng dụng', 'Ứng dụng'), card('API', 'API'), card('Cơ sở dữ liệu', 'Cơ sở dữ liệu'),
        kpiCard({ label: 'Dịch vụ bình thường', value: `${okCount}/${sim.services.length}`, hint: 'Gồm cả dịch vụ nền' }));
      stamp.textContent = `Cập nhật lúc ${updated}`;
    };

    function refresh() {
      sim.services.forEach(s => { if (s.status !== 'danger') s.latency = Math.max(20, jitter(s.base, 0.15)); });
      sim.perf.api[6] = avg(group('API'));
      sim.perf.db[6] = sim.services.find(s => s.name === 'Cơ sở dữ liệu chính').latency;
      sim.resources = sim.resources.map(([n, v]) => [n, Math.min(98, Math.max(5, v + Math.round(Math.random() * 8 - 4)))]);
      updated = nowStamp();
      Object.values(rp).forEach(fn => fn());
      toast.show({ title: 'Đã làm mới dữ liệu mô phỏng' });
    }

    const servicesTab = () => {
      const t = createDataTable({
        rows: sim.services, pageSize: 10, searchKeys: ['name', 'group'],
        columns: [
          { key: 'name', label: 'Dịch vụ', sortable: true },
          { key: 'group', label: 'Nhóm', sortable: true },
          { key: 'status', label: 'Trạng thái', sortable: true, render: r => badge(LABEL[r.status], r.status) },
          { key: 'latency', label: 'Độ trễ', sortable: true, render: r => (r.status === 'danger' ? '—' : `${r.latency} ms`) },
          { key: 'uptime', label: 'Thời gian hoạt động (30 ngày)', sortable: true, render: r => `${r.uptime}%` },
        ],
      });
      rp.table = () => t.setRows(sim.services);
      return t.el;
    };

    const perfTab = () => {
      const box = h('div', { class: 'stack' });
      rp.perf = () => box.replaceChildren(
        h('section', { class: 'card' }, h('h2', { class: 'card__title' }, 'Thời gian phản hồi trong 24 giờ (ms)'),
          h('div', { class: 'chart-legend' }, h('span', {}, h('i', { class: 'swatch', style: `background:${CHART_COLORS[0]}` }), 'API'),
            h('span', {}, h('i', { class: 'swatch', style: `background:${CHART_COLORS[1]}` }), 'Cơ sở dữ liệu')),
          lineChart({ labels: sim.perf.labels, series: [{ name: 'API', values: sim.perf.api }, { name: 'Cơ sở dữ liệu', values: sim.perf.db }],
            label: 'Biểu đồ đường thời gian phản hồi của API và cơ sở dữ liệu trong 24 giờ' })),
        h('section', { class: 'card' }, h('h2', { class: 'card__title' }, 'Tài nguyên máy chủ'),
          ...sim.resources.map(([name, pct]) => h('div', { class: 'bar-row' }, name,
            h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: `width:${pct}%${pct > 70 ? ';background:#B26A00' : ''}` })), `${pct}%`)),
          h('p', { class: 'muted' }, 'Thanh màu cam là mức sử dụng trên 70%.')));
      rp.perf();
      return box;
    };

    const issuesTab = () => {
      const alertBox = h('section', { class: 'card' });
      const paintAlerts = () => {
        const list = alertsStore.get();
        const open = list.filter(a => !a.ack).length;
        alertBox.replaceChildren(
          h('div', { class: 'row' }, h('h2', { class: 'card__title', style: 'margin:0;flex:1' }, `Cảnh báo hệ thống (${open} chưa xác nhận)`),
            button('Xác nhận tất cả', { size: 'sm', disabled: !open, onClick: () => {
              alertsStore.update(l => l.map(a => ({ ...a, ack: true })));
              logAction('Xác nhận cảnh báo hệ thống', 'Tất cả');
              paintAlerts();
            } })),
          list.length ? h('ul', { class: 'plain-list' }, ...list.map(a => h('li', { class: 'list-row' },
            badge({ danger: 'Nghiêm trọng', warn: 'Cảnh báo', info: 'Thông tin' }[a.level], a.level),
            h('span', { class: 'grow' }, a.text), h('span', { class: 'muted' }, a.time),
            a.ack ? badge('Đã xác nhận', 'neutral')
              : button('Xác nhận', { size: 'sm', onClick: () => {
                alertsStore.update(l => l.map(x => (x.id === a.id ? { ...x, ack: true } : x)));
                logAction('Xác nhận cảnh báo hệ thống', a.text);
                paintAlerts();
              } }))))
            : emptyState({ title: 'Không có cảnh báo' }));
      };
      paintAlerts();

      const total = sim.errorTypes.reduce((a, [, n]) => a + n, 0);
      return h('div', { class: 'stack' }, alertBox,
        h('section', { class: 'card' }, h('h2', { class: 'card__title' }, `Thống kê lỗi 24 giờ qua (${total} lỗi)`),
          ...sim.errorTypes.map(([name, n]) => h('div', { class: 'bar-row' }, name,
            h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: `width:${(n / Math.max(...sim.errorTypes.map(x => x[1]))) * 100}%` })), n))),
        h('section', { class: 'card' }, h('h2', { class: 'card__title' }, 'Số lỗi theo ngày (7 ngày)'),
          lineChart({ labels: sim.errorTrend.labels, series: [{ name: 'Số lỗi', values: sim.errorTrend.values }], label: 'Biểu đồ đường số lỗi theo ngày trong 7 ngày' })));
    };

    rp.kpi();
    return h('div', { class: 'stack' },
      pageHeader({ title: 'Giám sát hệ thống', description: 'Tình trạng ứng dụng, API, cơ sở dữ liệu, hiệu năng, lỗi và cảnh báo.',
        actions: [stamp, button('Làm mới', { onClick: refresh })] }),
      h('div', { class: 'notice', role: 'note' }, 'Toàn bộ số liệu ở trang này là dữ liệu mô phỏng, không phản ánh hệ thống thật.'),
      kpiBox,
      tabs([{ label: 'Sức khoẻ dịch vụ', render: servicesTab }, { label: 'Hiệu năng', render: perfTab }, { label: 'Lỗi & cảnh báo', render: issuesTab }]));
  },
};