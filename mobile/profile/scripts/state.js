/**
 * state.js — Instance store dùng chung cho toàn bộ trang profile.
 * Theme ban đầu đã được script inline trong <head> đặt lên <html data-theme>,
 * nên đọc lại từ đó để không bị lệch.
 */
import { createStore } from './core/store.js';

export const store = createStore(
  {
    theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
    muted: false,       // âm thanh toàn site (đồng bộ xuống game khi bật/tắt)
    navOpen: false,     // menu mobile
    activeSection: '',  // section đang hiển thị (để highlight menu)
  },
  { persist: ['theme', 'muted'] }
);
