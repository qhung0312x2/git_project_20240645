/**
 * Neon Breakout — Game phá gạch.
 *
 * Luật:
 *  - Điều khiển thanh trượt đỡ bóng, phá hết gạch để qua màn. Có 3 mạng.
 *  - Gạch nhiều lớp (viền sáng hơn) cần đập nhiều lần. Mỗi lần trúng +10, phá vỡ +10 × số lớp.
 *  - Qua màn: +200 × số màn, bóng nhanh hơn và gạch dày hơn.
 *  - Vật phẩm rơi từ gạch vỡ: W = thanh dài (10s), M = thêm 2 bóng, P = bóng xuyên gạch (6s).
 *  - Space / nút PHÓNG / nhấc ngón tay để phóng bóng đang nằm trên thanh.
 */
import { GameShell, rand, clamp } from '../shared/engine.js';

const W = 360;
const H = 560;
const COLS = 8;
const MARGIN = 12;
const GAP = 4;
const BRICK_W = (W - MARGIN * 2 - GAP * (COLS - 1)) / COLS;
const BRICK_H = 14;
const TOP = 64;
const PADDLE_Y = H - 44;
const PADDLE_W = 64;
const PADDLE_WIDE = 100;
const PADDLE_SPEED = 340;
const BALL_R = 6;
const MAX_BOUNCE = (60 * Math.PI) / 180; // góc nảy tối đa so với phương thẳng đứng

const POWERS = {
  wide: { label: 'W', color: '#22d3ee' },
  multi: { label: 'M', color: '#facc15' },
  pierce: { label: 'P', color: '#f472b6' },
};

/**
 * Mẫu xếp gạch theo màn (lặp vòng). Mỗi hàm nhận (cột, hàng) và trả số lớp (0 = trống).
 * Số lớp được cộng thêm theo màn ở buildLevel.
 */
const PATTERNS = [
  (c, r) => (r < 5 ? 1 : 0),
  (c, r) => (r < 6 && (c + r) % 2 === 0 ? 2 : r < 6 ? 1 : 0),
  (c, r) => (r < 7 && Math.abs(c - 3.5) <= 3.5 - Math.abs(r - 3) ? 1 + (r === 3) : 0),
  (c, r) => (r < 6 && c !== 3 && c !== 4 ? (r % 2 ? 2 : 1) : r === 0 ? 3 : 0),
  (c, r) => (r < 7 && (c === 0 || c === 7 || r === 0 || r === 6 || (r === 3 && c > 1 && c < 6)) ? 2 : 0),
];

