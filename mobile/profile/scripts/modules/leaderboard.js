/**
 * leaderboard.js — Bảng xếp hạng tổng của khu Arcade.
 *
 * Gom điểm cao nhất của mọi game từ scoreRepo (cùng nguồn với thẻ game),
 * tính tổng điểm và mở khóa huy hiệu. Chỉ đọc dữ liệu — không ghi gì.
 */
import { h, icon } from '../core/dom.js';
import { t, onLangChange } from '../core/i18n.js';
import { games } from '../data/games.js';
import { scoreRepo } from '../../shared/scores.js';

const HIGH_TOTAL = 5000; // ngưỡng huy hiệu "Cao thủ"

const BADGES = [
  { id: 'first', test: (s) => s.played >= 1 },
  { id: 'all', test: (s) => s.played === games.length },
  { id: 'high', test: (s) => s.total >= HIGH_TOTAL },
];

const fmt = (n) => n.toLocaleString('vi-VN');

async function collect() {
  const rows = await Promise.all(games.map(async (game) => {
    const top = await scoreRepo.getTop(game.id);
    return { game, score: top[0]?.score ?? 0, name: top[0]?.name ?? '' };
  }));
  const total = rows.reduce((sum, r) => sum + r.score, 0);
  const played = rows.filter((r) => r.score > 0).length;
  return { rows, total, played };
}

function renderRow({ game, score, name }, rank) {
  return h('li', { class: 'lb-row', style: { '--hue': game.hue } },
    h('span', { class: 'lb-rank' }, rank + 1),
    h('span', { class: 'lb-icon' }, icon(game.icon)),
    h('span', { class: 'lb-game' }, game.title,
      name ? h('small', {}, name) : null),
    h('strong', { class: 'lb-score' }, score > 0 ? fmt(score) : '—')
  );
}

function renderBadge(badge, unlocked) {
  return h('li', {
    class: `lb-badge${unlocked ? ' is-unlocked' : ''}`,
    title: t(`lb.badge.${badge.id}.desc`, { n: games.length, total: fmt(HIGH_TOTAL) }),
  },
    h('span', { class: 'lb-badge-name' }, t(`lb.badge.${badge.id}`)),
    h('span', { class: 'sr-only' }, t(unlocked ? 'lb.unlocked' : 'lb.locked'))
  );
}

export async function renderLeaderboard() {
  const root = document.getElementById('arcade-board');
  if (!root) return;

  const stats = await collect();
  // Xếp theo điểm giảm dần; game chưa chơi nằm cuối, giữ thứ tự gốc
  const rows = [...stats.rows].sort((a, b) => b.score - a.score);

  root.replaceChildren(
    h('div', { class: 'lb-head' },
      h('h3', { id: 'lb-title' }, t('lb.title')),
      h('p', { class: 'lb-total' }, t('lb.total'), h('strong', {}, fmt(stats.total)))
    ),
    stats.played === 0
      ? h('p', { class: 'lb-empty' }, t('lb.empty'))
      : h('ol', { class: 'lb-list' }, rows.map(renderRow)),
    h('ul', { class: 'lb-badges', 'aria-label': t('lb.badges') },
      BADGES.map((b) => renderBadge(b, b.test(stats))))
  );
}

export function initLeaderboard() {
  renderLeaderboard();
  onLangChange(renderLeaderboard);
}
