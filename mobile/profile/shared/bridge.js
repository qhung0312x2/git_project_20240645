/**
 * bridge.js — Giao thức postMessage giữa trang chính (host) và game (iframe).
 *
 * Mọi tin nhắn có dạng { type: 'arcade:*', ...payload }.
 * An toàn: luôn chỉ định targetOrigin = origin hiện tại khi gửi, và khi nhận
 * thì kiểm tra cả event.origin lẫn event.source.
 */
export const MSG = Object.freeze({
  // game → host
  READY: 'arcade:ready',          // { id }
  GAME_OVER: 'arcade:game-over',  // { id, score, best, rank }
  // host → game
  SET_MUTED: 'arcade:set-muted',  // { muted }
  PAUSE: 'arcade:pause',          // {}
});

/** Kiểm tra tin nhắn đến có hợp lệ không */
export function isTrustedMessage(event, expectedSource = null) {
  if (event.origin !== window.location.origin) return false;
  if (expectedSource && event.source !== expectedSource) return false;
  const data = event.data;
  return Boolean(data && typeof data.type === 'string' && data.type.startsWith('arcade:'));
}

/** Game gửi lên trang cha (không làm gì nếu game đang chạy độc lập) */
export function postToParent(type, payload = {}) {
  if (window.parent === window) return;
  window.parent.postMessage({ type, ...payload }, window.location.origin);
}

/** Host gửi xuống iframe */
export function postToFrame(frame, type, payload = {}) {
  frame?.contentWindow?.postMessage({ type, ...payload }, window.location.origin);
}
