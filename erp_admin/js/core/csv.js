// Xuất CSV (có BOM để Excel đọc đúng tiếng Việt). Ký tự đầu = + - @ được vô hiệu để tránh chèn công thức.
const esc = v => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadCsv(filename, columns, rows) {
  const lines = [
    columns.map(c => esc(c.label)).join(','),
    ...rows.map(r => columns.map(c => esc(c.value(r))).join(',')),
  ];
  const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}