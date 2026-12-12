import { usersStore, orgStore, rolesStore, modulesStore, workflowsStore, positionsStore } from './stores.js';

export const deptNames = () => orgStore.get().filter(n => n.type === 'department').map(n => n.name);
export const branchNames = () => orgStore.get().filter(n => n.type === 'branch').map(n => n.name);
export const activePositionNames = () => positionsStore.get().filter(p => p.status === 'Hoạt động').map(p => p.name);

// Đổi tên phòng ban / chi nhánh → cập nhật người dùng và phạm vi dữ liệu của vai trò
export function renameOrgRef(type, from, to) {
  if (type === 'department') {
    usersStore.update(l => l.map(u => (u.dept === from ? { ...u, dept: to } : u)));
    rolesStore.update(l => l.map(r => ({ ...r, scope: { ...r.scope, departments: r.scope.departments.map(d => (d === from ? to : d)) } })));
  }
  if (type === 'branch') {
    rolesStore.update(l => l.map(r => ({ ...r, scope: { ...r.scope, branches: r.scope.branches.map(b => (b === from ? to : b)) } })));
  }
}

// Xoá phòng ban / chi nhánh → gỡ khỏi phạm vi dữ liệu của vai trò
export function dropOrgRef(type, name) {
  const key = type === 'department' ? 'departments' : type === 'branch' ? 'branches' : null;
  if (!key) return;
  rolesStore.update(l => l.map(r => ({ ...r, scope: { ...r.scope, [key]: r.scope[key].filter(x => x !== name) } })));
}

// Xoá người dùng → dọn các tham chiếu mồ côi
export function purgeUserRefs(ids) {
  const gone = new Set(ids);
  orgStore.update(l => l.map(n => (gone.has(n.head) ? { ...n, head: '' } : n)));
  modulesStore.update(l => l.map(m => ({ ...m, users: m.users.filter(u => !gone.has(u)) })));
  workflowsStore.update(l => l.map(w => ({
    ...w, nodes: w.nodes.map(n => (n.type === 'approval' && gone.has(n.delegate) ? { ...n, delegate: '' } : n)),
  })));
}