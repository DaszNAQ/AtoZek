import { h } from '../core/dom.js';
import { pageHeader, tabs } from '../components/ui.js';
import { createCrud } from '../components/crud.js';
import { createSettingsForm } from '../components/settingsForm.js';
import { confirmDialog } from '../components/modal.js';
import { settingsStore, docCategoriesStore, docTemplatesStore } from '../data/stores.js';

const ST = { key: 'status', label: 'Trạng thái', type: 'select', options: ['Hoạt động', 'Ngừng hoạt động'], required: true, def: 'Hoạt động' };
const USED_GB = 8.6; // Dung lượng đã dùng (số liệu mô phỏng)

const categoriesTab = () => createCrud({
  noun: 'loại tài liệu', prefix: 'DC', exportName: 'loai-tai-lieu', tools: ['add', 'export'],
  get: () => docCategoriesStore.get(), set: rows => docCategoriesStore.set(rows),
  fields: [{ key: 'name', label: 'Tên loại', required: true, unique: true }, { key: 'retention', label: 'Thời gian lưu (năm)', type: 'number', required: true }, ST],
}).el;

const templatesTab = () => createCrud({
  noun: 'biểu mẫu', prefix: 'DT', exportName: 'bieu-mau', tools: ['add', 'export'],
  get: () => docTemplatesStore.get(), set: rows => docTemplatesStore.set(rows),
  fields: [
    { key: 'name', label: 'Tên biểu mẫu', required: true, unique: true }, { key: 'category', label: 'Loại tài liệu', required: true },
    { key: 'format', label: 'Định dạng', type: 'select', options: ['DOCX', 'XLSX', 'PDF'], required: true, def: 'DOCX' }, ST,
  ],
}).el;

function storageTab() {
  const usage = h('section', { class: 'card' });
  const paintUsage = () => {
    const quota = settingsStore.get().storage.quotaGb;
    const pct = Math.min(100, Math.round((USED_GB / quota) * 100));
    usage.replaceChildren(h('h2', { class: 'card__title' }, 'Dung lượng lưu trữ (số liệu mô phỏng)'),
      h('div', { class: 'bar-row' }, `${USED_GB} / ${quota} GB`,
        h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: `width:${pct}%${pct > 80 ? ';background:#B26A00' : ''}` })), `${pct}%`));
  };
  paintUsage();
  return h('div', { class: 'stack' }, usage, createSettingsForm({
    title: 'Cấu hình lưu trữ tài liệu',
    sections: [{ title: 'Cấu hình lưu trữ', fields: [
      { key: 'provider', label: 'Nơi lưu trữ', type: 'select', options: ['Lưu trữ nội bộ', 'Dịch vụ đám mây (mô phỏng)'] },
      { key: 'quotaGb', label: 'Dung lượng tối đa (GB)', type: 'number', min: 1, max: 10000, required: true },
      { key: 'maxFileMb', label: 'Kích thước tệp tối đa (MB)', type: 'number', min: 1, max: 2048, required: true },
      { key: 'extensions', label: 'Phần mở rộng cho phép', required: true, pattern: /^[a-z0-9]+(\s*,\s*[a-z0-9]+)*$/i, patternMsg: 'Các phần mở rộng cách nhau bằng dấu phẩy, ví dụ: pdf, docx.' },
      { key: 'versioning', label: 'Lưu nhiều phiên bản tài liệu', type: 'toggle' },
      { key: 'autoArchive', label: 'Tự động lưu trữ tài liệu quá hạn', type: 'toggle' },
    ] }],
    get: () => settingsStore.get().storage,
    save: v => settingsStore.update(s => ({ ...s, storage: v })),
    onSaved: paintUsage,
  }));
}

export default {
  render() {
    // Chuyển tab khi form còn thay đổi chưa lưu thì hỏi xác nhận
    const canLeave = async () => !page.querySelector('[data-dirty="true"]')
      || confirmDialog({ title: 'Có thay đổi chưa lưu', message: 'Chuyển tab sẽ bỏ các thay đổi chưa lưu. Tiếp tục?', confirmLabel: 'Bỏ thay đổi' });

    const page = h('div', { class: 'stack' },
      pageHeader({ title: 'Quản lý tài liệu', description: 'Loại tài liệu, biểu mẫu và cấu hình lưu trữ.' }),
      tabs([{ label: 'Loại tài liệu', render: categoriesTab }, { label: 'Biểu mẫu', render: templatesTab }, { label: 'Lưu trữ', render: storageTab }], { canLeave }));
    return page;
  },
};