import { h } from '../core/dom.js';

let n = 0;

export function textField({ label, value = '', type = 'text', required = false, placeholder = '', validate }) {
  const id = `f${++n}`;
  const input = h('input', { id, class: 'input', type, value, placeholder,
    'aria-describedby': `${id}-err`, 'aria-required': required ? 'true' : null });
  const err = h('div', { class: 'field__error', id: `${id}-err`, role: 'alert' });
  return {
    el: h('div', { class: 'field' }, h('label', { for: id }, label, required ? ' *' : ''), input, err),
    input,
    get: () => input.value.trim(),
    check() {
      const v = input.value.trim();
      let msg = '';
      if (required && !v) msg = `Vui lòng nhập ${label.toLowerCase()}.`;
      else if (v && validate) msg = validate(v) || '';
      err.textContent = msg;
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    },
  };
}

export function selectField({ label, options, value = '', required = false }) {
  const id = `f${++n}`;
  const opts = options.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
  if (required && !value) opts.unshift({ value: '', label: 'Chọn…' });
  const select = h('select', { id, class: 'input', 'aria-describedby': `${id}-err`, 'aria-required': required ? 'true' : null },
    ...opts.map(o => h('option', { value: o.value, selected: o.value === value }, o.label)));
  const err = h('div', { class: 'field__error', id: `${id}-err`, role: 'alert' });
  return {
    el: h('div', { class: 'field' }, h('label', { for: id }, label, required ? ' *' : ''), select, err),
    input: select,
    get: () => select.value,
    check() {
      const msg = required && !select.value ? `Vui lòng chọn ${label.toLowerCase()}.` : '';
      err.textContent = msg;
      select.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    },
  };
}

export function checkboxGroup({ legend, options, values = [] }) {
  const opts = options.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
  const boxes = opts.map(o => ({ o, input: h('input', { type: 'checkbox', value: o.value, checked: values.includes(o.value) }) }));
  return {
    el: h('fieldset', { class: 'fieldset' }, h('legend', {}, legend),
      h('div', { class: 'checks' }, ...boxes.map(({ o, input }) => h('label', { class: 'check' }, input, o.label)))),
    get: () => boxes.filter(b => b.input.checked).map(b => b.o.value),
  };
}

// Kiểm tra tất cả trường, focus vào trường lỗi đầu tiên
export function validateAll(fields) {
  const bad = fields.filter(f => !f.check());
  bad[0]?.input.focus();
  return bad.length === 0;
}
