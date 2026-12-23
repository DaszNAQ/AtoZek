const NS = 'http://www.w3.org/2000/svg';
export const CHART_COLORS = ['#2B4FD8', '#7A8599'];

const s = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
};

// Biểu đồ đường: series = [{ name, values }]; label dùng làm mô tả cho trình đọc màn hình
export function lineChart({ labels, series, label }) {
  const W = 600, H = 220, L = 36, R = 12, T = 12, B = 28;
  const max = Math.max(...series.flatMap(x => x.values));
  const top = Math.ceil(max / 50) * 50 || 50;
  const x = i => L + i * (W - L - R) / (labels.length - 1);
  const y = v => T + (H - T - B) * (1 - v / top);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label, style: 'width:100%;height:auto' });

  for (let g = 0; g <= 4; g++) {
    const v = top * g / 4;
    svg.append(
      s('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: '#E2E7F0' }),
      s('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#5B6472' }, Math.round(v)));
  }
  labels.forEach((t, i) =>
    svg.append(s('text', { x: x(i), y: H - 8, 'text-anchor': 'middle', 'font-size': 12, fill: '#5B6472' }, t)));

  series.forEach((sr, si) => {
    const pts = sr.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
    if (si === 0) svg.append(s('polygon', { points: `${x(0)},${y(0)} ${pts} ${x(labels.length - 1)},${y(0)}`, fill: CHART_COLORS[0], opacity: 0.1 }));
    svg.append(s('polyline', {
      points: pts, fill: 'none', stroke: CHART_COLORS[si], 'stroke-width': si ? 2 : 3,
      'stroke-linejoin': 'round', ...(si ? { 'stroke-dasharray': '5 4' } : {})
    }));
    sr.values.forEach((v, i) =>
      svg.append(s('circle', { cx: x(i), cy: y(v), r: 3, fill: CHART_COLORS[si] }, s('title', {}, `${sr.name}: ${v}`))));
  });
  const wrap = document.createElement('div');
  wrap.className = 'chart';
  const table = document.createElement('table');
  table.className = 'sr-only';
  const caption = document.createElement('caption');
  caption.textContent = label;
  table.append(caption);
  const header = document.createElement('tr');
  ['Thời điểm', ...series.map(item => item.name)].forEach(text => {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = text;
    header.append(cell);
  });
  const thead = document.createElement('thead');
  thead.append(header);
  const tbody = document.createElement('tbody');
  labels.forEach((time, i) => {
    const row = document.createElement('tr');
    [time, ...series.map(item => item.values[i])].forEach((value, index) => {
      const cell = document.createElement(index === 0 ? 'th' : 'td');
      if (!index) cell.scope = 'row';
      cell.textContent = value;
      row.append(cell);
    });
    tbody.append(row);
  });
  table.append(thead, tbody);
  wrap.append(svg, table);
  return wrap;
}
