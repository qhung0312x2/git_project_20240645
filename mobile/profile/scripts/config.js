/**
 * config.js — Cấu hình có thể thay đổi khi deploy.
 */
export const CONFIG = {
  /**
   * Endpoint nhận form liên hệ. Để trống = chế độ demo (giả lập gửi thành công).
   * Ví dụ Formspree: 'https://formspree.io/f/xxxxxxx'
   * Hoặc API riêng / Supabase Edge Function sau này.
   */
  contactEndpoint: '',

  /** Email dự phòng (hiện ra nếu gửi thất bại) */
  contactEmail: 'qhung2525@gmail.com',
};
