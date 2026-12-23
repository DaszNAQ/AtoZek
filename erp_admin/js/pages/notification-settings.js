import { h } from '../core/dom.js';
import { pageHeader, button, badge, tabs } from '../components/ui.js';
import { createDataTable } from '../components/dataTable.js';
import { createSettingsForm } from '../components/settingsForm.js';
import { openModal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, selectField, validateAll } from '../components/form.js';
import { notifPrefsStore, templatesStore, settingsStore, logAction, nowStamp } from '../data/stores.js';
import { EMAIL_TEMPLATES } from '../data/mock-ops.js';

// ---------- Tab 1: tuỳ chọn thông báo (ma trận sự kiện × kênh) ----------
function prefsTab() {
  let draft = structuredClone(notifPrefsStore.get());
  const box = h('div', { class: 'stack' });
  const saveBtn = button('Lưu thay đổi', { variant: 'primary', onClick: save });
  const resetBtn = button('Đặt lại', { onClick: () => { draft = structuredClone(notifPrefsStore.get()); paint(); } });
  const note = h('span', { class: 'muted', 'aria-live': 'polite' });
  const dirty = () => JSON.stringify(draft) !== JSON.stringify(notifPrefsStore.get());
  const sync = () => { const d = dirty(); saveBtn.disabled = !d; resetBtn.disabled = !d; note.textContent = d ? 'Có thay đổi chưa lưu' : ''; };

  function save() {
    notifPrefsStore.set(structuredClone(draft));
    logAction('Cập nhật tuỳ chọn thông báo', 'Sự kiện và kênh');
    toast.show({ type: 'success', title: 'Đã lưu tuỳ chọn thông báo' });
    sync();
  }

  function paint() {
    const cb = (e, key, label) => h('input', { type: 'checkbox', checked: e[key], 'aria-label': `${e.label}: ${label}`,
      onchange: ev => { e[key] = ev.target.checked; sync(); } });
    box.replaceChildren(
      h('div', { class: 'table-wrap', role: 'region', 'aria-label': 'B\u1ea3ng quy\u1ec1n th\u00f4ng b\u00e1o', tabindex: '0' }, h('table', { class: 'table perm-table' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Sự kiện'), h('th', { scope: 'col', class: 'c' }, 'Trong ứng dụng'), h('th', { scope: 'col', class: 'c' }, 'Email'))),
        h('tbody', {}, ...draft.map(e => h('tr', {}, h('th', { scope: 'row' }, e.label),
          h('td', { class: 'c' }, cb(e, 'inapp', 'Trong ứng dụng')), h('td', { class: 'c' }, cb(e, 'email', 'Email'))))))),
      h('div', { class: 'form-actions' }, note, resetBtn, saveBtn));
    sync();
  }
  paint();
  return box;
}

// ---------- Tab 2: mẫu email ----------
const SAMPLE = { '{{ten_nguoi_dung}}': 'Nguyễn Văn An', '{{he_thong}}': '', '{{lien_ket}}': 'https://[địa chỉ hệ thống]' };
const fill = text => {
  const sys = settingsStore.get().general.systemName || 'ERP Admin';
  return Object.entries({ ...SAMPLE, '{{he_thong}}': sys }).reduce((s, [k, v]) => s.split(k).join(v), text);
};

function templatesTab() {
  const table = createDataTable({
    rows: templatesStore.get(), pageSize: 8, searchKeys: ['name', 'subject'],
    columns: [
      { key: 'name', label: 'Mẫu email', sortable: true, render: r => h('strong', {}, r.name) },
      { key: 'subject', label: 'Tiêu đề', sortable: true },
      { key: 'status', label: 'Trạng thái', sortable: true, render: r => badge(r.status, r.status === 'Hoạt động' ? 'ok' : 'neutral') },
      { key: 'updated', label: 'Cập nhật', sortable: true },
      { key: 'edit', label: 'Thao tác', render: r => button('Sửa', { size: 'sm', onClick: () => edit(r.id) }) },
    ],
  });

  function edit(id) {
    const t = templatesStore.get().find(x => x.id === id);
    const def = EMAIL_TEMPLATES.find(x => x.id === id);
    const subject = textField({ label: 'Tiêu đề', value: t.subject, required: true });
    const status = selectField({ label: 'Trạng thái', options: ['Hoạt động', 'Ngừng hoạt động'], value: t.status });
    const body = h('textarea', { id: `tpl-${id}`, class: 'input', rows: '8', 'aria-describedby': `tpl-${id}-hint` }, t.body);
    const bodyErr = h('div', { class: 'field__error', role: 'alert' });
    const preview = h('div', { class: 'preview', 'aria-live': 'polite' });
    const paintPreview = () => { preview.textContent = `${fill(subject.get())}\n\n${fill(body.value)}`; };
    [subject.input, body].forEach(el => el.addEventListener('input', paintPreview));
    paintPreview();

    openModal({
      title: `Sửa mẫu: ${t.name}`, variant: 'wide',
      body: h('div', {}, subject.el, status.el,
        h('div', { class: 'field' }, h('label', { for: `tpl-${id}` }, 'Nội dung *'), body, bodyErr,
          h('div', { class: 'muted', id: `tpl-${id}-hint` }, 'Biến có thể dùng: {{ten_nguoi_dung}}, {{he_thong}}, {{lien_ket}}')),
        h('h3', { class: 'card__title' }, 'Xem trước (dữ liệu mẫu)'), preview),
      actions: [
        { label: 'Huỷ' },
        { label: 'Gửi thử (mô phỏng)', onClick: () => { toast.show({ title: 'Đã gửi email thử (mô phỏng)', message: 'Không có email thật nào được gửi.' }); return false; } },
        { label: 'Khôi phục mặc định', onClick: () => { subject.input.value = def.subject; body.value = def.body; paintPreview(); return false; } },
        { label: 'Lưu', variant: 'primary', onClick: () => {
          if (!validateAll([subject])) return false;
          if (!body.value.trim()) { bodyErr.textContent = 'Vui lòng nhập nội dung.'; body.focus(); return false; }
          templatesStore.update(l => l.map(x => (x.id === id ? { ...x, subject: subject.get(), body: body.value, status: status.get(), updated: nowStamp() } : x)));
          logAction('Cập nhật mẫu email', t.name);
          toast.show({ type: 'success', title: 'Đã lưu mẫu email', message: t.name });
          table.setRows(templatesStore.get());
        } },
      ],
    });
  }
  return table.el;
}

// ---------- Tab 3: thông báo trong ứng dụng ----------
const inappTab = () => createSettingsForm({
  title: 'Thông báo trong ứng dụng',
  sections: [{ title: 'Thông báo trong ứng dụng', fields: [
    { key: 'enabled', label: 'Bật thông báo trong ứng dụng', type: 'toggle' },
    { key: 'showBadge', label: 'Hiện số thông báo chưa đọc trên chuông', type: 'toggle' },
    { key: 'sound', label: 'Phát âm thanh khi có thông báo', type: 'toggle' },
    { key: 'autoReadDays', label: 'Tự đánh dấu đã đọc sau (ngày)', type: 'number', min: 1, max: 90, required: true },
  ] }],
  get: () => settingsStore.get().inapp,
  save: v => settingsStore.update(s => ({ ...s, inapp: v })),
});

export default {
  render() {
    return h('div', { class: 'stack' },
      pageHeader({ title: 'Cài đặt thông báo', description: 'Chọn sự kiện được thông báo, chỉnh mẫu email và thiết lập thông báo trong ứng dụng.' }),
      h('div', { class: 'notice', role: 'note' }, 'Mô phỏng: cấu hình được lưu trên trình duyệt, hệ thống chưa gửi email hay thông báo thật.'),
      tabs([{ label: 'Tuỳ chọn thông báo', render: prefsTab }, { label: 'Mẫu email', render: templatesTab }, { label: 'Trong ứng dụng', render: inappTab }]));
  },
};
