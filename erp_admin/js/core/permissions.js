// Quyền hiệu lực = hợp quyền của các vai trò, rồi áp ngoại lệ riêng (cho phép / từ chối).
export function effectivePerms(user, roles) {
  const map = new Map();
  for (const rid of user.roles) {
    const role = roles.find(r => r.id === rid);
    if (!role) continue;
    for (const [fid, acts] of Object.entries(role.perms)) {
      const set = map.get(fid) ?? new Set();
      acts.forEach(a => set.add(a));
      map.set(fid, set);
    }
  }
  for (const o of user.overrides ?? []) {
    const set = map.get(o.func) ?? new Set();
    if (o.effect === 'allow') set.add(o.action); else set.delete(o.action);
    map.set(o.func, set);
  }
  return map;
}