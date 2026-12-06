// Bộ chọn kỳ / bộ lọc trạng thái: bấm nút nào thì nút đó được chọn
const range = document.getElementById('range');
if (range) {
  range.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    range.querySelectorAll('button')
      .forEach(b => b.setAttribute('aria-pressed', b === btn));
  });
}

// Chọn tất cả các dòng trong bảng
const checkAll = document.getElementById('check-all');
if (checkAll) {
  checkAll.addEventListener('change', () => {
    document.querySelectorAll('.check-row')
      .forEach(c => (c.checked = checkAll.checked));
  });
}