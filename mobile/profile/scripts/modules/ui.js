/**
 * ui.js — Các tiện ích giao diện chung:
 * thanh tiến độ cuộn, header đổi kiểu khi cuộn, menu mobile,
 * highlight mục menu theo section, hiệu ứng reveal khi cuộn.
 */
import { store } from '../state.js';
import { applyStagger } from './motion.js';
import { t, onLangChange } from '../core/i18n.js';

/** Thanh tiến độ cuộn — gom sự kiện scroll vào 1 lần/khung hình bằng rAF */
export function initScrollProgress() {
  const bar = document.getElementById('scroll-progress-bar');
  const header = document.getElementById('site-header');
  let ticking = false;

  const update = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const ratio = max > 0 ? doc.scrollTop / max : 0;
    bar.style.transform = `scaleX(${ratio})`; // transform: không gây reflow
    header.classList.toggle('is-scrolled', doc.scrollTop > 8);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true }); // passive: trình duyệt không phải chờ JS → cuộn mượt hơn

  update();
}

/** Menu mobile */
export function initNav() {
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');

  const apply = (open) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', t(open ? 'a11y.menuClose' : 'a11y.menuOpen'));
  };

  toggle.addEventListener('click', () => store.set({ navOpen: !store.get('navOpen') }));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) store.set({ navOpen: false });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && store.get('navOpen')) {
      store.set({ navOpen: false });
      toggle.focus();
    }
  });
  // Click ra ngoài để đóng
  document.addEventListener('click', (e) => {
    if (store.get('navOpen') && !e.target.closest('#nav-menu, #nav-toggle')) store.set({ navOpen: false });
  });
  // Mở rộng màn hình thì đóng menu
  window.matchMedia('(min-width: 721px)').addEventListener?.('change', (e) => {
    if (e.matches) store.set({ navOpen: false });
  });

  store.subscribe((state, changed) => {
    if (changed.includes('navOpen')) apply(state.navOpen);
  });
  onLangChange(() => apply(store.get('navOpen')));

  // Highlight link theo section đang xem
  const links = [...menu.querySelectorAll('a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) store.set({ activeSection: entry.target.id });
    }
  }, { rootMargin: '-45% 0px -50% 0px' }); // "đường giữa màn hình"

  sections.forEach((s) => observer.observe(s));

  store.subscribe((state, changed) => {
    if (!changed.includes('activeSection')) return;
    links.forEach((a) => {
      const active = a.getAttribute('href') === `#${state.activeSection}`;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  });
}

/** Hiện phần tử khi cuộn tới. Gọi lại được cho phần tử render sau. */
let revealObserver = null;
export function observeReveal(root = document) {
  applyStagger(root); // độ trễ lần lượt cho các phần tử cùng nhóm
  if (!('IntersectionObserver' in window)) {
    root.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    return;
  }
  revealObserver ??= new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target); // chỉ animate 1 lần → nhẹ máy
      }
    }
  }, { threshold: 0.12 });

  root.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => revealObserver.observe(el));
}

export function initFooter() {
  document.getElementById('year').textContent = new Date().getFullYear();
}

/**
 * Khóa cuộn trang nền khi mở modal. Đếm số lần khóa để nhiều modal lồng nhau vẫn đúng.
 */
let lockCount = 0;
export function lockScroll(lock) {
  lockCount = Math.max(0, lockCount + (lock ? 1 : -1));
  document.documentElement.classList.toggle('is-locked', lockCount > 0);
}
