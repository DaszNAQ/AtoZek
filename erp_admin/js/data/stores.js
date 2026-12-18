import { createStore, onStoreChange } from '../core/store.js';
import { USERS, ROLES } from './mock.js';
import { ORG, POSITIONS_SEED, CENTERS, MODULES, WORKFLOWS, buildMaster } from './mock-system.js';
import {
  AUDIT_SEED, INTEGRATIONS, WEBHOOKS, ALERTS, SETTINGS, NUMBERING, CUSTOM_FIELDS,
  NOTIF_EVENTS, EMAIL_TEMPLATES, DOC_CATEGORIES, DOC_TEMPLATES,
} from './mock-ops.js';
import { blocked } from '../components/guard.js';

export const usersStore = createStore('users', USERS);
export const rolesStore = createStore('roles', ROLES);
export const orgStore = createStore('org', ORG);
export const positionsStore = createStore('positions', POSITIONS_SEED);
export const centersStore = createStore('centers', CENTERS);
export const modulesStore = createStore('modules', MODULES);
export const masterStore = createStore('master', buildMaster());
export const masterCatsStore = createStore('masterCats', []);
export const workflowsStore = createStore('workflows', WORKFLOWS);
export const integrationsStore = createStore('integrations', INTEGRATIONS);
export const webhooksStore = createStore('webhooks', WEBHOOKS);
export const alertsStore = createStore('alerts', ALERTS);
export const settingsStore = createStore('settings', SETTINGS);
export const numberingStore = createStore('numbering', NUMBERING);
export const customFieldsStore = createStore('customFields', CUSTOM_FIELDS);
export const notifPrefsStore = createStore('notifPrefs', NOTIF_EVENTS);
export const templatesStore = createStore('templates', EMAIL_TEMPLATES);
export const docCategoriesStore = createStore('docCategories', DOC_CATEGORIES);
export const docTemplatesStore = createStore('docTemplates', DOC_TEMPLATES);
// Nhật ký kiểm toán: nguồn duy nhất, không tự ghi log cho chính nó
export const auditStore = createStore('audit', AUDIT_SEED, { audit: false });

const ALL = [usersStore, rolesStore, orgStore, positionsStore, centersStore, modulesStore, masterStore, masterCatsStore, workflowsStore,
  integrationsStore, webhooksStore, alertsStore, settingsStore, numberingStore, customFieldsStore,
  notifPrefsStore, templatesStore, docCategoriesStore, docTemplatesStore, auditStore];

const STORE_LABEL = {
  users: 'Người dùng', roles: 'Vai trò', org: 'Tổ chức', positions: 'Chức vụ', centers: 'Trung tâm chi phí/lợi nhuận',
  modules: 'Phân hệ', master: 'Dữ liệu chủ', workflows: 'Quy trình', integrations: 'Tích hợp', webhooks: 'Webhook',
  alerts: 'Cảnh báo hệ thống', settings: 'Cài đặt', numbering: 'Quy tắc đánh số', customFields: 'Trường tuỳ chỉnh',
  notifPrefs: 'Tuỳ chọn thông báo', templates: 'Mẫu email', docCategories: 'Loại tài liệu', docTemplates: 'Biểu mẫu tài liệu',
  masterCats: 'Nhóm dữ liệu chủ',
};

// Suy ra phân hệ và danh mục của sự kiện từ tên hành động.
const RULES = [
  [/đăng nhập|đăng xuất/i, 'Xác thực', 'Lịch sử đăng nhập'],
  [/phân quyền|ngoại lệ quyền|phạm vi dữ liệu/i, 'Vai trò & Phân quyền', 'Thay đổi phân quyền'],
  [/vai trò/i, 'Vai trò & Phân quyền', 'Thay đổi vai trò'],
  [/quy trình/i, 'Quy trình', 'Thay đổi quy trình'],
  [/phân hệ/i, 'Phân hệ', 'Cấu hình phân hệ'],
  [/đơn vị tổ chức|phòng ban|chức vụ|trung tâm/i, 'Tổ chức', 'Cấu hình hệ thống'],
  [/cài đặt|tích hợp|webhook|cấu hình|mẫu email|thông báo/i, 'Hệ thống', 'Cấu hình hệ thống'],
  [/khách hàng|nhà cung cấp|sản phẩm|vật tư|tài sản|kho hàng|đơn vị tính|tiền tệ|nhóm thuế|khu vực|điều khoản/i, 'Dữ liệu chủ', 'Hoạt động người dùng'],
  [/người dùng|tài khoản|nhân viên/i, 'Người dùng', 'Thay đổi tài khoản'],
];
const infer = action => {
  const r = RULES.find(([re]) => re.test(action));
  return { module: r?.[1] ?? 'Hệ thống', category: r?.[2] ?? 'Hoạt động người dùng' };
};

const pad = n => String(n).padStart(2, '0');
export const nowStamp = () => {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// ===== Ghi nhật ký: điểm vào duy nhất =====
let loggedTick = false;
const pending = new Set();
const markLogged = () => { loggedTick = true; pending.clear(); queueMicrotask(() => { loggedTick = false; }); };

export function logAction(action, target, { result = 'Thành công', detail, module, category } = {}) {
  markLogged();
  const guess = infer(action);
  auditStore.update(list => {
    const next = Math.max(1000, ...list.map(e => parseInt(String(e.id).replace(/\D/g, ''), 10) || 0)) + 1;
    return [{
      id: `EV-${next}`, ts: Date.now(), time: nowStamp(), actor: 'Quản trị viên', action,
      module: module ?? guess.module, category: category ?? guess.category, target, ip: 'Trình duyệt này', result,
      detail: detail ?? `Quản trị viên thực hiện "${action}" trên ${target}.`,
    }, ...list].slice(0, 500);
  });
}
export const logBlocked = (action, target, reason) =>
  logAction(`${action} (bị từ chối)`, target, { result: 'Thất bại', detail: reason });
// Lớp bảo vệ: dữ liệu đổi mà trong cùng lượt xử lý không ai gọi logAction thì tự ghi một sự kiện chung,
// để không có thay đổi nào "lọt" khỏi nhật ký.
onStoreChange(({ name, kind, audit }) => {
  if (!audit || kind !== 'change' || loggedTick) return;
  if (!pending.size) queueMicrotask(flushUnlogged);
  pending.add(name);
});

function flushUnlogged() {
  const names = [...pending];
  pending.clear();
  names.forEach(n => logAction('Thay đổi dữ liệu (tự động ghi nhận)', STORE_LABEL[n] ?? n,
    { detail: 'Dữ liệu thay đổi nhưng nơi thực hiện không ghi nhật ký riêng.' }));
}

export function resetDemo() {
  ALL.forEach(s => s.reset());
  location.reload();
}