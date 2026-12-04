/**
 * main.js — Điểm khởi động của trang profile.
 * Mỗi module khởi tạo độc lập; nếu một module lỗi, các module khác vẫn chạy.
 */
import { initTheme, initSound, initLanguage } from './modules/preferences.js';
import { initScrollProgress, initNav, initFooter, observeReveal } from './modules/ui.js';
import { initAbout } from './modules/about.js';
import { initNow } from './modules/now.js';
import { initProjects } from './modules/projects.js';
import { initArcade } from './modules/arcade.js';
import { initLeaderboard } from './modules/leaderboard.js';
import { initContact } from './modules/contact.js';
import { initSpotlight, initHeroSpotlight, initCounters, initNavIndicator, initToTop } from './modules/motion.js';

const modules = {
  initLanguage, initTheme, initSound, initScrollProgress, initNav, initFooter,
  initAbout, initNow, initProjects, initArcade, initLeaderboard, initContact,
  initSpotlight, initHeroSpotlight, initCounters, initNavIndicator, initToTop,
};

for (const [name, init] of Object.entries(modules)) {
  try {
    init();
  } catch (err) {
    console.error(`[main] ${name} lỗi:`, err);
  }
}

// Chạy sau cùng để bắt cả các phần tử vừa được render
observeReveal();
