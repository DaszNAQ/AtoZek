import { h } from '../core/dom.js';
import { blocked } from '../components/guard.js';
import { pageHeader, button, badge, avatar, tabs, toggle, emptyState } from '../components/ui.js';
import { openModal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { textField, checkboxGroup, validateAll } from '../components/form.js';
import { modulesStore, usersStore, logAction } from '../data/stores.js';
import { MODULE_CATS } from '../data/mock-system.js';

const mods = () => modulesStore.get();
const byId = id => mods().find(m => m.id === id);
const patch = (id, fn) => modulesStore.update(l => l.map(m => (m.id === id ? fn(m) : m)));
// Số liệu thống kê mô phỏng (cố định theo mã phân hệ)
const sim = (id, salt) => 35 + ([...id].reduce((a, c) => a + c.charCodeAt(0), 0) * salt) % 60;

export default {
  render() {
    let q = '';
    let st = '';
    const listBox = h('div', { class: 'stack' });
    const summary = h('p', { class: 'muted', 'aria-live': 'polite' });

    function setEnabled(m, on) {
      if (on) {
        const missing = m.deps.map(byId).filter(d => !d.enabled);
        if (missing.length) { blocked('Bật phân hệ', m.name, `Cần bật trước: ${missing.map(d => d.name).join(', ')}`, 'Chưa thể bật phân hệ'); return paint(); }      } else {
        const used = mods().filter(x => x.enabled && x.deps.includes(m.id));
        if (used.length) { blocked('Tắt phân hệ', m.name, `Đang được dùng bởi: ${used.map(d => d.name).join(', ')}`, 'Chưa thể tắt phân hệ'); return paint(); }      }
      patch(m.id, x => ({ ...x, enabled: on }));
      logAction(on ? 'Bật phân hệ (mô phỏng)' : 'Tắt phân hệ (mô phỏng)', m.name);
      toast.show({ type: 'success', title: on ? 'Đã bật phân hệ' : 'Đã tắt phân hệ', message: m.name });
      paint();
    }

    function card(m) {
      const t = toggle({ label: m.enabled ? 'Đang bật' : 'Đang tắt', checked: m.enabled, onChange: on => setEnabled(m, on) });
      t.querySelector('input').setAttribute('aria-label', `Bật hoặc tắt ${m.name}`);
      return h('article', { class: `card module-card${m.enabled ? '' : ' is-off'}` },
        h('div', { class: 'module-card__head' }, h('strong', {}, m.name), badge(m.enabled ? 'Hoạt động' : 'Đã tắt', m.enabled ? 'ok' : 'neutral')),
        h('p', { class: 'muted' }, m.desc),
        h('p', { class: 'muted' }, m.deps.length ? `Phụ thuộc: ${m.deps.map(d => byId(d).name).join(', ')}` : 'Không phụ thuộc phân hệ khác'),
        h('div', { class: 'module-card__foot' }, t, button('Chi tiết', { size: 'sm', onClick: () => openDetail(m.id) })));
    }

    function paint() {
      const on = mods().filter(m => m.enabled).length;
      summary.textContent = `Đang bật ${on}/${mods().length} phân hệ.`;
      const show = m => (!q || `${m.name} ${m.desc}`.toLowerCase().includes(q)) && (!st || (st === 'on') === m.enabled);
      const groups = MODULE_CATS.map(([id, label]) => [label, mods().filter(m => m.cat === id && show(m))]).filter(([, l]) => l.length);
      listBox.replaceChildren(...(groups.length
        ? groups.map(([label, list]) => h('section', {}, h('h2', { class: 'card__title' }, label), h('div', { class: 'module-grid' }, ...list.map(card))))
        : [emptyState({ title: 'Không tìm thấy phân hệ', message: 'Thử đổi từ khoá hoặc bộ lọc.' })]));
    }

    function openDetail(id) {
      const m = () => byId(id);

      const overview = () => {
        const x = m();
        const bar = (label, pct) => h('div', { class: 'bar-row' }, label, h('div', { class: 'bar-track' }, h('div', { class: 'bar-fill', style: `width:${pct}%` })), `${pct}%`);
        return h('div', { class: 'stack' },
          h('p', {}, x.desc),
          h('div', { class: 'row' }, badge(x.enabled ? 'Hoạt động' : 'Đã tắt', x.enabled ? 'ok' : 'neutral'), badge(MODULE_CATS.find(c => c[0] === x.cat)[1], 'info')),
          h('div', {}, h('h3', { class: 'card__title' }, 'Phụ thuộc'),
            x.deps.length ? h('ul', { class: 'plain-list' }, ...x.deps.map(d => h('li', { class: 'list-row' }, h('span', { class: 'grow' }, byId(d).name), badge(byId(d).enabled ? 'Đang bật' : 'Đang tắt', byId(d).enabled ? 'ok' : 'warn'))))
              : h('p', { class: 'muted' }, 'Không có.')),
          h('div', {}, h('h3', { class: 'card__title' }, 'Mức sử dụng (dữ liệu mô phỏng)'),
            x.enabled ? h('div', {}, bar('Truy cập 30 ngày', sim(x.id, 7)), bar('Người dùng hoạt động', sim(x.id, 13)), bar('Tỷ lệ lỗi', sim(x.id, 5) % 9 + 1))
              : h('p', { class: 'muted' }, 'Phân hệ đang tắt, chưa có thống kê.')));
      };

      const usersTab = () => {
        const box = h('div', { class: 'stack' });
        const paintUsers = () => {
          const list = m().users.map(uid => usersStore.get().find(u => u.id === uid)).filter(Boolean);
          box.replaceChildren(
            h('div', {}, button('Gán người dùng', { icon: 'users', onClick: assign })),
            list.length ? h('ul', { class: 'plain-list' }, ...list.map(u => h('li', { class: 'list-row' }, avatar(u.name), h('span', { class: 'grow' }, u.name), h('span', { class: 'muted' }, u.dept))))
              : emptyState({ title: 'Chưa có người dùng', message: 'Gán người dùng được phép dùng phân hệ này.' }));
        };
        function assign() {
          const group = checkboxGroup({ legend: 'Người dùng được phép truy cập', values: m().users,
            options: usersStore.get().filter(u => u.status !== 'inactive').map(u => ({ value: u.id, label: `${u.name} · ${u.dept}` })) });
          openModal({ title: `Gán người dùng cho "${m().name}"`, variant: 'wide', body: group.el,
            actions: [{ label: 'Huỷ' }, { label: 'Lưu', variant: 'primary', onClick: () => {
              patch(id, x => ({ ...x, users: group.get() }));
              logAction('Gán người dùng cho phân hệ', m().name);
              toast.show({ type: 'success', title: 'Đã cập nhật người dùng của phân hệ' });
              paintUsers(); paint();
            } }] });
        }
        paintUsers();
        return box;
      };

      const configTab = () => {
        const x = m();
        const name = textField({ label: 'Tên hiển thị', value: x.config.displayName, required: true });
        const max = textField({ label: 'Số người dùng tối đa', type: 'number', value: x.config.maxUsers, required: true,
          validate: v => (/^[1-9]\d*$/.test(v) ? '' : 'Nhập số nguyên dương.') });
        const mobile = h('input', { type: 'checkbox', checked: x.config.mobile });
        return h('div', {}, name.el, max.el,
          h('label', { class: 'check', style: 'margin-bottom:var(--sp-4)' }, mobile, 'Cho phép truy cập trên thiết bị di động'),
          h('div', { class: 'row' },
            button('Lưu cấu hình', { variant: 'primary', onClick: () => {
              if (!validateAll([name, max])) return;
              patch(id, y => ({ ...y, config: { displayName: name.get(), maxUsers: Number(max.get()), mobile: mobile.checked } }));
              logAction('Cập nhật cấu hình phân hệ', m().name);
              toast.show({ type: 'success', title: 'Đã lưu cấu hình' });
            } }),
            button('Đặt lại', { onClick: () => { name.input.value = x.config.displayName; max.input.value = x.config.maxUsers; mobile.checked = x.config.mobile; } })));
      };

      openModal({ title: m().name, variant: 'drawer',
        body: tabs([{ label: 'Tổng quan', render: overview }, { label: 'Người dùng', render: usersTab }, { label: 'Cấu hình', render: configTab }]),
        actions: [{ label: 'Đóng' }] });
    }

    paint();
    return h('div', { class: 'stack' },
      pageHeader({ title: 'Quản lý phân hệ', description: 'Bật, tắt và cấu hình các phân hệ nghiệp vụ ERP.' }),
      h('div', { class: 'notice', role: 'note' }, 'Mô phỏng: bật hoặc tắt phân hệ chỉ thay đổi trạng thái trên giao diện, không kích hoạt chức năng thật phía máy chủ.'),
      h('div', { class: 'row' },
        h('input', { class: 'input', type: 'search', placeholder: 'Tìm phân hệ…', 'aria-label': 'Tìm phân hệ', style: 'width:280px;max-width:100%',
          oninput: e => { q = e.target.value.trim().toLowerCase(); paint(); } }),
        h('select', { class: 'input', 'aria-label': 'Lọc theo trạng thái', onchange: e => { st = e.target.value; paint(); } },
          h('option', { value: '' }, 'Mọi trạng thái'), h('option', { value: 'on' }, 'Đang bật'), h('option', { value: 'off' }, 'Đang tắt')),
        summary),
      listBox);
  },
};