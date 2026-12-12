// Kho dữ liệu trong bộ nhớ, tự lưu vào localStorage. Sau này thay bằng gọi API.
const PREFIX = 'erp.admin.v1';
const listeners = new Set();
let storageHandler = null;
let warned = false;

export const onStoreChange = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const onStorageError = fn => { storageHandler = fn; };

export function storageAvailable() {
  try {
    const k = `${PREFIX}.__probe`;
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch { return false; }
}

const isPlain = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// Dữ liệu cũ trong trình duyệt có thể thiếu khoá mới → bổ sung từ dữ liệu mẫu.
function withDefaults(stored, initial) {
  if (!isPlain(initial) || !isPlain(stored)) return stored;
  const out = { ...stored };
  for (const [k, v] of Object.entries(initial)) out[k] = k in stored ? withDefaults(stored[k], v) : structuredClone(v);
  return out;
}

// audit: false → thay đổi của kho này không bị tự động ghi nhật ký (dùng cho chính kho nhật ký)
export function createStore(name, initial, { audit = true } = {}) {
  const key = `${PREFIX}.${name}`;
  let state;
  try {
    const raw = localStorage.getItem(key);
    state = raw ? withDefaults(JSON.parse(raw), initial) : structuredClone(initial);
  } catch { state = structuredClone(initial); }

  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { if (!warned) { warned = true; storageHandler?.(); } }
  };
  const emit = kind => listeners.forEach(fn => fn({ name, kind, audit }));

  return {
    get: () => state,
    set(next) { state = next; save(); emit('change'); },
    update(fn) { state = fn(state); save(); emit('change'); },
    reset() { state = structuredClone(initial); save(); emit('reset'); },
  };
}