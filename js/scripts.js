// ---- Dữ liệu mẫu: thay bằng kết quả gọi API của bạn ----
const kpis = [
  { label: 'Doanh thu',        value: '₫ [số liệu]', delta: '[±%]', tone: 'ok' },
  { label: 'Đơn hàng',         value: '[số]',        delta: '[±%]', tone: 'ok' },
  { label: 'Giá trị tồn kho',  value: '₫ [số liệu]', delta: '[±%]', tone: 'wn' },
  { label: 'Công nợ phải thu', value: '₫ [số liệu]', delta: '[±%]', tone: 'bd' },
];

const orders = [
  { id: '[#Mã]', customer: '[Khách hàng]', channel: '[Kênh]', date: '[Ngày]', status: 'Đã giao',        tone: 'ok', total: '₫ [—]' },
  { id: '[#Mã]', customer: '[Khách hàng]', channel: '[Kênh]', date: '[Ngày]', status: 'Đang xử lý',     tone: 'in', total: '₫ [—]' },
  { id: '[#Mã]', customer: '[Khách hàng]', channel: '[Kênh]', date: '[Ngày]', status: 'Chờ thanh toán', tone: 'wn', total: '₫ [—]' },
];

// Chống chèn HTML khi dữ liệu đến từ người dùng/server
const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function renderKpis(list) {
  document.getElementById('kpis').innerHTML = list.map(k => `
    <article class="card">
      <div class="muted">${esc(k.label)}</div>
      <div class="kpi-value">${esc(k.value)}</div>
      <div class="kpi-foot">
        <span class="badge ${esc(k.tone)}">${esc(k.delta)}</span>
        <span class="muted">so với kỳ trước</span>
      </div>
    </article>`).join('');
}

function renderOrders(list) {
  document.getElementById('orders').innerHTML = list.map(o => `
    <tr>
      <td>${esc(o.id)}</td>
      <td>${esc(o.customer)}</td>
      <td>${esc(o.channel)}</td>
      <td>${esc(o.date)}</td>
      <td><span class="badge ${esc(o.tone)}">${esc(o.status)}</span></td>
      <td>${esc(o.total)}</td>
    </tr>`).join('');
}

// Bộ chọn kỳ: đổi trạng thái nút, rồi gọi API theo data-range
document.getElementById('range').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  document.querySelectorAll('#range button')
    .forEach(b => b.setAttribute('aria-pressed', b === btn));
  // loadDashboard(btn.dataset.range);
});

// Khởi tạo
renderKpis(kpis);
renderOrders(orders);