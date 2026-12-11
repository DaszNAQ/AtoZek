import { createStore } from '../core/store.js';
import { USERS, ROLES, SEED_ACTIVITY } from './mock.js';
import { ORG, POSITIONS_SEED, CENTERS, MODULES, WORKFLOWS, buildMaster } from './mock-system.js';
import {
  AUDIT_SEED, INTEGRATIONS, WEBHOOKS, ALERTS, SETTINGS, NUMBERING, CUSTOM_FIELDS,
  NOTIF_EVENTS, EMAIL_TEMPLATES, DOC_CATEGORIES, DOC_TEMPLATES,
} from './mock-ops.js';

export const usersStore = createStore('users', USERS);
export const rolesStore = createStore('roles', ROLES);
export const activityStore = createStore('activity', SEED_ACTIVITY);
export const orgStore = createStore('org', ORG);
export const positionsStore = createStore('positions', POSITIONS_SEED);
export const centersStore = createStore('centers', CENTERS);
export const modulesStore = createStore('modules', MODULES);
export const masterStore = createStore('master', buildMaster());
export const workflowsStore = createStore('workflows', WORKFLOWS);

export const auditStore = createStore('audit', AUDIT_SEED);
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

const ALL = [usersStore, rolesStore, activityStore, orgStore, positionsStore, centersStore, modulesStore, masterStore, workflowsStore,
  auditStore, integrationsStore, webhooksStore, alertsStore, settingsStore, numberingStore, customFieldsStore,
  notifPrefsStore, templatesStore, docCategoriesStore, docTemplatesStore];

const pad = n => String(n).padStart(2, '0');
export const nowStamp = () => {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Ghi nhật ký thao tác quản trị; trang Nhật ký kiểm toán đọc lại từ đây.
export function logAction(action, target) {
  activityStore.update(list => [
    { id: Date.now(), time: nowStamp(), actor: 'Quản trị viên', action, target }, ...list,
  ].slice(0, 100));
}

export function resetDemo() {
  ALL.forEach(s => s.reset());
  location.reload();
}