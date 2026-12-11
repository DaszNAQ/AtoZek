import { settingsStore } from '../data/stores.js';

// Áp tên hệ thống và ký hiệu logo từ cài đặt lên thanh bên.
export function applyBranding() {
  const s = settingsStore.get();
  const name = document.querySelector('.brand__name');
  const logo = document.querySelector('.brand__logo');
  if (name) name.textContent = s.general.systemName || 'ERP Admin';
  if (logo) logo.textContent = (s.branding.logoText || 'E').slice(0, 2);
}