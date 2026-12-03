/**
 * store.js — Quản lý trạng thái toàn cục tối giản (pub/sub).
 *
 * - Một nguồn sự thật duy nhất (single source of truth) cho theme, âm thanh, menu...
 * - Module nào cần thì `subscribe`, không module nào gọi trực tiếp module khác
 *   → giảm phụ thuộc chéo, dễ thêm/bớt tính năng.
 * - Các key trong `persist` tự động lưu/đọc localStorage.
 */
import { storage } from '../../shared/storage.js';

export function createStore(initialState, { persist = [], prefix = 'site:' } = {}) {
  const state = { ...initialState };
  const listeners = new Set();

  // Khôi phục giá trị đã lưu
  for (const key of persist) {
    const saved = storage.get(prefix + key, undefined);
    if (saved !== undefined) state[key] = saved;
  }

  return {
    get(key) {
      return key ? state[key] : { ...state };
    },

    /** Cập nhật một phần state; chỉ báo cho listener khi thực sự có thay đổi */
    set(patch) {
      const changed = [];
      for (const [key, value] of Object.entries(patch)) {
        if (!Object.is(state[key], value)) {
          state[key] = value;
          changed.push(key);
          if (persist.includes(key)) storage.set(prefix + key, value);
        }
      }
      if (changed.length) listeners.forEach((fn) => fn(state, changed));
    },

    /**
     * @param {(state: object, changedKeys: string[]) => void} fn
     * @returns {() => void} hàm hủy đăng ký
     */
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
