import { masterStore, masterCatsStore, usersStore, logAction, logBlocked } from '../data/stores.js';
import { MASTER_CATEGORIES } from '../data/mock-system.js';

const CUSTOM_FIELDS = [
  { key: 'code', label: 'Mã', required: true, unique: true },
  { key: 'name', label: 'Tên', required: true },
  { key: 'note', label: 'Mô tả' },
  { key: 'status', label: 'Trạng thái', type: 'select', options: ['Hoạt động', 'Ngừng hoạt động'], required: true, def: 'Hoạt động' },
];
const toCat = c => ({ id: c.id, name: c.name, noun: c.name.toLowerCase(), prefix: 'CD', custom: true, fields: CUSTOM_FIELDS });
const clone = value => structuredClone(value);
const normalizeName = value => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();

/** Trả về danh sách nhóm dữ liệu chủ, gồm nhóm dựng sẵn và nhóm tự tạo. */
export function getCategories() {
  return clone([...MASTER_CATEGORIES, ...masterCatsStore.get().map(toCat)]);
}

/** Trả về bản sao các bản ghi của một nhóm dữ liệu. */
export function getRows(categoryId) {
  return clone(masterStore.get()[categoryId] ?? []);
}

/** Trả về bản sao danh sách người dùng dùng cho màn hình nhân viên. */
export function getEmployees() {
  return clone(usersStore.get().map(u => ({ id: u.id, empId: u.empId, name: u.name, dept: u.dept, position: u.position, status: u.status })));
}

/** Ghi danh sách bản ghi sau khi quy tắc nghiệp vụ đã được kiểm tra bởi biểu mẫu CRUD. */
export function saveRows(categoryId, rows) {
  if (!getCategories().some(c => c.id === categoryId)) return { ok: false, code: 'NOT_FOUND', message: 'Không tìm thấy nhóm dữ liệu.' };
  masterStore.update(state => ({ ...state, [categoryId]: clone(rows) }));
  return { ok: true, data: getRows(categoryId) };
}

/** Ghi nhật ký cho thao tác dữ liệu chủ do CRUD thực hiện. */
export function logMasterAction(action, target) {
  logAction(action, target, { module: 'Dữ liệu chủ', category: 'Hoạt động người dùng' });
}

/** Tạo một nhóm dữ liệu chủ tùy chỉnh. */
export function createCategory(name) {
  if (getCategories().some(c => normalizeName(c.name) === normalizeName(name))) {
    const message = 'Tên nhóm đã tồn tại.';
    logBlocked('Tạo nhóm dữ liệu chủ', name, message);
    return { ok: false, code: 'DUPLICATE', message };
  }
  const id = `custom-${Date.now().toString(36)}`;
  masterCatsStore.update(list => [...list, { id, name }]);
  masterStore.update(state => ({ ...state, [id]: [] }));
  logAction('Tạo nhóm dữ liệu chủ', name, { module: 'Dữ liệu chủ', category: 'Hoạt động người dùng' });
  return { ok: true, data: { id, name } };
}

/** Đổi tên nhóm dữ liệu chủ tùy chỉnh. */
export function renameCategory(id, name) {
  const category = masterCatsStore.get().find(c => c.id === id);
  if (!category) return { ok: false, code: 'NOT_FOUND', message: 'Không tìm thấy nhóm dữ liệu.' };
  if (getCategories().some(c => c.id !== id && normalizeName(c.name) === normalizeName(name))) {
    const message = 'Tên nhóm đã tồn tại.';
    logBlocked('Đổi tên nhóm dữ liệu chủ', name, message);
    return { ok: false, code: 'DUPLICATE', message };
  }
  masterCatsStore.update(list => list.map(c => c.id === id ? { ...c, name } : c));
  logAction('Đổi tên nhóm dữ liệu chủ', name, { module: 'Dữ liệu chủ', category: 'Hoạt động người dùng' });
  return { ok: true, data: { ...category, name } };
}

/** Xóa nhóm tùy chỉnh cùng dữ liệu bên trong; nhóm dựng sẵn không thể bị xóa. */
export function removeCategory(id) {
  const category = masterCatsStore.get().find(c => c.id === id);
  if (!category) {
    const message = 'Chỉ có thể xóa nhóm dữ liệu tự tạo.';
    logBlocked('Xóa nhóm dữ liệu chủ', id, message);
    return { ok: false, code: 'INVALID', message };
  }
  masterCatsStore.update(list => list.filter(c => c.id !== id));
  masterStore.update(state => { const { [id]: removed, ...rest } = state; return rest; });
  logAction('Xóa nhóm dữ liệu chủ', category.name, { module: 'Dữ liệu chủ', category: 'Hoạt động người dùng' });
  return { ok: true, data: category };
}

/** Đếm các bản ghi đang tham chiếu tới một tên bản ghi trong nhóm khác. */
export function countReferences(categoryId, rowName) {
  const refs = { uoms: [['products', 'uom'], ['materials', 'uom']], terms: [['suppliers', 'term']] };
  return (refs[categoryId] ?? []).reduce((count, [id, key]) => count + getRows(id).filter(row => row[key] === rowName).length, 0);
}

/** Trả về số tham chiếu đến trung tâm chi phí hoặc lợi nhuận. */
export function countCenterReferences(code) {
  const all = masterStore.get();
  return Object.values(all).flat().filter(row => row.costCenter === code || row.profitCenter === code).length;
}
