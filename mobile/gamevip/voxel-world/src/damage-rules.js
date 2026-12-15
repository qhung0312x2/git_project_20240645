/**
 * damage-rules.js
 * 역할: 좀비와 플레이어의 접촉 판정, 피해 적용, 무적 시간, 체력 비율 계산을 한다. (화면·state 를 모르는 순수 계산)
 * 사용처: health.js
 * 의존: config.js
 */

import { CONFIG } from './config.js';

/**
 * [NEW] 수평 거리와 수직 상자 겹침을 모두 만족할 때만 접촉으로 판정한다.
 * @param {number} zombieX 좀비 중심의 X 좌표
 * @param {number} zombieFeetY 좀비 발바닥의 Y 좌표
 * @param {number} zombieZ 좀비 중심의 Z 좌표
 * @param {number} playerX 플레이어 중심의 X 좌표
 * @param {number} playerFeetY 플레이어 발바닥의 Y 좌표
 * @param {number} playerZ 플레이어 중심의 Z 좌표
 * @returns {boolean} 좀비와 플레이어가 접촉하면 true
 */
export function isZombieTouchingPlayer(
  zombieX,
  zombieFeetY,
  zombieZ,
  playerX,
  playerFeetY,
  playerZ,
) {
  // [NEW] 평면 거리만 먼저 확인하면 수직 경계를 통과해도 가로로 가까운 경우를 제외할 수 있다.
  const horizontalDistance = Math.hypot(zombieX - playerX, zombieZ - playerZ);
  const horizontalTouch = horizontalDistance < CONFIG.ZOMBIE_HIT_DISTANCE;

  // [NEW] 양쪽 충돌 상자가 수직으로 겹쳐야 실제로 닿은 공격으로 계산한다.
  const verticalTouch = (
    zombieFeetY < playerFeetY + CONFIG.PLAYER_HEIGHT
    && playerFeetY < zombieFeetY + CONFIG.ZOMBIE_HEIGHT
  );

  return horizontalTouch && verticalTouch;
}

/**
 * [NEW] 무적 시간이 아니면 체력을 깎고 무적 시간을 시작한다.
 * @param {number} health 현재 체력
 * @param {number} invincibleRemainingSec 남은 무적 시간(초)
 * @param {number} damage 한 번에 받을 피해량
 * @returns {{health: number, invincibleRemainingSec: number, tookDamage: boolean}} 피해 적용 결과
 */
export function applyDamage(health, invincibleRemainingSec, damage) {
  // [NEW] 무적 중에는 중복 피격과 체력 변화를 모두 막아 프레임별 즉사 가능성을 줄인다.
  if (invincibleRemainingSec > 0) {
    return {
      health,
      invincibleRemainingSec,
      tookDamage: false,
    };
  }

  // [NEW] 체력은 음수가 되지 않게 바닥을 제한해 게임 오버 판정을 안정화한다.
  return {
    health: Math.max(0, health - damage),
    invincibleRemainingSec: CONFIG.INVINCIBLE_SECONDS,
    tookDamage: true,
  };
}

/**
 * [NEW] 경과 시간을 무적 시간에서 빼고 음수가 되지 않게 한다.
 * @param {number} invincibleRemainingSec 남은 무적 시간(초)
 * @param {number} dtSeconds 경과 시간(초)
 * @returns {number} 갱신된 무적 시간(초)
 */
export function tickInvincibility(invincibleRemainingSec, dtSeconds) {
  // [NEW] 시간이 0 아래로 내려가면 즉시 무적 해제 상태로 만들어야 한다.
  return Math.max(0, invincibleRemainingSec - dtSeconds);
}

/**
 * [NEW] 체력 비율을 바에 사용할 수 있는 0에서 1 사이 값으로 제한한다.
 * @param {number} health 현재 체력
 * @returns {number} 0 이상 1 이하의 체력 비율
 */
export function getHealthRatio(health) {
  // [NEW] 잘못된 중간 값이나 최대치를 넘는 상태가 UI를 벗어나지 않게 비율을 제한한다.
  return Math.max(0, Math.min(1, health / CONFIG.PLAYER_MAX_HEALTH));
}
