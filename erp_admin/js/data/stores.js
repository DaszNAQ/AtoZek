import { createStore } from '../core/store.js';
import { USERS, ROLES, SEED_ACTIVITY } from './mock.js';
import { ORG, POSITIONS_SEED, CENTERS, MODULES, WORKFLOWS, buildMaster } from './mock-system.js';

export const usersStore = createStore('users', USERS);
export const rolesStore = createStore('roles', ROLES);
export const activityStore = createStore('activity', SEED_ACTIVITY);
export const orgStore = createStore('org', ORG);
export const positionsStore = createStore('positions', POSITIONS_SEED);
export const centersStore = createStore('centers', CENTERS);
export const modulesStore = createStore('modules', MODULES);
export const masterStore = createStore('master', buildMaster());
export const workflowsStore = createStore('workflows', WORKFLOWS);

const ALL = [usersStore, rolesStore, activityStore, orgStore, positionsStore, centersStore, modulesStore, masterStore, workflowsStore];

const pad = n => String(n).padStart(2, '0');
export const nowStamp = () => {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Ghi nhật ký thao tác quản trị (Phase 4 sẽ dùng lại cho trang Nhật ký kiểm toán)
export function logAction(action, target) {
  activityStore.update(list => [
    { id: Date.now(), time: nowStamp(), actor: 'Quản trị viên', action, target }, ...list,
  ].slice(0, 100));
}

export function resetDemo() {
  ALL.forEach(s => s.reset());
  location.reload();
}