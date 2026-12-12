// Liên kết nhóm quyền (PERMISSION_TREE) với phân hệ ở trang Quản lý phân hệ
export const MODULE_OF = { fin: 'finance', pur: 'procurement', sal: 'sales', inv: 'inventory', hr: 'hrm' };

const addTo = (map, fid, acts) => {
  const s = map.get(fid) ?? new Set();
  acts.forEach(a => s.add(a));
  map.set(fid, s);
};

// Quyền của vai trò = quyền riêng + quyền kế thừa từ các vai trò cha (chống vòng lặp)
export function rolePerms(role, roles, seen = new Set()) {
  const map = new Map();
  if (!role || seen.has(role.id)) return map;
  seen.add(role.id);
  for (const pid of role.inherits ?? []) {
    rolePerms(roles.find(r => r.id === pid), roles, new Set(seen)).forEach((acts, fid) => addTo(map, fid, acts));
  }
  for (const [fid, acts] of Object.entries(role.perms)) addTo(map, fid, acts);
  return map;
}

// Chỉ phần kế thừa (không gồm quyền riêng)
export function inheritedPerms(role, roles) {
  const map = new Map();
  for (const pid of role.inherits ?? []) {
    rolePerms(roles.find(r => r.id === pid), roles, new Set([role.id])).forEach((acts, fid) => addTo(map, fid, acts));
  }
  return map;
}

// Gán các vai trò cha này cho roleId có tạo vòng lặp không?
export function wouldCycle(roleId, parentIds, roles) {
  const reach = (id, seen = new Set()) => {
    if (seen.has(id)) return [];
    seen.add(id);
    const r = roles.find(x => x.id === id);
    return [id, ...(r?.inherits ?? []).flatMap(p => reach(p, seen))];
  };
  return parentIds.some(p => reach(p).includes(roleId));
}

// Quyền hiệu lực = hợp quyền của các vai trò (gồm kế thừa), rồi áp ngoại lệ riêng (cho phép / từ chối).
export function effectivePerms(user, roles) {
  const map = new Map();
  for (const rid of user.roles) rolePerms(roles.find(r => r.id === rid), roles).forEach((acts, fid) => addTo(map, fid, acts));
  for (const o of user.overrides ?? []) {
    const set = map.get(o.func) ?? new Set();
    if (o.effect === 'allow') set.add(o.action); else set.delete(o.action);
    map.set(o.func, set);
  }
  return map;
}