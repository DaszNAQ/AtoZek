import { settingsStore } from '../data/stores.js';

const hex = c => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#2B4FD8');
const rgb = c => [1, 3, 5].map(i => parseInt(hex(c).slice(i, i + 2), 16));
const toHex = a => `#${a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const lin = v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = c => { const [r, g, b] = rgb(c).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

// Độ tương phản của chữ trắng trên màu này (WCAG cần ≥ 4.5 cho chữ thường)
export const contrastOnWhite = c => 1.05 / (lum(c) + 0.05);

// Áp tên hệ thống, logo, màu chủ đạo, mật độ và chân trang từ cài đặt.
export function applyBranding() {
  const s = settingsStore.get();
  const root = document.documentElement;
  const base = rgb(s.branding.primaryColor);
  root.style.setProperty('--primary', hex(s.branding.primaryColor));
  root.style.setProperty('--primary-hover', toHex(mix(base, [0, 0, 0], 0.15)));
  root.style.setProperty('--primary-ink', toHex(mix(base, [0, 0, 0], 0.3)));
  root.style.setProperty('--primary-soft', toHex(mix(base, [255, 255, 255], 0.88)));
  root.dataset.density = s.branding.density;

  const name = document.querySelector('.brand__name');
  const logo = document.querySelector('.brand__logo');
  const footer = document.querySelector('.app-footer');
  if (name) name.textContent = s.general.systemName || 'ERP Admin';
  if (logo) logo.textContent = (s.branding.logoText || 'E').slice(0, 2);
  if (footer) footer.hidden = !s.branding.showFooter;
}