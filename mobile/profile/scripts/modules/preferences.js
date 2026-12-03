/**
 * preferences.js — Theme sáng/tối + bật/tắt âm thanh toàn site.
 * Cả hai đều lưu trong store (tự persist vào localStorage).
 */
import { store } from '../state.js';
import { audio, sfx } from '../../shared/audio.js';
import { withViewTransition } from './motion.js';
import { t, applyStatic, onLangChange } from '../core/i18n.js';
import { prefersReducedMotion } from '../core/dom.js';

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
    btn.setAttribute('aria-label', t(theme === 'dark' ? 'a11y.toLight' : 'a11y.toDark'));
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
  onLangChange(() => apply(store.get('theme')));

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
    btn.setAttribute('aria-label', t(muted ? 'a11y.soundOn' : 'a11y.soundOff'));
  };

  apply(store.get('muted'));

  btn.addEventListener('click', () => {
    store.set({ muted: !store.get('muted') });
    sfx.toggle(); // chỉ kêu khi vừa BẬT lại
  });

  store.subscribe((state, changed) => {
    if (changed.includes('muted')) apply(state.muted);
  });
  onLangChange(() => apply(store.get('muted')));
}

/**
 * Nút chuyển ngôn ngữ Việt ⇄ Hàn.
 * Nội dung mờ đi rất nhanh rồi hiện lại (~250ms) để việc đổi chữ không bị "giật".
 */
export function initLanguage() {
  const btn = document.getElementById('lang-toggle');
  const metaDesc = document.querySelector('meta[name="description"]');
  const ogTitle = document.querySelector('meta[property="og:title"]');
  const ogLocale = document.querySelector('meta[property="og:locale"]');

  const apply = (lang) => {
    document.documentElement.lang = lang;
    document.title = t('meta.title');
    metaDesc?.setAttribute('content', t('meta.desc'));
    ogTitle?.setAttribute('content', t('meta.title'));
    ogLocale?.setAttribute('content', lang === 'ko' ? 'ko_KR' : 'vi_VN');
    applyStatic();
    btn.dataset.active = lang;
    btn.setAttribute('aria-label', t('a11y.lang'));
  };

  apply(store.get('lang'));

  const FADE_OUT = 110;
  let pending = 0;
  btn.addEventListener('click', () => {
    if (pending) return; // đang đổi dở → bỏ qua click dồn
    const next = store.get('lang') === 'vi' ? 'ko' : 'vi';
    const targets = [document.getElementById('main'), document.getElementById('nav-menu'), document.querySelector('.site-footer')]
      .filter(Boolean);
    const fade = !prefersReducedMotion() && 'animate' in Element.prototype;

    // Dùng setTimeout thay vì chờ animation.finished: tab chạy nền có thể không bao giờ resolve
    const swap = () => {
      pending = 0;
      store.set({ lang: next });
      sfx.click?.();
      if (fade) {
        targets.forEach((el) => {
          el.getAnimations().forEach((a) => a.cancel());
          el.animate([{ opacity: 0, filter: 'blur(4px)' }, { opacity: 1, filter: 'blur(0)' }],
            { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        });
      }
    };

    if (!fade) return swap();
    targets.forEach((el) =>
      el.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(4px)' }],
        { duration: FADE_OUT, easing: 'ease-in', fill: 'forwards' }));
    pending = setTimeout(swap, FADE_OUT);
  });

  onLangChange(apply);
}
