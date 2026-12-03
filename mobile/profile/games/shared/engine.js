/**
 * engine.js — GameShell: "khung" dùng chung cho mọi mini-game.
 *
 * GameShell lo phần lặp lại ở mọi game:
 *   - Vòng lặp fixed-timestep bằng requestAnimationFrame (vật lý ổn định ở mọi tần số màn hình)
 *   - Máy trạng thái: start → running ⇄ paused → over → running...
 *   - Bàn phím (Arrow/WASD/Space/P/Esc), nút ảo cảm ứng, vuốt, kéo
 *   - Chặn cuộn trang khi chơi, tự pause khi rời tab
 *   - HUD điểm, High Score + bảng xếp hạng (shared/scores.js)
 *   - Fullscreen, Mute riêng của game, giao tiếp với host qua postMessage
 *
 * Mỗi game chỉ cần cung cấp một object:
 * {
 *   width, height,                    // kích thước logic (px) — toạ độ trong game
 *   init?(shell)                      // gọi 1 lần
 *   reset()                           // bắt đầu ván mới
 *   update(dt)                        // dt cố định = 1/60 giây
 *   draw(ctx)                         // vẽ khung hình
 *   onAction?(action)                 // 'up'|'down'|'left'|'right'|'action' khi đang chơi
 *   onPointer?(type, x, y)            // 'down'|'move'|'up' theo toạ độ logic (game kéo-thả)
 *   swipe?: boolean                   // true → vuốt trên canvas = onAction(hướng)
 * }
 */
import { storage } from '../../shared/storage.js';
import { audio, sfx } from '../../shared/audio.js';
import { scoreRepo } from '../../shared/scores.js';
import { MSG, postToParent, isTrustedMessage } from '../../shared/bridge.js';

const KEY_MAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'action',
  Enter: 'confirm',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute',
  KeyF: 'fullscreen',
};

const STEP = 1 / 60;          // bước vật lý cố định
const MAX_FRAME = 0.25;       // chặn "spiral of death" khi tab bị treo lâu
const RESTART_GUARD_MS = 450; // chống lỡ tay restart ngay khi vừa thua (đang giữ phím)

export class GameShell {
  /**
   * @param {object} opts
   * @param {string} opts.id            Trùng với id trong scripts/data/games.js
   * @param {string} opts.title
   * @param {string} opts.help          Hướng dẫn ngắn ở màn hình Start
   * @param {HTMLElement} opts.root
   * @param {object} opts.game
   * @param {'dpad'|'lr'|'tap'} [opts.controls] Kiểu nút ảo trên mobile
   * @param {string} [opts.actionLabel] Chữ trên nút hành động (kiểu 'lr' / 'tap')
   */
  constructor({ id, title, help, root, game, controls = 'dpad', actionLabel = 'LƯỚT' }) {
    this.id = id;
    this.title = title;
    this.help = help;
    this.root = root;
    this.game = game;
    this.width = game.width;
    this.height = game.height;
    this.controlsType = controls;
    this.actionLabel = actionLabel;

    this.state = 'start';
    this.score = 0;
    this.best = 0;
    this.held = new Set();     // phím/nút đang được giữ
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
    this.overAt = 0;
    this.playerName = storage.get('arcade:player', 'Player');
    this.muted = storage.get('arcade:muted', false);
    this.embedded = new URLSearchParams(location.search).has('embed') || window.parent !== window;

    this._loop = this._loop.bind(this);

    this._buildDom();
    this._bindKeyboard();
    this._bindPointer();
    this._bindLifecycle();
    this._bindHost();
    this._resizeCanvas();
    this._applyMuted();

    game.init?.(this);
    game.reset();
    this._render();
    this._showOverlay('start');

    scoreRepo.getBest(id).then((b) => { this.best = b; this._updateHud(); });
    postToParent(MSG.READY, { id });
  }

  /* =================== API cho game =================== */

  /** Đang giữ phím/nút cho hành động này? (dùng cho chuyển động liên tục) */
  isHeld(action) { return this.held.has(action); }