const game = {
  width: W,
  height: H,

  init(shell) {
    this.shell = shell;
  },

  reset() {
    this.level = 1;
    this.lives = 3;
    this.paddle = { x: W / 2, w: PADDLE_W };
    this.targetX = null;
    this.wideTimer = 0;
    this.pierceTimer = 0;
    this.drops = [];
    this.particles = [];
    this.flash = 0;
    this.banner = 0;
    this.buildLevel();
    this.serve();
  },

  buildLevel() {
    const pattern = PATTERNS[(this.level - 1) % PATTERNS.length];
    const extra = Math.floor((this.level - 1) / PATTERNS.length); // vòng sau gạch dày hơn
    this.bricks = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < COLS; c++) {
        const base = pattern(c, r);
        if (!base) continue;
        const hp = Math.min(3, base + extra);
        this.bricks.push({
          x: MARGIN + c * (BRICK_W + GAP),
          y: TOP + r * (BRICK_H + GAP),
          hp,
          max: hp,
          hue: (200 + r * 22 + this.level * 40) % 360,
        });
      }
    }
    this.banner = 1.6;
  },

  get speed() {
    return Math.min(300 + (this.level - 1) * 28, 520);
  },

  /** Đặt 1 bóng nằm trên thanh, chờ phóng. */
  serve() {
    this.balls = [{ x: this.paddle.x, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, stuck: true }];
  },

  launch() {
    for (const b of this.balls) {
      if (!b.stuck) continue;
      b.stuck = false;
      const angle = rand(-0.35, 0.35);
      b.vx = Math.sin(angle) * this.speed;
      b.vy = -Math.cos(angle) * this.speed;
      this.shell.sfx.dash();
    }
  },

  onAction(action) {
    if (action === 'action' || action === 'up') this.launch();
  },

  onPointer(type, x) {
    if (type === 'up') {
      this.targetX = null;
      this.launch(); // nhấc ngón tay = phóng bóng
    } else {
      this.targetX = x;
    }
  },

  burst(x, y, color, count = 10, speed = 140) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(speed * 0.3, speed);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.6), max: 0.6, color });
    }
  },

  hitBrick(i) {
    const k = this.bricks[i];
    const pierce = this.pierceTimer > 0;
    k.hp = pierce ? 0 : k.hp - 1;
    this.shell.addScore(10);
    const color = `hsl(${k.hue} 90% 65%)`;
    if (k.hp > 0) {
      this.burst(k.x + BRICK_W / 2, k.y + BRICK_H / 2, color, 4, 80);
      this.shell.sfx.click();
      return;
    }
    this.shell.addScore(10 * k.max);
    this.burst(k.x + BRICK_W / 2, k.y + BRICK_H / 2, color, 12, 160);
    this.bricks.splice(i, 1);
    this.shell.sfx.click();
    if (Math.random() < 0.14) {
      const kinds = Object.keys(POWERS);
      this.drops.push({ x: k.x + BRICK_W / 2, y: k.y + BRICK_H / 2, kind: kinds[Math.floor(Math.random() * kinds.length)] });
    }
  },

  /** Va chạm bóng với gạch: đẩy bóng ra theo trục xuyên ít nhất, rồi đảo vận tốc trục đó. */
  collideBricks(b) {
    const pierce = this.pierceTimer > 0;
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const k = this.bricks[i];
      const nx = clamp(b.x, k.x, k.x + BRICK_W);
      const ny = clamp(b.y, k.y, k.y + BRICK_H);
      const dx = b.x - nx;
      const dy = b.y - ny;
      if (dx * dx + dy * dy > BALL_R * BALL_R) continue;

      this.hitBrick(i);
      if (pierce) continue; // bóng xuyên: không nảy, phá tiếp

      const overlapX = b.vx > 0 ? b.x + BALL_R - k.x : k.x + BRICK_W - (b.x - BALL_R);
      const overlapY = b.vy > 0 ? b.y + BALL_R - k.y : k.y + BRICK_H - (b.y - BALL_R);
      if (overlapX < overlapY) {
        b.vx = -b.vx;
        b.x += b.vx > 0 ? overlapX : -overlapX;
      } else {
        b.vy = -b.vy;
        b.y += b.vy > 0 ? overlapY : -overlapY;
      }
      return; // mỗi bước chỉ nảy 1 lần → tránh kẹt giữa 2 viên
    }
  },

  update(dt) {
    const s = this.shell;
    const p = this.paddle;

    // --- Thanh trượt ---
    const dir = (s.isHeld('right') ? 1 : 0) - (s.isHeld('left') ? 1 : 0);
    if (dir) {
      p.x += dir * PADDLE_SPEED * dt;
    } else if (this.targetX != null) {
      const dx = this.targetX - p.x;
      p.x += Math.sign(dx) * Math.min(Math.abs(dx), PADDLE_SPEED * 1.6 * dt);
    }
    this.wideTimer = Math.max(0, this.wideTimer - dt);
    this.pierceTimer = Math.max(0, this.pierceTimer - dt);
    const targetW = this.wideTimer > 0 ? PADDLE_WIDE : PADDLE_W;
    p.w += (targetW - p.w) * Math.min(1, dt * 10);
    p.x = clamp(p.x, p.w / 2, W - p.w / 2);

    // --- Bóng (chia 2 bước nhỏ để bóng nhanh không xuyên qua gạch) ---
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.stuck) {
        b.x = p.x;
        b.y = PADDLE_Y - BALL_R - 1;
        continue;
      }
      for (let step = 0; step < 2; step++) {
        b.x += (b.vx * dt) / 2;
        b.y += (b.vy * dt) / 2;

        if (b.x < BALL_R) { b.x = BALL_R; b.vx = Math.abs(b.vx); }
        if (b.x > W - BALL_R) { b.x = W - BALL_R; b.vx = -Math.abs(b.vx); }
        if (b.y < BALL_R) { b.y = BALL_R; b.vy = Math.abs(b.vy); }

        // Thanh trượt: góc nảy phụ thuộc vị trí chạm → người chơi "ngắm" được
        if (b.vy > 0 && b.y + BALL_R >= PADDLE_Y && b.y - BALL_R <= PADDLE_Y + 10 &&
            Math.abs(b.x - p.x) <= p.w / 2 + BALL_R) {
          const offset = clamp((b.x - p.x) / (p.w / 2), -1, 1);
          const angle = offset * MAX_BOUNCE;
          b.vx = Math.sin(angle) * this.speed;
          b.vy = -Math.cos(angle) * this.speed;
          b.y = PADDLE_Y - BALL_R;
          s.sfx.toggle();
        }

        this.collideBricks(b);
      }
      if (b.y - BALL_R > H) this.balls.splice(i, 1);
    }

    // --- Mất bóng ---
    if (this.balls.length === 0) {
      this.lives -= 1;
      this.flash = 0.35;
      this.burst(p.x, PADDLE_Y, '#ff6b85', 24, 200);
      if (this.lives <= 0) {
        s.gameOver();
        return;
      }
      s.sfx.pause();
      this.wideTimer = 0;
      this.pierceTimer = 0;
      this.drops = [];
      this.serve();
    }

    // --- Vật phẩm rơi ---
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.y += 130 * dt;
      if (d.y > H + 10) { this.drops.splice(i, 1); continue; }
      if (d.y + 8 >= PADDLE_Y && d.y - 8 <= PADDLE_Y + 10 && Math.abs(d.x - p.x) <= p.w / 2 + 8) {
        this.applyPower(d.kind);
        this.burst(d.x, d.y, POWERS[d.kind].color, 14, 130);
        this.drops.splice(i, 1);
        s.addScore(25);
        s.sfx.pickup();
      }
    }

    // --- Qua màn ---
    if (this.bricks.length === 0) {
      s.addScore(200 * this.level);
      s.sfx.record();
      this.level += 1;
      this.drops = [];
      this.buildLevel();
      this.serve();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.vx *= 0.95; q.vy *= 0.95;
      q.life -= dt;
      if (q.life <= 0) this.particles.splice(i, 1);
    }
    this.flash = Math.max(0, this.flash - dt);
    this.banner = Math.max(0, this.banner - dt);
  },

  applyPower(kind) {
    if (kind === 'wide') this.wideTimer = 10;
    if (kind === 'pierce') this.pierceTimer = 6;
    if (kind === 'multi') {
      const src = this.balls.find((b) => !b.stuck) || this.balls[0];
      if (!src) return;
      for (const a of [-0.5, 0.5]) {
        const angle = Math.atan2(src.vx, -src.vy || -1) + a;
        this.balls.push({ x: src.x, y: src.y, vx: Math.sin(angle) * this.speed, vy: -Math.abs(Math.cos(angle) * this.speed), stuck: false });
      }
    }
  },

  draw(ctx) {
    // Nền + lưới mờ
    ctx.fillStyle = '#0a0b14';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(124, 92, 255, 0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 30) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
    for (let y = 0; y <= H; y += 30) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
    ctx.stroke();

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255, 107, 133, ${this.flash * 0.4})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Gạch: lớp càng nhiều càng sáng
    for (const k of this.bricks) {
      const light = 30 + (k.hp / 3) * 30;
      ctx.shadowColor = `hsl(${k.hue} 90% 60%)`;
      ctx.shadowBlur = 8;
      ctx.fillStyle = `hsl(${k.hue} 70% ${light}%)`;
      ctx.fillRect(k.x, k.y, BRICK_W, BRICK_H);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `hsl(${k.hue} 95% 75%)`;
      ctx.lineWidth = k.hp > 1 ? 2 : 1;
      ctx.strokeRect(k.x + 0.5, k.y + 0.5, BRICK_W - 1, BRICK_H - 1);
    }

    // Vật phẩm
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const d of this.drops) {
      const info = POWERS[d.kind];
      ctx.shadowColor = info.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = info.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0a0b14';
      ctx.fillText(info.label, d.x, d.y + 1);
    }

    // Thanh trượt
    const p = this.paddle;
    ctx.shadowColor = this.wideTimer > 0 ? '#22d3ee' : '#a78bfa';
    ctx.shadowBlur = 16;
    ctx.fillStyle = this.wideTimer > 0 ? '#67e8f9' : '#c4b5fd';
    ctx.beginPath();
    ctx.roundRect(p.x - p.w / 2, PADDLE_Y, p.w, 10, 5);
    ctx.fill();

    // Bóng
    const pierce = this.pierceTimer > 0;
    ctx.shadowColor = pierce ? '#f472b6' : '#ffffff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = pierce ? '#fbcfe8' : '#ffffff';
    for (const b of this.balls) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Hạt
    for (const q of this.particles) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // Thông tin màn + mạng
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(`MÀN ${this.level}`, 12, 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff6b85';
    ctx.fillText('♥'.repeat(Math.max(0, this.lives)), W - 12, 30);

    // Thanh thời gian vật phẩm
    let y = H - 14;
    ctx.textAlign = 'left';
    ctx.font = '600 10px system-ui, sans-serif';
    for (const [timer, max, color, label] of [
      [this.wideTimer, 10, '#22d3ee', 'DÀI'],
      [this.pierceTimer, 6, '#f472b6', 'XUYÊN'],
    ]) {
      if (timer <= 0) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(12, y - 5, 60, 4);
      ctx.fillStyle = color;
      ctx.fillRect(12, y - 5, 60 * (timer / max), 4);
      ctx.fillText(label, 78, y);
      y -= 12;
    }

    // Gợi ý phóng bóng / tên màn
    ctx.textAlign = 'center';
    if (this.banner > 0) {
      ctx.globalAlpha = Math.min(1, this.banner);
      ctx.font = '800 26px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`MÀN ${this.level}`, W / 2, H / 2 + 20);
      ctx.globalAlpha = 1;
    }
    if (this.shell.state === 'running' && this.balls.some((b) => b.stuck)) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText('Space / thả tay để phóng bóng', W / 2, PADDLE_Y - 24);
    }
    ctx.textAlign = 'left';
  },
};

new GameShell({
  id: 'breakout',
  title: 'Neon Breakout',
  help: 'Đỡ bóng phá hết gạch để qua màn. Hứng vật phẩm: W thanh dài, M thêm bóng, P bóng xuyên gạch. Có 3 mạng.',
  root: document.getElementById('game'),
  game,
  controls: 'lr',
  actionLabel: 'PHÓNG',
});
