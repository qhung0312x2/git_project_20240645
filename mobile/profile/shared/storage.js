/**
 * storage.js — Bọc localStorage an toàn.
 * Lý do: Safari chế độ riêng tư / trình duyệt chặn cookie có thể ném lỗi khi truy cập
 * localStorage. Bọc try/catch để site vẫn chạy (chỉ là không lưu được).
 */
const memoryFallback = new Map();

function canUse() {
  try {
    const k = '__test__';
    window.localStorage.setItem(k, k);
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

const available = canUse();

export const storage = {
  /** Đọc giá trị JSON, trả về `fallback` nếu không có hoặc lỗi */
  get(key, fallback = null) {
    try {
      const raw = available ? window.localStorage.getItem(key) : memoryFallback.get(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    const raw = JSON.stringify(value);
    try {
      if (available) window.localStorage.setItem(key, raw);
      else memoryFallback.set(key, raw);
    } catch {
      memoryFallback.set(key, raw); // hết quota → giữ tạm trong RAM
    }
  },

  remove(key) {
    try {
      if (available) window.localStorage.removeItem(key);
    } catch { /* bỏ qua */ }
    memoryFallback.delete(key);
  },
};
