/**
 * Neon Stack — Game xếp tháp một chạm.
 *
 * Luật:
 *  - Khối neon trượt qua lại phía trên tháp. Bấm (Space / chạm) để thả xuống.
 *  - Phần thò ra ngoài khối bên dưới bị cắt rơi mất → khối sau hẹp lại.
 *  - Thả trùng khít (lệch ≤ 4px) là PERFECT: không bị cắt, +combo.
 *    Từ combo 3 trở đi, mỗi lần PERFECT khối nở rộng ra một chút.
 *  - Mỗi tầng +1 điểm, PERFECT thêm điểm bằng số combo. Trượt hẳn ra ngoài → thua.
 *  - Khối trượt nhanh dần theo độ cao.
 */
import { GameShell, rand } from '../shared/engine.js';

const W = 360;
const H = 560;
const BLOCK_H = 22;
const BASE_W = 200;
const BASE_Y = H - 60;       // mép trên khối nền (toạ độ thế giới)
const PERFECT = 4;
const GROW = 10;
const MOVER_SCREEN_Y = 190; // camera cuộn để khối đang trượt không lên cao hơn mức này

const game = {
  width: W,
  height: H,
  swipe: false,

  init(shell) {
    this.shell = shell;
  },

  reset() {
    this.hue0 = Math.floor(rand(0, 360));
    // Mỗi tầng: { x (mép trái), w }. Tầng 0 là nền.
    this.tower = [{ x: (W - BASE_W) / 2, w: BASE_W }];
    this.combo = 0;
    this.debris = [];
    this.particles = [];
    this.popups = [];
    this.camera = 0;
    this.cameraTarget = 0;
    this.dead = false;
    this.spawnMover();
  },

  get floors() {
    return this.tower.length - 1;
  },

  hue(i) {
    return (this.hue0 + i * 9) % 360;
  },

  /** Mép trên của tầng i trong toạ độ thế giới (y tăng xuống dưới). Tầng 0 là nền. */
  floorY(i) {
    return BASE_Y - i * BLOCK_H;
  },

  spawnMover() {
    const top = this.tower[this.tower.length - 1];
    const fromLeft = this.tower.length % 2 === 0;
    this.mover = {
      x: fromLeft ? -top.w : W,
      w: top.w,
      dir: fromLeft ? 1 : -1,
      speed: Math.min(150 + this.floors * 6, 380),
    };
  },

  onAction(action) {
    if (action === 'action' || action === 'down') this.drop();
  },

  onPointer(type) {
    if (type === 'down') this.drop();
  },

  drop() {
    if (this.dead) return;
    const s = this.shell;
    const m = this.mover;
    const top = this.tower[this.tower.length - 1];
    const level = this.tower.length;
    const y = this.floorY(level);
    const color = `hsl(${this.hue(level)} 85% 62%)`;

    const offset = m.x - top.x;
    if (Math.abs(offset) <= PERFECT) {
      // PERFECT: khớp hẳn vào khối dưới
      this.combo += 1;
      let w = top.w;
      let x = top.x;
      if (this.combo >= 3) {
        const grown = Math.min(BASE_W, w + GROW);
        x -= (grown - w) / 2;
        w = grown;
      }
      this.tower.push({ x, w });
      s.addScore(1 + this.combo);
      this.popup(`PERFECT ×${this.combo}`, x + w / 2, y - 8);
      this.burst(x + w / 2, y + BLOCK_H / 2, color, 12 + this.combo * 2, w / 2);
      s.sfx.pickup();
    } else {
      const left = Math.max(m.x, top.x);
      const right = Math.min(m.x + m.w, top.x + top.w);
      const kept = right - left;
      if (kept <= 0) {
        // Trượt hoàn toàn → khối rơi xuống và thua
        this.debris.push({ x: m.x, y, w: m.w, vy: 0, vr: m.dir * 1.5, rot: 0, level });
        this.dead = true;
        s.gameOver();
        return;
      }
      this.combo = 0;
      // Phần thừa bị cắt rơi xuống
      const cutX = m.x < top.x ? m.x : right;
      this.debris.push({ x: cutX, y, w: m.w - kept, vy: 0, vr: (m.x < top.x ? -1 : 1) * 2.5, rot: 0, level });
      this.tower.push({ x: left, w: kept });
      s.addScore(1);
      s.sfx.click();
    }

    this.cameraTarget = Math.max(0, MOVER_SCREEN_Y - this.floorY(this.tower.length));
    this.spawnMover();
  },

  popup(text, x, y) {
    this.popups.push({ text, x, y, life: 0.9 });
  },

  burst(x, y, color, count, spread) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + rand(-spread, spread), y,
        vx: rand(-40, 40), vy: rand(-120, -30),
        life: rand(0.4, 0.8), max: 0.8, color,
      });
    }
  },

  update(dt) {
    const m = this.mover;
    if (!this.dead) {
      m.x += m.dir * m.speed * dt;
      // Đổi chiều khi chạm mép (cho phép thò ra ngoài một chút để khó hơn)
      if (m.x + m.w > W + m.w * 0.35) { m.x = W + m.w * 0.35 - m.w; m.dir = -1; }
      if (m.x < -m.w * 0.35) { m.x = -m.w * 0.35; m.dir = 1; }
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.vy += 900 * dt;
      d.y += d.vy * dt;
      d.rot += d.vr * dt;
      if (d.y + this.camera > H + 80) this.debris.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.vy += 200 * dt;
      q.life -= dt;
      if (q.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 40 * dt;
      p.life -= dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    this.camera += (this.cameraTarget - this.camera) * Math.min(1, dt * 6);
  },

  drawBlock(ctx, x, y, w, hue, glow = 10) {
    ctx.shadowColor = `hsl(${hue} 90% 60%)`;
    ctx.shadowBlur = glow;
    ctx.fillStyle = `hsl(${hue} 70% 45%)`;
    ctx.fillRect(x, y, w, BLOCK_H);
    ctx.shadowBlur = 0;
    ctx.fillStyle = `hsl(${hue} 90% 70%)`;
    ctx.fillRect(x, y, w, 3); // viền sáng mặt trên
    ctx.strokeStyle = `hsl(${hue} 95% 78%)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, BLOCK_H - 1);
  },

  draw(ctx) {
    // Nền chuyển màu nhẹ theo độ cao
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `hsl(${this.hue(this.floors)} 45% 10%)`);
    g.addColorStop(1, '#0a0b14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(0, this.camera);

    // Chỉ vẽ các tầng nằm trong khung hình
    const firstVisible = Math.max(1, Math.floor((BASE_Y + this.camera - H) / BLOCK_H));
    for (let i = 0; i < this.tower.length; i++) {
      const t = this.tower[i];
      if (i > 0 && i < firstVisible) continue;
      const y = this.floorY(i);
      if (i === 0) {
        // Nền: khối cao kéo xuống đáy màn hình
        ctx.fillStyle = `hsl(${this.hue(0)} 40% 20%)`;
        ctx.fillRect(t.x, BASE_Y, t.w, H);
        ctx.fillStyle = `hsl(${this.hue(0)} 90% 70%)`;
        ctx.fillRect(t.x, BASE_Y, t.w, 3);
        continue;
      }
      this.drawBlock(ctx, t.x, y, t.w, this.hue(i), i === this.tower.length - 1 ? 18 : 6);
    }

    // Khối đang trượt + bóng chiếu vị trí rơi
    if (!this.dead) {
      const level = this.tower.length;
      const y = this.floorY(level);
      const top = this.tower[this.tower.length - 1];
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(top.x, y, top.w, BLOCK_H);
      this.drawBlock(ctx, this.mover.x, y, this.mover.w, this.hue(level), 16);
    }

    // Mảnh bị cắt
    for (const d of this.debris) {
      ctx.save();
      ctx.translate(d.x + d.w / 2, d.y + BLOCK_H / 2);
      ctx.rotate(d.rot);
      ctx.globalAlpha = 0.85;
      this.drawBlock(ctx, -d.w / 2, -BLOCK_H / 2, d.w, this.hue(d.level), 4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    for (const q of this.particles) {
      ctx.globalAlpha = Math.max(0, q.life / q.max);
      ctx.fillStyle = q.color;
      ctx.fillRect(q.x - 1.5, q.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.font = '800 14px system-ui, sans-serif';
    for (const p of this.popups) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Số tầng lớn ở trên
    ctx.textAlign = 'center';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(String(this.floors), W / 2, 72);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(this.combo >= 2 ? `COMBO ×${this.combo}` : 'TẦNG', W / 2, 92);
    ctx.textAlign = 'left';
  },
};

new GameShell({
  id: 'stack',
  title: 'Neon Stack',
  help: 'Bấm Space hoặc chạm để thả khối. Phần thừa bị cắt mất; thả trùng khít để ghi PERFECT và nối combo, combo từ 3 làm khối rộng ra.',
  root: document.getElementById('game'),
  game,
  controls: 'tap',
  actionLabel: 'THẢ',
});
