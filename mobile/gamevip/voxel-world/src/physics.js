/**
 * physics.js
 * 역할: 상자 모양 몸(플레이어·좀비)과 단단한 블록의 충돌 검사를 크기별로 계산한다.
 * 사용처: player.js, zombie.js
 * 의존: config.js(COLLISION_EPSILON), game-state.js(terrainBlocks), terrain.js(getBlockKey)
 */

import { CONFIG } from './config.js';
import { state } from './game-state.js';
import { getBlockKey } from './terrain.js';

// ===== 1. 블록 조회 =====
/**
 * 실수 좌표가 속한 블록 칸에 단단한 블록이 있는지 확인한다.
 */
function isSolidBlockAt(x, y, z) {
  // 블록 중심이 정수 좌표이므로 가장 가까운 칸을 Map 에서 찾는다
  return state.terrainBlocks.has(getBlockKey(Math.round(x), Math.round(y), Math.round(z)));
}

// ===== 2. 충돌 검사 =====
/**
 * 몸 상자와 겹치는 단단한 블록이 있는지 확인한다.
 *
 * @param {number} centerX - 몸 중심 x
 * @param {number} feetY - 발 높이
 * @param {number} centerZ - 몸 중심 z
 * @param {number} halfWidth - 가로 반폭 (x, z 공통)
 * @param {number} height - 발에서 머리까지 높이
 * @returns {boolean} 겹치면 true
 */
export function doesBoxCollide(centerX, feetY, centerZ, halfWidth, height) {
  // 경계에서 미세하게 겹치는 오차를 줄여 정확히 선 상태를 허용한다
  const minX = centerX - halfWidth + CONFIG.COLLISION_EPSILON;
  const maxX = centerX + halfWidth - CONFIG.COLLISION_EPSILON;
  const minY = feetY + CONFIG.COLLISION_EPSILON;
  const maxY = feetY + height - CONFIG.COLLISION_EPSILON;
  const minZ = centerZ - halfWidth + CONFIG.COLLISION_EPSILON;
  const maxZ = centerZ + halfWidth - CONFIG.COLLISION_EPSILON;

  // 반올림한 경계 칸을 모두 살펴 어떤 축의 블록도 놓치지 않는다
  for (let x = Math.round(minX); x <= Math.round(maxX); x++) {
    for (let y = Math.round(minY); y <= Math.round(maxY); y++) {
      for (let z = Math.round(minZ); z <= Math.round(maxZ); z++) {
        // 한 칸이라도 블록이면 몸 상자와 충돌한 것이다
        if (isSolidBlockAt(x, y, z)) return true;
      }
    }
  }
  // 검사한 모든 칸이 비어 있으면 이동할 수 있다
  return false;
}

/**
 * 낙하 중 충돌한 블록의 윗면에 맞춰 발 높이를 계산한다.
 *
 * @param {number} centerX - 몸 중심 x
 * @param {number} feetY - 이번에 가려던(충돌한) 발 높이
 * @param {number} centerZ - 몸 중심 z
 * @param {number} previousFeetY - 이동 전 발 높이
 * @param {number} halfWidth - 가로 반폭
 * @returns {number|null} 착지할 발 높이. 착지할 블록이 없으면 null
 */
export function getLandingFeetY(centerX, feetY, centerZ, previousFeetY, halfWidth) {
  // 발이 지나간 수직 구간과 몸 폭 안의 블록만 확인한다
  const minX = centerX - halfWidth + CONFIG.COLLISION_EPSILON;
  const maxX = centerX + halfWidth - CONFIG.COLLISION_EPSILON;
  const minZ = centerZ - halfWidth + CONFIG.COLLISION_EPSILON;
  const maxZ = centerZ + halfWidth - CONFIG.COLLISION_EPSILON;
  let landingFeetY = null;
  // 가장 높은 윗면을 골라 발이 블록 속으로 들어가지 않게 한다
  for (let x = Math.round(minX); x <= Math.round(maxX); x++) {
    for (let y = Math.round(feetY); y <= Math.round(previousFeetY); y++) {
      for (let z = Math.round(minZ); z <= Math.round(maxZ); z++) {
        // 낙하 중 실제로 통과한 블록의 윗면만 착지 후보로 삼는다
        if (isSolidBlockAt(x, y, z) && y + 0.5 >= feetY && y + 0.5 <= previousFeetY) {
          landingFeetY = landingFeetY === null ? y + 0.5 : Math.max(landingFeetY, y + 0.5);
        }
      }
    }
  }
  // 충돌한 블록이 있다면 정확한 윗면 높이를 반환한다
  return landingFeetY;
}
