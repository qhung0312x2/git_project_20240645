/**
 * arcade.js — Khu Arcade trên trang chủ (HOST).
 *
 * Nguyên tắc cô lập:
 * - Game chỉ được nạp vào <iframe> KHI người dùng bấm "Chơi" (lazy) → trang chủ tải nhanh.
 * - Đóng modal = đặt iframe về about:blank → trình duyệt hủy toàn bộ JS, rAF loop,
 *   AudioContext, listener bàn phím của game. Không rò rỉ bộ nhớ, không chạy ngầm.
 * - Game và host chỉ nói chuyện qua postMessage (shared/bridge.js).
 */
import { h, icon } from '../core/dom.js';
import { t, tr, onLangChange } from '../core/i18n.js';
import { games } from '../data/games.js';
import { store } from '../state.js';
import { scoreRepo } from '../../shared/scores.js';
import { MSG, isTrustedMessage, postToFrame } from '../../shared/bridge.js';
import { sfx } from '../../shared/audio.js';
import { lockScroll, observeReveal } from './ui.js';
import { renderLeaderboard } from './leaderboard.js';

let activeGame = null;
let lastTrigger = null;

function renderControls(game) {
  return h('p', { class: 'game-controls' },
    game.controls.map((group, gi) => [
      gi > 0 ? ' / ' : null,
      group.map((key) => [h('kbd', {}, key), ' ']),
    ]),
    ' ', tr(game.controlsHint)
  );
}

function renderCard(game) {
  return h('article', { class: 'game-card spotlight reveal', style: { '--hue': game.hue }, 'aria-labelledby': `g-${game.id}` },
    h('span', { class: 'game-icon' }, icon(game.icon)),
    h('h3', { id: `g-${game.id}` }, game.title),
    h('p', {}, tr(game.description)),
    renderControls(game),
    h('div', { class: 'game-footer' },
      h('span', { class: 'game-best' }, t('arcade.best'), h('strong', { dataset: { bestFor: game.id } }, '0')),
      h('button', {
        class: 'btn btn-primary btn-sm', type: 'button',
        dataset: { play: game.id }, 'aria-haspopup': 'dialog',
      }, icon('play'), t('arcade.play'))
    )
  );
}

async function refreshBest(gameId) {
  const el = document.querySelector(`[data-best-for="${gameId}"]`);
  if (el) el.textContent = (await scoreRepo.getBest(gameId)).toLocaleString('vi-VN');
}

function openGame(game, trigger) {
  const dialog = document.getElementById('game-modal');
  const frame = document.getElementById('game-frame');
  const url = `${game.path}index.html`;

  activeGame = game;
  lastTrigger = trigger;
  document.getElementById('gm-title').textContent = game.title;
  document.getElementById('gm-newtab').href = url;
  frame.title = t('arcade.frameTitle', { title: game.title });

  // ?embed=1 để game biết đang chạy trong iframe (ẩn link "về trang chủ"...)
  frame.src = `${url}?embed=1`;
  frame.addEventListener('load', () => frame.contentWindow?.focus(), { once: true });

  dialog.showModal();
  lockScroll(true);
  sfx.click();
}

function closeGame() {
  const dialog = document.getElementById('game-modal');
  if (dialog.open) dialog.close();
}

export function initArcade() {
  const grid = document.getElementById('game-grid');
  const dialog = document.getElementById('game-modal');
  const frame = document.getElementById('game-frame');

  grid.replaceChildren(...games.map(renderCard));
  games.forEach((g) => refreshBest(g.id));
  observeReveal(grid);

  onLangChange(() => {
    grid.replaceChildren(...games.map((g) => {
      const card = renderCard(g);
      card.classList.add('is-visible'); // đã hiện rồi thì không chạy lại hiệu ứng
      return card;
    }));
    games.forEach((g) => refreshBest(g.id));
    if (activeGame) frame.title = t('arcade.frameTitle', { title: activeGame.title });
  });

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-play]');
    const game = btn && games.find((g) => g.id === btn.dataset.play);
    if (game) openGame(game, btn);
  });

  dialog.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target === dialog) closeGame();
  });

  // Sự kiện 'close' bắn ra cho cả nút X, Esc, click nền → dọn dẹp tại một chỗ
  dialog.addEventListener('close', () => {
    frame.src = 'about:blank'; // ← hủy hoàn toàn game
    lockScroll(false);
    if (activeGame) refreshBest(activeGame.id);
    renderLeaderboard();
    activeGame = null;
    lastTrigger?.focus();
  });

  // Nhận tin nhắn từ game
  window.addEventListener('message', (event) => {
    if (!isTrustedMessage(event, frame.contentWindow)) return;
    const { type } = event.data;

    if (type === MSG.READY) {
      // Âm thanh toàn site là "công tắc tổng": site tắt → game tắt
      if (store.get('muted')) postToFrame(frame, MSG.SET_MUTED, { muted: true });
    } else if (type === MSG.GAME_OVER) {
      refreshBest(event.data.id);
      renderLeaderboard();
    }
  });

  // Đổi âm thanh site khi đang mở game → đồng bộ xuống game
  store.subscribe((state, changed) => {
    if (changed.includes('muted') && dialog.open) postToFrame(frame, MSG.SET_MUTED, { muted: state.muted });
  });

  // Rời tab khi đang mở game → yêu cầu game tạm dừng (game cũng tự xử lý visibilitychange)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open) postToFrame(frame, MSG.PAUSE);
  });
}
