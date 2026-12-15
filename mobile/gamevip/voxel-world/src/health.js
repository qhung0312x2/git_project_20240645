/**
 * health.js
 * 역할: 플레이어 체력 관리. 좀비 접촉 피해, 무적 시간, 체력바 갱신을 담당한다.
 * 사용처: main.js(updateCombat, updateHealthBar), game-over.js(resetHealth, setOnPlayerDied)
 * 의존: config.js, game-state.js, scene-setup.js(camera), damage-rules.js
 */

import { CONFIG } from './config.js';
import { state, healthBarFill } from './game-state.js';
import { camera } from './scene-setup.js';
import { isZombieTouchingPlayer, applyDamage, tickInvincibility, getHealthRatio } from './damage-rules.js';

// ===== 1. 사망 알림 연결 =====
// NOTE: health.js 는 game-over.js 를 import 하지 않는다. (game-over.js 가 resetHealth 때문에 health.js 를 import 하므로
//       서로 import 하면 순환이 된다.) 대신 game-over.js 가 불러올 때 이 자리에 함수를 등록한다.
let onPlayerDied = null;

/**
 * 체력이 0이 됐을 때 호출할 함수를 등록한다.
 *
 * @param {() => void} callback - 사망 시 실행할 함수 (보통 showGameOver)
 * @returns {void}
 */
export function setOnPlayerDied(callback) {
  onPlayerDied = callback;
}

// ===== 2. 체력바 =====

/**
 * 체력 비율에 맞춰 빨간 막대의 너비를 바꾼다.
 *
 * @returns {void}
 */
export function updateHealthBar() {
  healthBarFill.style.width = (getHealthRatio(state.health) * 100) + '%';
}

/**
 * 체력을 가득 채우고 무적 시간을 없앤다. (재시작할 때 쓴다)
 *
 * @returns {void}
 */
export function resetHealth() {
  state.health = CONFIG.PLAYER_MAX_HEALTH;
  state.invincibleRemainingSec = 0;
  updateHealthBar();
}

// ===== 3. 좀비 접촉 피해 =====

/**
 * 하나라도 좀비가 플레이어에게 닿아 있는지 확인한다.
 *
 * @returns {boolean} 닿아 있으면 true
 */
function isAnyZombieTouchingPlayer() {
  // 발 높이 = 카메라 높이 - 눈높이
  const playerFeetY = camera.position.y - CONFIG.EYE_HEIGHT;
  return state.zombies.some((zombie) => isZombieTouchingPlayer(
    zombie.group.position.x, zombie.group.position.y, zombie.group.position.z,
    camera.position.x, playerFeetY, camera.position.z,
  ));
}

/**
 * 매 프레임 무적 시간을 줄이고, 좀비에 닿았으면 피해를 입힌다. 체력이 0이 되면 게임 오버로 만든다.
 *
 * @param {number} dtSeconds - 프레임 간격(초)
 * @returns {void}
 */
export function updateCombat(dtSeconds) {
  if (state.isGameOver) return;

  state.invincibleRemainingSec = tickInvincibility(state.invincibleRemainingSec, dtSeconds);

  // 여러 마리가 동시에 닿아도 한 프레임에 피해는 한 번만 (무적 시간이 어차피 막지만 계산을 줄인다)
  if (isAnyZombieTouchingPlayer()) {
    const result = applyDamage(state.health, state.invincibleRemainingSec, CONFIG.ZOMBIE_DAMAGE);
    if (result.tookDamage) {
      state.health = result.health;
      state.invincibleRemainingSec = result.invincibleRemainingSec;
      updateHealthBar();
    }
  }

  if (state.health <= 0) {
    state.isGameOver = true;
    if (onPlayerDied !== null) onPlayerDied();
  }
}
