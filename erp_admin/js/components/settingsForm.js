import { h } from '../core/dom.js';
import { button, toggle } from './ui.js';
import { textField, selectField, validateAll } from './form.js';
import { toast } from './toast.js';
import { logAction } from '../data/stores.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// sections: [{ title, desc, fields: [{ key, label, type: text|email|number|color|select|toggle, options, required, min, max, pattern, patternMsg, hint }] }]
// get(): trả về đối tượng giá trị đã lưu; save(next): lưu giá trị mới.
export function createSettingsForm({ title, sections, get, save, onSaved }) {
  let saved = structuredClone(get());
  const controls = [];

  function build(f) {
    const val = saved[f.key];
    if (f.type === 'toggle') {
      const t = toggle({ label: f.label, checked: !!val });
      const input = t.querySelector('input');
      return { f, input, el: h('div', { class: 'field full' }, t, f.hint ? h('div', { class: 'muted' }, f.hint) : null),
        read: () => input.checked, write: v => { input.checked = !!v; }, check: () => true };
    }
    if (f.type === 'select') {
      const c = selectField({ label: f.label, options: f.options, value: String(val ?? '') });
      return { f, input: c.input, el: c.el, read: () => c.get(), write: v => { c.input.value = String(v); }, check: () => true };
    }
    const c = textField({
      label: f.label, value: String(val ?? ''), required: !!f.required,
      type: f.type === 'number' ? 'number' : f.type === 'email' ? 'email' : f.type === 'color' ? 'color' : 'text',
      validate: v => {
        if (f.validate) { const m = f.validate(v); if (m) return m; }
        if (f.type === 'number') {
          const n = Number(v), lo = f.min ?? 0, hi = f.max ?? 1e9;
          return Number.isInteger(n) && n >= lo && n <= hi ? '' : `${f.label} phải là số nguyên từ ${lo} đến ${hi}.`;
        }
        if (f.type === 'email') return EMAIL.test(v) ? '' : 'Email không hợp lệ.';
        if (f.pattern) return f.pattern.test(v) ? '' : (f.patternMsg || 'Giá trị không hợp lệ.');
        return '';
      },
    });
    return { f, input: c.input, el: c.el,
      read: () => (f.type === 'number' && c.get() !== '' ? Number(c.get()) : c.get()),
      write: v => { c.input.value = String(v ?? ''); }, check: () => c.check() };
  }

  const cards = sections.map(sec => h('section', { class: 'card' },
    h('h2', { class: 'card__title' }, sec.title),
    sec.desc ? h('p', { class: 'muted' }, sec.desc) : null,
    h('div', { class: 'form-grid' }, ...sec.fields.map(f => { const c = build(f); controls.push(c); return c.el; }))));

  const saveBtn = button('Lưu thay đổi', { variant: 'primary', onClick: onSave });
  const cancelBtn = button('Huỷ thay đổi', { onClick: reset });
  const note = h('span', { class: 'muted', 'aria-live': 'polite' });
  const isDirty = () => controls.some(c => c.read() !== saved[c.f.key]);

  function sync() {
    const d = isDirty();
    saveBtn.disabled = !d;
    cancelBtn.disabled = !d;
    note.textContent = d ? 'Có thay đổi chưa lưu' : '';
    wrap.dataset.dirty = String(d);
  }

  function reset() {
    controls.forEach(c => { c.write(saved[c.f.key]); c.check(); });
    sync();
  }

  function onSave() {
    if (!validateAll(controls)) return;
    const next = { ...saved, ...Object.fromEntries(controls.map(c => [c.f.key, c.read()])) };
    save(next);
    saved = structuredClone(next);
    logAction('Cập nhật cài đặt', title);
    toast.show({ type: 'success', title: 'Đã lưu cài đặt', message: title });
    sync();
    onSaved?.(next);
  }

  const wrap = h('div', { class: 'stack' }, ...cards,
    h('div', { class: 'form-actions' }, note, cancelBtn, saveBtn));
  wrap.addEventListener('input', sync);
  wrap.addEventListener('change', sync);
  sync();
  return wrap;
}