/**
 * motion.js — Các hiệu ứng chuyển động "cao cấp" nhưng nhẹ:
 *  - Spotlight: ánh sáng chạy theo con trỏ trên card (chỉ cập nhật CSS var, không reflow)
 *  - Tilt 3D nhẹ cho card dự án (chỉ với chuột, không áp dụng trên màn cảm ứng)
 *  - Hero spotlight theo con trỏ
 *  - Đếm số ở hero stats
 *  - Thanh chỉ báo trượt dưới menu
 *  - Nút "lên đầu trang" với vòng tiến độ
 *  - Stagger: phần tử .reveal cùng nhóm xuất hiện lần lượt
 * Tất cả đều tắt khi người dùng bật prefers-reduced-motion.
 */
import { prefersReducedMotion } from '../core/dom.js';
import { store } from '../state.js';

const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Gom các cập nhật vào 1 lần / khung hình */
function rafThrottle(fn) {
  let frame = 0;
  let lastArgs;
  return (...args) => {
    lastArgs = args;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; fn(...lastArgs); });
  };
}

/** Spotlight + tilt: một listener ủy quyền cho mọi card (kể cả card render lại khi lọc) */
export function initSpotlight() {
  if (!finePointer()) return;
  const reduce = prefersReducedMotion();

  const move = rafThrottle((card, x, y) => {
    const r = card.getBoundingClientRect();
    const px = (x - r.left) / r.width;
    const py = (y - r.top) / r.height;
    card.style.setProperty('--mx', `${px * 100}%`);
    card.style.setProperty('--my', `${py * 100}%`);
    if (!reduce && card.classList.contains('project-card')) {
      card.style.setProperty('--rx', `${(0.5 - py) * 6}deg`);
      card.style.setProperty('--ry', `${(px - 0.5) * 8}deg`);
    }
  });

  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.spotlight');
    if (card) move(card, e.clientX, e.clientY);
  }, { passive: true });

  document.addEventListener('pointerout', (e) => {
    const card = e.target.closest?.('.spotlight');
    if (card && !card.contains(e.relatedTarget)) {
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    }
  }, { passive: true });
}

/** Vầng sáng trong hero chạy theo con trỏ */
export function initHeroSpotlight() {
  const hero = document.querySelector('.hero');
  if (!hero || !finePointer() || prefersReducedMotion()) return;
  const update = rafThrottle((x, y) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--hx', `${x - r.left}px`);
    hero.style.setProperty('--hy', `${y - r.top}px`);
  });
  hero.addEventListener('pointermove', (e) => update(e.clientX, e.clientY), { passive: true });
  hero.addEventListener('pointerenter', () => hero.classList.add('is-hovered'));
  hero.addEventListener('pointerleave', () => hero.classList.remove('is-hovered'));
}

/** Đếm số 0 → giá trị khi hero stats vào khung nhìn */
export function initCounters() {
  const els = document.querySelectorAll('[data-count]');
  if (!els.length || prefersReducedMotion() || !('IntersectionObserver' in window)) return;

  const run = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix ?? '';
    const duration = 1200;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      run(entry.target);
      obs.unobserve(entry.target);
    }
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

/** Thanh chỉ báo trượt tới link menu đang active / đang hover */
export function initNavIndicator() {
  const menu = document.getElementById('nav-menu');
  const indicator = menu?.querySelector('.nav-indicator');
  if (!indicator) return;
  const desktop = window.matchMedia('(min-width: 721px)');

  const moveTo = (link) => {
    if (!link || !desktop.matches) {
      indicator.style.opacity = '0';
      return;
    }
    const m = menu.getBoundingClientRect();
    const r = link.getBoundingClientRect();
    indicator.style.width = `${r.width}px`;
    indicator.style.transform = `translateX(${r.left - m.left}px)`;
    indicator.style.opacity = '1';
  };
  const active = () => menu.querySelector('a.is-active');

  menu.addEventListener('pointerover', (e) => {
    const a = e.target.closest('a');
    if (a) moveTo(a);
  });
  menu.addEventListener('pointerleave', () => moveTo(active()));
  store.subscribe((_, changed) => {
    if (changed.includes('activeSection')) requestAnimationFrame(() => moveTo(active()));
  });
  window.addEventListener('resize', rafThrottle(() => moveTo(active())), { passive: true });
  document.fonts?.ready.then(() => moveTo(active()));
}

/** Nút nổi lên đầu trang: hiện sau khi cuộn qua hero, vòng tròn = % đã cuộn */
export function initToTop() {
  const btn = document.getElementById('to-top');
  if (!btn) return;
  const update = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const ratio = max > 0 ? doc.scrollTop / max : 0;
    btn.style.setProperty('--progress', String(ratio * 100));
    btn.classList.toggle('is-visible', doc.scrollTop > window.innerHeight * 0.6);
  };
  window.addEventListener('scroll', rafThrottle(update), { passive: true });
  update();
}

/**
 * Gán --i (thứ tự) cho các .reveal anh em trong cùng một cha
 * để CSS tạo độ trễ lần lượt (stagger). Gọi lại được sau khi render.
 */
export function applyStagger(root = document) {
  const parents = new Set([...root.querySelectorAll('.reveal')].map((el) => el.parentElement));
  if (root !== document && root.querySelector(':scope > .reveal')) parents.add(root);
  for (const parent of parents) {
    let i = 0;
    for (const child of parent.children) {
      if (child.classList.contains('reveal')) child.style.setProperty('--i', String(Math.min(i++, 8)));
    }
  }
}

/** Chạy một thay đổi DOM trong View Transition nếu trình duyệt hỗ trợ */
export function withViewTransition(update) {
  if (!document.startViewTransition || prefersReducedMotion()) {
    update();
    return null;
  }
  return document.startViewTransition(update);
}
