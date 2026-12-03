/**
 * preferences.js — Theme sáng/tối + bật/tắt âm thanh toàn site.
 * Cả hai đều lưu trong store (tự persist vào localStorage).
 */
import { store } from '../state.js';
import { audio, sfx } from '../../shared/audio.js';
import { withViewTransition } from './motion.js';

function setIcon(button, name) {
  button.querySelector('use')?.setAttribute('href', `#i-${name}`);
}

export function initTheme() {
  const btn = document.getElementById('theme-toggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  const apply = (theme) => {
    document.documentElement.dataset.theme = theme;
    // Icon hiển thị chế độ SẼ chuyển sang
    setIcon(btn, theme === 'dark' ? 'sun' : 'moon');
    btn.setAttribute('aria-label', theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
    metaTheme?.setAttribute('content', theme === 'dark' ? '#0b0d12' : '#f6f7fb');
  };

  apply(store.get('theme'));

  btn.addEventListener('click', () => {
    const next = store.get('theme') === 'dark' ? 'light' : 'dark';
    // Hiệu ứng "loang" theme mới từ vị trí nút (View Transitions API, có fallback)
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = withViewTransition(() => store.set({ theme: next }));
    vt?.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
    sfx.toggle();
  });

  store.subscribe((state, changed) => {
    if (changed.includes('theme')) apply(state.theme);
  });

  // Nếu người dùng CHƯA chọn tay, theo dõi theme hệ điều hành
  window.matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', (e) => {
    if (localStorage.getItem('site:theme') == null) store.set({ theme: e.matches ? 'light' : 'dark' });
  });
}

export function initSound() {
  const btn = document.getElementById('sound-toggle');

  const apply = (muted) => {
    audio.setMuted(muted);
    setIcon(btn, muted ? 'mute' : 'sound');
    btn.setAttribute('aria-pressed', String(muted));
    btn.setAttribute('aria-label', muted ? 'Bật âm thanh' : 'Tắt âm thanh');
  };

  apply(store.get('muted'));

  btn.addEventListener('click', () => {
    store.set({ muted: !store.get('muted') });
    sfx.toggle(); // chỉ kêu khi vừa BẬT lại
  });

  store.subscribe((state, changed) => {
    if (changed.includes('muted')) apply(state.muted);
  });
}
