/**
 * Neon Snake — Rắn săn mồi.
 *
 * Điểm kỹ thuật đáng chú ý:
 *  - Logic chạy theo "nhịp" (tick) riêng, tách khỏi tốc độ khung hình. Vẽ vẫn 60 FPS
 *    và nội suy vị trí đầu rắn giữa 2 tick → chuyển động mượt.
 *  - Hàng đợi hướng (tối đa 2 lệnh): bấm ↑ rồi ← thật nhanh trong cùng một tick vẫn
 *    được thực hiện tuần tự, và không bao giờ quay đầu 180° tự cắn mình.
 */
import { GameShell } from '../shared/engine.js';

const COLS = 20;
const ROWS = 20;
const CELL = 18;
const W = COLS * CELL;
const H = ROWS * CELL;

const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const START_INTERVAL = 0.14; // giây/ô
const MIN_INTERVAL = 0.065;
const GOLD_LIFETIME = 5;

const game = {
  width: W,
  height: H,
  swipe: true, // engine chuyển vuốt thành onAction('up'|'down'|...)

  init(shell) {
    this.shell = shell;
  },

  reset() {
    const cx = Math.floor(COLS / 2);
    const cy = Math.floor(ROWS / 2);
    this.snake = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }];
    this.prevSnake = this.snake.map((s) => ({ ...s }));
    this.dir = DIRS.right;
    this.queue = [];
    this.interval = START_INTERVAL;
    this.tickTimer = 0;
    this.grow = 0;
    this.eaten = 0;
    this.gold = null;
    this.time = 0;
    this.flash = 0;
    this.food = this.randomFreeCell();
  },

  onAction(action) {
    const next = DIRS[action];
    if (!next) return;
    // So với hướng CUỐI trong hàng đợi (hoặc hướng hiện tại)
    const last = this.queue.at(-1) ?? this.dir;
    const isReverse = next.x === -last.x && next.y === -last.y;
    const isSame = next === last;
    if (!isReverse && !isSame && this.queue.length < 2) this.queue.push(next);
  },

  randomFreeCell() {
    const occupied = new Set(this.snake.map((s) => `${s.x},${s.y}`));
    if (this.food) occupied.add(`${this.food.x},${this.food.y}`);
    if (this.gold) occupied.add(`${this.gold.x},${this.gold.y}`);
    const free = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  },

  tick() {
    if (this.queue.length) this.dir = this.queue.shift();
    this.prevSnake = this.snake.map((s) => ({ ...s }));

    const head = this.snake[0];
    const next = { x: head.x + this.dir.x, y: head.y + this.dir.y };

    // Đâm tường
    if (next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS) return this.die();

    // Đuôi sẽ dịch đi trong tick này (nếu không đang dài ra) → được phép đi vào ô đuôi cũ
    const body = this.grow > 0 ? this.snake : this.snake.slice(0, -1);
    if (body.some((s) => s.x === next.x && s.y === next.y)) return this.die();

    this.snake.unshift(next);
    if (this.grow > 0) this.grow--;
    else this.snake.pop();

    const s = this.shell;
    if (this.food && next.x === this.food.x && next.y === this.food.y) {
      this.grow += 1;
      this.eaten++;
      s.addScore(10);
      s.sfx.pickup();
      this.interval = Math.max(MIN_INTERVAL, this.interval - 0.003);
      this.food = this.randomFreeCell();
      // Thỉnh thoảng xuất hiện mồi vàng
      if (!this.gold && this.eaten % 5 === 0) {
        const cell = this.randomFreeCell();
        if (cell) this.gold = { ...cell, life: GOLD_LIFETIME };
      }
    }
    if (this.gold && next.x === this.gold.x && next.y === this.gold.y) {
      this.grow += 3;
      s.addScore(30 + Math.ceil(this.gold.life) * 10); // ăn càng sớm càng nhiều điểm
      s.sfx.record();
      this.flash = 0.3;
      this.gold = null;
    }

    // Lấp đầy bàn cờ = thắng tuyệt đối
    if (!this.food) this.die();
  },

  die() {
    this.flash = 0.5;
    this.shell.gameOver();
  },

  update(dt) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (this.gold) {
      this.gold.life -= dt;
      if (this.gold.life <= 0) this.gold = null;
    }

    this.tickTimer += dt;
    while (this.tickTimer >= this.interval) {
      this.tickTimer -= this.interval;
      this.tick();
      if (this.shell.state !== 'running') return;
    }
  },

  draw(ctx) {
    // Nền bàn cờ
    ctx.fillStyle = '#0a0b14';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < ROWS; y++) {
      for (let x = (y % 2); x < COLS; x += 2) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }

    // Mồi thường
    const pulse = 1 + Math.sin(this.time * 8) * 0.12;
    if (this.food) {
      this.drawDot(ctx, this.food, '#f472b6', '#f472b6', 0.36 * pulse);
    }

    // Mồi vàng (nhấp nháy khi sắp hết hạn)
    if (this.gold) {
      const blinking = this.gold.life < 1.5 && Math.floor(this.time * 10) % 2 === 0;
      if (!blinking) this.drawDot(ctx, this.gold, '#fde047', '#facc15', 0.42 * pulse);
      // Vòng đếm ngược
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc((this.gold.x + 0.5) * CELL, (this.gold.y + 0.5) * CELL, CELL * 0.62,
        -Math.PI / 2, -Math.PI / 2 + (this.gold.life / GOLD_LIFETIME) * Math.PI * 2);
      ctx.stroke();
    }

    // Rắn — nội suy giữa tick trước và tick hiện tại để chuyển động mượt
    const running = this.shell.state === 'running';
    const t = running ? Math.min(1, this.tickTimer / this.interval) : 1;
    const len = this.snake.length;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 12;
    for (let i = len - 1; i >= 0; i--) {
      const cur = this.snake[i];
      const prev = this.prevSnake[i] ?? cur;
      const x = prev.x + (cur.x - prev.x) * t;
      const y = prev.y + (cur.y - prev.y) * t;
      const k = 1 - i / Math.max(len, 8); // nhạt dần về đuôi
      ctx.fillStyle = i === 0 ? '#a5f3fc' : `hsl(${185 + i * 2} 85% ${40 + k * 25}%)`;
      const pad = i === 0 ? 1 : 2;
      this.roundRect(ctx, x * CELL + pad, y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 5);
    }
    ctx.shadowBlur = 0;

    // Mắt rắn theo hướng đi
    const head = this.snake[0];
    const hp = this.prevSnake[0] ?? head;
    const hx = (hp.x + (head.x - hp.x) * t + 0.5) * CELL;
    const hy = (hp.y + (head.y - hp.y) * t + 0.5) * CELL;
    const { x: dx, y: dy } = this.dir;
    ctx.fillStyle = '#0a0b14';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(hx + dx * 3 + dy * side * 4, hy + dy * 3 - dx * side * 4, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nháy màn hình khi chết / ăn mồi vàng
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.35})`;
      ctx.fillRect(0, 0, W, H);
    }
  },

  drawDot(ctx, cell, fill, glow, radiusK) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc((cell.x + 0.5) * CELL, (cell.y + 0.5) * CELL, CELL * radiusK, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  },

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h); // trình duyệt cũ
    ctx.fill();
  },
};

new GameShell({
  id: 'snake',
  title: 'Neon Snake',
  help: 'Ăn mồi hồng (+10) để dài ra. Mồi vàng xuất hiện mỗi 5 lần ăn — ăn càng sớm càng nhiều điểm. Đừng đâm tường hay tự cắn mình!',
  root: document.getElementById('game'),
  game,
  controls: 'dpad',
});
