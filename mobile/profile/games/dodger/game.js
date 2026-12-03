/**
 * Neon Dodge — Game né thiên thạch.
 *
 * Luật:
 *  - Di chuyển trái/phải né thiên thạch rơi. Sống càng lâu điểm càng cao (10 điểm/giây).
 *  - Nhặt ngọc năng lượng: +50 điểm.
 *  - Space / nút LƯỚT: lao nhanh 0.22s và BẤT TỬ trong lúc lướt (hồi chiêu 1.2s).
 *  - Độ khó tăng dần theo thời gian.
 */
import { GameShell, rand, clamp, circleHit } from '../shared/engine.js';

const W = 360;
const H = 560;
const PLAYER_SPEED = 250;
const DASH_TIME = 0.22;
const DASH_COOLDOWN = 1.2;

// Nền sao tạo 1 lần, dùng lại mỗi ván (tránh cấp phát bộ nhớ liên tục → GC giật lag)
const stars = Array.from({ length: 60 }, () => ({
  x: Math.random() * W, y: Math.random() * H,
  z: rand(0.3, 1), // độ sâu → tốc độ parallax
}));

const game = {
  width: W,
  height: H,

  init(shell) {
    this.shell = shell;
  },

  reset() {
    this.time = 0;
    this.bonus = 0;
    this.player = { x: W / 2, y: H - 70, r: 13, tilt: 0 };
    this.targetX = null;     // vị trí ngón tay khi kéo (mobile)
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = 0;
    this.lastDir = 1;
    this.rocks = [];
    this.orbs = [];
    this.particles = [];
    this.trail = [];
    this.spawnTimer = 0.6;
    this.orbTimer = 2.5;
    this.shake = 0;
  },

  get difficulty() {
    return 1 + this.time / 25; // tăng ~4%/giây
  },

  onAction(action) {
    if (action === 'action') this.tryDash();
  },

  onPointer(type, x) {
    this.targetX = type === 'up' ? null : x;
  },

  tryDash() {
    if (this.dashCooldown > 0) return;
    const s = this.shell;
    const dir = (s.isHeld('right') ? 1 : 0) - (s.isHeld('left') ? 1 : 0);
    this.dashDir = dir || this.lastDir;
    this.dashTimer = DASH_TIME;
    this.dashCooldown = DASH_COOLDOWN;
    s.sfx.dash();
  },

  spawnRock() {
    const r = rand(10, 22 + Math.min(this.time, 40) * 0.25);
    this.rocks.push({
      x: rand(r, W - r), y: -r, r,
      vy: rand(130, 210) * this.difficulty,
      vx: rand(-25, 25),
      rot: rand(0, Math.PI * 2), vr: rand(-2, 2),
      // Hình đa giác lởm chởm cố định cho mỗi viên
      shape: Array.from({ length: 8 }, () => rand(0.75, 1.1)),
    });
  },

  burst(x, y, color, count = 14, speed = 160) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(speed * 0.3, speed);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.35, 0.7), max: 0.7, color });
    }
  },

  update(dt) {
    const s = this.shell;
    const p = this.player;
    this.time += dt;

    // --- Di chuyển người chơi ---
    let dir = (s.isHeld('right') ? 1 : 0) - (s.isHeld('left') ? 1 : 0);
    if (this.targetX != null && dir === 0) {
      const dx = this.targetX - p.x;
      dir = Math.abs(dx) < 4 ? 0 : Math.sign(dx);
      // Bám ngón tay mượt: không vượt quá điểm đích
      const step = Math.min(Math.abs(dx), PLAYER_SPEED * 1.3 * dt);
      p.x += Math.sign(dx) * step;
    } else {
      p.x += dir * PLAYER_SPEED * dt;
    }
    if (dir) this.lastDir = dir;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      p.x += this.dashDir * PLAYER_SPEED * 2.6 * dt;
      this.trail.push({ x: p.x, y: p.y, life: 0.25 });
    }
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    p.x = clamp(p.x, p.r, W - p.r);
    p.tilt += ((dir || this.dashDir * (this.dashTimer > 0)) * 0.35 - p.tilt) * Math.min(1, dt * 12);

    // --- Sinh vật cản ---
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnRock();
      if (this.time > 20 && Math.random() < 0.25) this.spawnRock(); // về sau đôi khi rơi 2 viên
      this.spawnTimer = Math.max(0.22, 0.85 - this.time * 0.012);
    }
    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      this.orbs.push({ x: rand(20, W - 20), y: -12, r: 9, vy: 120, phase: 0 });
      this.orbTimer = rand(2.5, 4.5);
    }

    // --- Cập nhật & va chạm (duyệt ngược để xóa phần tử an toàn) ---
    const invulnerable = this.dashTimer > 0;
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const r = this.rocks[i];
      r.y += r.vy * dt;
      r.x += r.vx * dt;
      r.rot += r.vr * dt;
      if (r.y - r.r > H) { this.rocks.splice(i, 1); continue; }

      // Hitbox người chơi nhỏ hơn hình vẽ một chút → cảm giác "công bằng"
      if (circleHit({ x: p.x, y: p.y, r: p.r * 0.7 }, r)) {
        if (invulnerable) {
          this.burst(r.x, r.y, '#a78bfa', 10, 120);
          this.rocks.splice(i, 1);
          this.bonus += 20; // lướt xuyên thiên thạch có thưởng
        } else {
          this.burst(p.x, p.y, '#ff6b85', 40, 260);
          this.shake = 0.4;
          s.gameOver();
          return;
        }
      }
    }

    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.y += o.vy * dt;
      o.phase += dt * 6;
      if (o.y - o.r > H) { this.orbs.splice(i, 1); continue; }
      if (circleHit(p, o)) {
        this.burst(o.x, o.y, '#22d3ee', 16, 140);
        this.orbs.splice(i, 1);
        this.bonus += 50;
        s.sfx.pickup();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.vx *= 0.96; q.vy *= 0.96;
      q.life -= dt;
      if (q.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }

    for (const st of stars) {
      st.y += st.z * 60 * this.difficulty * dt;
      if (st.y > H) { st.y = 0; st.x = Math.random() * W; }
    }

    this.shake = Math.max(0, this.shake - dt);
    s.setScore(this.time * 10 + this.bonus);
  },

  draw(ctx) {
    ctx.save();
    if (this.shake > 0) ctx.translate(rand(-6, 6) * this.shake, rand(-6, 6) * this.shake);

    // Nền
    ctx.fillStyle = '#0a0b14';
    ctx.fillRect(-10, -10, W + 20, H + 20);
    for (const st of stars) {
      ctx.globalAlpha = st.z * 0.8;
      ctx.fillStyle = '#c7d2fe';
      ctx.fillRect(st.x, st.y, st.z * 2, st.z * 2);
    }
    ctx.globalAlpha = 1;

    // Ngọc năng lượng
    for (const o of this.orbs) {
      const pulse = 1 + Math.sin(o.phase) * 0.15;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thiên thạch
    ctx.shadowColor = '#ff6b85';
    ctx.shadowBlur = 10;
    for (const r of this.rocks) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.rot);
      ctx.fillStyle = '#3b1d2e';
      ctx.strokeStyle = '#ff6b85';
      ctx.lineWidth = 2;
      ctx.beginPath();
      r.shape.forEach((k, i) => {
        const a = (i / r.shape.length) * Math.PI * 2;
        const px = Math.cos(a) * r.r * k;
        const py = Math.sin(a) * r.r * k;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.shadowBlur = 0;

    // Vệt lướt
    for (const t of this.trail) {
      ctx.globalAlpha = t.life * 2;
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.player.r * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Người chơi (tàu tam giác)
    const p = this.player;
    if (this.shell.state !== 'over') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.tilt);
      ctx.shadowColor = this.dashTimer > 0 ? '#f0abfc' : '#a78bfa';
      ctx.shadowBlur = 18;
      ctx.fillStyle = this.dashTimer > 0 ? '#f5d0fe' : '#c4b5fd';
      ctx.beginPath();
      ctx.moveTo(0, -p.r * 1.3);
      ctx.lineTo(p.r, p.r);
      ctx.lineTo(0, p.r * 0.5);
      ctx.lineTo(-p.r, p.r);
      ctx.closePath();
      ctx.fill();
      // Lửa động cơ
      ctx.fillStyle = '#22d3ee';
      ctx.globalAlpha = 0.6 + Math.random() * 0.4;
      ctx.fillRect(-3, p.r * 0.6, 6, 6 + Math.random() * 6);
      ctx.restore();
    }

    // Hạt nổ
    for (const q of this.particles) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // Thanh hồi chiêu lướt
    const ready = 1 - this.dashCooldown / DASH_COOLDOWN;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(12, H - 16, 80, 5);
    ctx.fillStyle = ready >= 1 ? '#22d3ee' : '#a78bfa';
    ctx.fillRect(12, H - 16, 80 * ready, 5);
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(ready >= 1 ? 'LƯỚT SẴN SÀNG' : 'LƯỚT', 98, H - 10);

    ctx.restore();
  },
};

new GameShell({
  id: 'dodger',
  title: 'Neon Dodge',
  help: 'Né thiên thạch, nhặt ngọc xanh (+50). Lướt (Space) giúp bất tử trong chốc lát và phá vỡ thiên thạch (+20).',
  root: document.getElementById('game'),
  game,
  controls: 'lr',
});
