/**
 * audio.js — Hiệu ứng âm thanh tổng hợp bằng Web Audio API.
 * - Không cần tải file âm thanh → 0 KB tài nguyên, không chậm trang.
 * - AudioContext chỉ được tạo SAU thao tác đầu tiên của người dùng
 *   (chính sách autoplay của Chrome/Safari chặn âm thanh trước đó).
 */
let ctx = null;
let master = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
  }
  // iOS Safari có thể "suspend" context khi chuyển tab → resume lại
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/**
 * Phát một nốt đơn giản.
 * @param {object} o
 * @param {number} o.freq       Tần số bắt đầu (Hz)
 * @param {number} [o.to]       Tần số kết thúc (trượt nốt)
 * @param {number} [o.duration] Thời lượng (giây)
 * @param {OscillatorType} [o.type]
 * @param {number} [o.volume]   0..1
 * @param {number} [o.delay]    Trễ trước khi phát (giây)
 */
export function playTone({ freq = 440, to = null, duration = 0.12, type = 'square', volume = 0.1, delay = 0 } = {}) {
  if (muted) return;
  const c = ensureContext();
  if (!c) return;

  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + duration);

  // Envelope ngắn để tránh tiếng "tách" khi bật/tắt
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export const audio = {
  /** Gọi trong handler click/keydown đầu tiên để "mở khóa" âm thanh */
  unlock: ensureContext,
  setMuted(value) { muted = Boolean(value); },
  isMuted: () => muted,
};

/** Bộ SFX dựng sẵn — thêm âm mới ở đây */
export const sfx = {
  click: () => playTone({ freq: 720, duration: 0.05, type: 'triangle', volume: 0.05 }),
  toggle: () => playTone({ freq: 520, to: 880, duration: 0.09, type: 'sine', volume: 0.07 }),
  start: () => {
    playTone({ freq: 440, duration: 0.08, type: 'square', volume: 0.06 });
    playTone({ freq: 660, duration: 0.08, type: 'square', volume: 0.06, delay: 0.08 });
    playTone({ freq: 880, duration: 0.12, type: 'square', volume: 0.06, delay: 0.16 });
  },
  pickup: () => playTone({ freq: 880, to: 1320, duration: 0.1, type: 'triangle', volume: 0.08 }),
  dash: () => playTone({ freq: 300, to: 900, duration: 0.12, type: 'sawtooth', volume: 0.04 }),
  hit: () => playTone({ freq: 220, to: 40, duration: 0.45, type: 'sawtooth', volume: 0.1 }),
  pause: () => playTone({ freq: 500, duration: 0.07, type: 'sine', volume: 0.06 }),
  record: () => {
    [523, 659, 784, 1047].forEach((f, i) =>
      playTone({ freq: f, duration: 0.14, type: 'triangle', volume: 0.07, delay: i * 0.1 }));
  },
};