  setScore(value) {
    const v = Math.floor(value);
    if (v === this.score) return; // chỉ chạm DOM khi điểm đổi
    this.score = v;
    this._updateHud();
  }

  addScore(n) { this.setScore(this.score + n); }

  get sfx() { return sfx; }

  /* =================== Máy trạng thái =================== */

  start() {
    audio.unlock(); // mở khóa âm thanh trong thao tác người dùng
    this.game.reset();
    this.score = 0;
    this._updateHud();
    this.state = 'running';
    this.held.clear();
    this._hideOverlay();
    sfx.start();
    this._startLoop();
  }

  pause() {
    if (this.state !== 'running') return;
    this.state = 'paused';
    this._stopLoop();
    this.held.clear();
    sfx.pause();
    this._showOverlay('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'running';
    this._hideOverlay();
    this._startLoop();
  }

  togglePause() {
    if (this.state === 'running') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  async gameOver() {
    if (this.state !== 'running') return;
    this.state = 'over';
    this.overAt = performance.now();
    this._stopLoop();
    this.held.clear();
    sfx.hit();

    const result = await scoreRepo.submit(this.id, this.playerName, this.score);
    this.best = Math.max(this.best, this.score);
    this._updateHud();
    if (result.isRecord) setTimeout(() => sfx.record(), 450);

    this._showOverlay('over', result);
    postToParent(MSG.GAME_OVER, { id: this.id, score: this.score, best: this.best, rank: result.rank });
  }

  /* =================== Vòng lặp =================== */

  _startLoop() {
    this.lastTime = performance.now();
    this.accumulator = 0;
    if (!this.rafId) this.rafId = requestAnimationFrame(this._loop);
  }

  _stopLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  /**
   * Fixed timestep: logic luôn chạy theo bước 1/60s dù màn hình 60Hz, 120Hz hay bị giật.
   * → tốc độ game giống nhau trên mọi máy, va chạm không "xuyên" qua vật thể.
   */
  _loop(now) {
    this.rafId = null;
    if (this.state !== 'running') return;

    const frame = Math.min((now - this.lastTime) / 1000, MAX_FRAME);
    this.lastTime = now;
    this.accumulator += frame;

    while (this.accumulator >= STEP) {
      this.game.update(STEP);
      this.accumulator -= STEP;
      if (this.state !== 'running') break; // game over giữa chừng
    }

    this._render();
    if (this.state === 'running') this.rafId = requestAnimationFrame(this._loop);
  }

  _render() {
    this.game.draw(this.ctx);
  }

  /* =================== DOM =================== */

  _buildDom() {
    const root = this.root;
    root.classList.add('game-root');
    if (this.embedded) root.classList.add('is-embedded');
    root.style.setProperty('--game-ar', `${this.width} / ${this.height}`);
    root.style.setProperty('--game-ratio', String(this.width / this.height));

    root.innerHTML = `
      <div class="game-hud">
        <a class="hud-back" href="../../index.html#arcade">← Trang chủ</a>
        <div class="hud-stats" aria-live="off">
          <span>Điểm <b data-ui="score">0</b></span>
          <span>Kỷ lục <b data-ui="best">0</b></span>
        </div>
        <div class="hud-actions">
          <button type="button" class="hud-btn" data-cmd="pause" aria-label="Tạm dừng (P)" title="Tạm dừng (P)">❚❚</button>
          <button type="button" class="hud-btn" data-cmd="mute" aria-label="Tắt tiếng game (M)" title="Âm thanh (M)">🔊</button>
          <button type="button" class="hud-btn" data-cmd="fullscreen" aria-label="Toàn màn hình (F)" title="Toàn màn hình (F)">⛶</button>
        </div>
      </div>
      <div class="game-stage" data-ui="stage">
        <canvas data-ui="canvas" tabindex="-1" role="img" aria-label="Màn hình trò chơi ${this.title}"></canvas>
        <div class="game-overlay" data-ui="overlay" hidden>
          <div class="overlay-card" role="dialog" aria-modal="false" aria-labelledby="ov-title">
            <h1 id="ov-title" data-ui="ov-title"></h1>
            <div data-ui="ov-body"></div>
            <div class="overlay-actions" data-ui="ov-actions"></div>
          </div>
        </div>
      </div>
      <div class="touch-controls touch-${this.controlsType}" data-ui="controls" aria-hidden="true"></div>
    `;

    const $ = (name) => root.querySelector(`[data-ui="${name}"]`);
    this.ui = {
      score: $('score'), best: $('best'), stage: $('stage'), canvas: $('canvas'),
      overlay: $('overlay'), ovTitle: $('ov-title'), ovBody: $('ov-body'), ovActions: $('ov-actions'),
      controls: $('controls'),
      muteBtn: root.querySelector('[data-cmd="mute"]'),
      pauseBtn: root.querySelector('[data-cmd="pause"]'),
    };
    this.canvas = this.ui.canvas;
    this.ctx = this.canvas.getContext('2d', { alpha: false }); // alpha:false → vẽ nhanh hơn

    // Nút điều khiển ảo (chỉ hiện trên thiết bị cảm ứng qua CSS)
    const buttons = {
      lr: [['left', '◀'], ['action', this.actionLabel], ['right', '▶']],
      tap: [['action', this.actionLabel]],
      dpad: [['up', '▲'], ['left', '◀'], ['right', '▶'], ['down', '▼']],
    }[this.controlsType];
    this.ui.controls.innerHTML = buttons
      .map(([a, label]) => `<button type="button" class="pad-btn pad-${a}" data-action="${a}" tabindex="-1">${label}</button>`)
      .join('');

    // Các nút lệnh (HUD + overlay)
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cmd]');
      if (!btn) return;
      audio.unlock();
      this._command(btn.dataset.cmd);
    });
  }

  _command(cmd) {
    switch (cmd) {
      case 'start':
      case 'restart': this.start(); break;
      case 'resume': this.resume(); break;
      case 'pause': this.togglePause(); break;
      case 'mute': this.toggleMute(); break;
      case 'fullscreen': this.toggleFullscreen(); break;
    }
  }

  _updateHud() {
    this.ui.score.textContent = this.score.toLocaleString('vi-VN');
    this.ui.best.textContent = Math.max(this.best, this.score).toLocaleString('vi-VN');
    this.ui.pauseBtn.textContent = this.state === 'paused' ? '▶' : '❚❚';
  }

  /** Overlay cho các trạng thái start / paused / over. Tên người chơi dùng textContent (chống XSS). */
  _showOverlay(kind, result = null) {
    const { overlay, ovTitle, ovBody, ovActions } = this.ui;
    ovBody.replaceChildren();
    ovActions.replaceChildren();

    const p = (text, cls = '') => Object.assign(document.createElement('p'), { textContent: text, className: cls });
    const button = (cmd, text, primary = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.cmd = cmd;
      b.className = `ov-btn${primary ? ' is-primary' : ''}`;
      b.textContent = text;
      return b;
    };

    if (kind === 'start') {
      ovTitle.textContent = this.title;
      ovBody.append(p(this.help, 'ov-help'));

      // Ô nhập tên cho bảng xếp hạng
      const label = document.createElement('label');
      label.className = 'ov-name';
      label.textContent = 'Tên người chơi';
      const input = document.createElement('input');
      Object.assign(input, { type: 'text', maxLength: 16, value: this.playerName, autocomplete: 'nickname', spellcheck: false });
      input.addEventListener('change', () => {
        this.playerName = input.value.trim().slice(0, 16) || 'Player';
        storage.set('arcade:player', this.playerName);
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { input.dispatchEvent(new Event('change')); input.blur(); this.start(); }
      });
      label.append(input);
      ovBody.append(label, p('Space / Enter để bắt đầu · P/Esc tạm dừng · M tắt tiếng · F toàn màn hình', 'ov-keys'));
      ovActions.append(button('start', '▶ Bắt đầu', true));
    }

    if (kind === 'paused') {
      ovTitle.textContent = 'Tạm dừng';
      ovBody.append(p(`Điểm hiện tại: ${this.score.toLocaleString('vi-VN')}`));
      ovActions.append(button('resume', '▶ Tiếp tục', true), button('restart', '↻ Chơi lại'));
    }

    if (kind === 'over') {
      ovTitle.textContent = result?.isRecord ? '🏆 Kỷ lục mới!' : 'Game Over';
      ovBody.append(p(`Điểm: ${this.score.toLocaleString('vi-VN')}`, 'ov-score'));

      if (result?.top?.length) {
        const ol = document.createElement('ol');
        ol.className = 'ov-board';
        ol.setAttribute('aria-label', 'Bảng xếp hạng');
        result.top.forEach((entry, i) => {
          const li = document.createElement('li');
          if (i === result.rank) li.className = 'is-you';
          const name = document.createElement('span');
          name.textContent = entry.name;
          const score = document.createElement('b');
          score.textContent = entry.score.toLocaleString('vi-VN');
          li.append(name, score);
          ol.append(li);
        });
        ovBody.append(p('Bảng xếp hạng (máy này)', 'ov-board-title'), ol);
      }
      ovActions.append(button('restart', '↻ Chơi lại', true));
    }

    overlay.hidden = false;
    this._updateHud();
    // Đưa focus vào nút chính để người dùng bàn phím/screen reader thao tác ngay
    requestAnimationFrame(() => ovActions.querySelector('.is-primary')?.focus({ preventScroll: true }));
  }

  _hideOverlay() {
    this.ui.overlay.hidden = true;
    this._updateHud();
    this.canvas.focus?.({ preventScroll: true });
  }

  /* =================== Input =================== */

  _handleAction(action) {
    if (action === 'mute') return this.toggleMute();
    if (action === 'fullscreen') return this.toggleFullscreen();
    if (action === 'pause') return this.togglePause();

    const isGo = action === 'action' || action === 'confirm';

    if (this.state === 'start' || this.state === 'over') {
      if (isGo && performance.now() - this.overAt > RESTART_GUARD_MS) this.start();
      return;
    }
    if (this.state === 'paused') {
      if (isGo) this.resume();
      return;
    }
    if (action !== 'confirm') this.game.onAction?.(action);
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const action = KEY_MAP[e.code];
      if (!action) return;
      // Đang gõ tên → để yên cho ô input (trừ Escape)
      if (e.target.closest?.('input, textarea') && e.code !== 'Escape') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return; // không chặn phím tắt hệ thống

      // Chặn cuộn trang bằng mũi tên/Space và chặn nút đang focus bị "click" bởi Space/Enter
      e.preventDefault();

      const isMovement = ['up', 'down', 'left', 'right'].includes(action);
      if (e.repeat && !isMovement) return; // giữ phím P không bật/tắt liên tục
      this.held.add(action);
      if (!e.repeat) this._handleAction(action);
    });

    window.addEventListener('keyup', (e) => {
      const action = KEY_MAP[e.code];
      if (action) this.held.delete(action);
    });
  }

  _toLogical(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.width,
      y: ((e.clientY - rect.top) / rect.height) * this.height,
    };
  }

  _bindPointer() {
    // --- Nút ảo: giữ = held, nhấn = action ---
    const release = (e) => {
      const btn = e.target.closest?.('[data-action]');
      if (btn) { this.held.delete(btn.dataset.action); btn.classList.remove('is-down'); }
    };
    this.ui.controls.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      e.preventDefault(); // không focus, không double-tap zoom
      audio.unlock();
      btn.setPointerCapture?.(e.pointerId);
      btn.classList.add('is-down');
      this.held.add(btn.dataset.action);
      this._handleAction(btn.dataset.action);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => this.ui.controls.addEventListener(t, release));
    this.ui.controls.addEventListener('contextmenu', (e) => e.preventDefault()); // giữ lâu trên mobile

    // --- Canvas: chạm/kéo/vuốt ---
    let start = null;
    const stage = this.ui.stage;

    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.game-overlay')) return;
      audio.unlock();
      if (this.state !== 'running') {
        if (this.state !== 'paused') this._handleAction('action');
        return;
      }
      stage.setPointerCapture?.(e.pointerId);
      const pt = this._toLogical(e);
      start = { x: e.clientX, y: e.clientY, t: performance.now() };
      this.game.onPointer?.('down', pt.x, pt.y);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!start || this.state !== 'running') return;
      const pt = this._toLogical(e);
      this.game.onPointer?.('move', pt.x, pt.y);

      // Vuốt: nhận hướng ngay khi vượt ngưỡng → phản hồi nhanh, không cần nhấc tay
      if (this.game.swipe) {
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) > 24) {
          const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          this._handleAction(dir);
          start = { x: e.clientX, y: e.clientY, t: performance.now() };
        }
      }
    });

    const end = (e) => {
      if (!start) return;
      const pt = this._toLogical(e);
      this.game.onPointer?.('up', pt.x, pt.y);
      start = null;
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
  }

  _bindLifecycle() {
    // Rời tab / chuyển app → tự pause (rAF cũng tự dừng, nhưng pause để không "chết oan" khi quay lại)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    window.addEventListener('blur', () => { this.held.clear(); this.pause(); });

    // Chặn cử chỉ kéo-làm-mới / cuộn trên mobile khi chạm vào vùng game
    this.root.addEventListener('touchmove', (e) => {
      if (!e.target.closest('.game-overlay')) e.preventDefault();
    }, { passive: false });

    // Màn hình đổi DPR (kéo cửa sổ sang màn khác, zoom) → vẽ lại sắc nét
    window.addEventListener('resize', () => {
      this._resizeCanvas();
      if (this.state !== 'running') this._render();
    });

    document.addEventListener('fullscreenchange', () => this._onFullscreenChange());
    document.addEventListener('webkitfullscreenchange', () => this._onFullscreenChange());
  }

  _bindHost() {
    window.addEventListener('message', (event) => {
      if (!isTrustedMessage(event, window.parent)) return;
      const { type } = event.data;
      if (type === MSG.SET_MUTED) { this.muted = Boolean(event.data.muted); this._applyMuted(true); }
      if (type === MSG.PAUSE) this.pause();
    });
  }

  /**
   * Canvas sắc nét trên màn hình Retina: bộ đệm = kích thước logic × DPR,
   * rồi scale context để game vẫn vẽ theo toạ độ logic. Giới hạn DPR 2 để giữ FPS.
   */
  _resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(this.width * dpr);
    const h = Math.round(this.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* =================== Âm thanh & Fullscreen =================== */

  toggleMute() {
    this.muted = !this.muted;
    this._applyMuted(true);
    if (!this.muted) sfx.toggle();
  }

  _applyMuted(persist = false) {
    audio.setMuted(this.muted);
    if (persist) storage.set('arcade:muted', this.muted);
    this.ui.muteBtn.textContent = this.muted ? '🔇' : '🔊';
    this.ui.muteBtn.setAttribute('aria-label', this.muted ? 'Bật tiếng game (M)' : 'Tắt tiếng game (M)');
    this.ui.muteBtn.setAttribute('aria-pressed', String(this.muted));
  }

  toggleFullscreen() {
    const doc = document;
    const current = doc.fullscreenElement || doc.webkitFullscreenElement;
    if (current) {
      (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc);
      return;
    }
    if (this.root.classList.contains('is-pseudo-fs')) {
      this.root.classList.remove('is-pseudo-fs');
      return;
    }
    const request = this.root.requestFullscreen || this.root.webkitRequestFullscreen;
    if (request) {
      // iPhone Safari không hỗ trợ fullscreen cho phần tử thường → fallback CSS
      Promise.resolve(request.call(this.root)).catch(() => this.root.classList.add('is-pseudo-fs'));
    } else {
      this.root.classList.add('is-pseudo-fs');
    }
  }

  _onFullscreenChange() {
    const on = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    this.root.classList.toggle('is-fullscreen', on);
    this._resizeCanvas();
    this._render();
  }
}

/* =================== Tiện ích cho game =================== */
export const rand = (min, max) => min + Math.random() * (max - min);
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const circleHit = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r) ** 2;
