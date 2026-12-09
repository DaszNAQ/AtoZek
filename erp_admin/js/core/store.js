// Kho dữ liệu trong bộ nhớ, tự lưu vào localStorage. Sau này thay bằng gọi API.
const PREFIX = 'erp.admin.v1';

export function createStore(name, initial) {
  const key = `${PREFIX}.${name}`;
  let state;
  try {
    const raw = localStorage.getItem(key);
    state = raw ? JSON.parse(raw) : structuredClone(initial);
  } catch { state = structuredClone(initial); }

  const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* bỏ qua */ } };
  return {
    get: () => state,
    set(next) { state = next; save(); },
    update(fn) { state = fn(state); save(); },
    reset() { state = structuredClone(initial); save(); },
  };
}