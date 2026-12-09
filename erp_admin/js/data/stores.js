import { createStore } from '../core/store.js';
import { USERS, ROLES, SEED_ACTIVITY } from './mock.js';

export const usersStore = createStore('users', USERS);
export const rolesStore = createStore('roles', ROLES);
export const activityStore = createStore('activity', SEED_ACTIVITY);

const pad = n => String(n).padStart(2, '0');
const now = () => {
  const d = new Date();
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Ghi nhật ký thao tác quản trị (Phase 4 sẽ dùng lại cho trang Nhật ký kiểm toán)
export function logAction(action, target) {
  activityStore.update(list => [
    { id: Date.now(), time: now(), actor: 'Quản trị viên', action, target }, ...list,
  ].slice(0, 100));
}

export function resetDemo() {
  usersStore.reset();
  rolesStore.reset();
  activityStore.reset();
  location.reload();
}