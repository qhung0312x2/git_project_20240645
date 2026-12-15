/**
 * zombie-spawn.js
 * 역할: 플레이어 주변 고리 모양 구간에서 좀비가 생길 (x, z) 위치를 고른다.
 * 사용처: zombie.js
 * 의존: config.js (난수 함수는 호출하는 쪽에서 바꿀 수 있어 테스트하기 쉽다)
 */

import { CONFIG } from './config.js';

/**
 * 중심에서 ZOMBIE_SPAWN_MIN_DISTANCE ~ ZOMBIE_SPAWN_MAX_DISTANCE 만큼 떨어진 곳 중 무작위 한 점을 고른다.
 *
 * @param {number} centerX - 중심(보통 플레이어)의 x
 * @param {number} centerZ - 중심(보통 플레이어)의 z
 * @param {() => number} [random=Math.random] - 0 이상 1 미만 난수를 돌려주는 함수
 * @returns {{x: number, z: number}} 실수 좌표 (블록 좌표로 쓰려면 호출하는 쪽에서 반올림한다)
 */
export function pickSpawnPosition(centerX, centerZ, random = Math.random) {
  // 방향은 360도 어디나 똑같은 확률, 거리는 최소~최대 사이에서 고른다
  const angleRad = random() * Math.PI * 2;
  const distance = CONFIG.ZOMBIE_SPAWN_MIN_DISTANCE
    + random() * (CONFIG.ZOMBIE_SPAWN_MAX_DISTANCE - CONFIG.ZOMBIE_SPAWN_MIN_DISTANCE);

  return {
    x: centerX + distance * Math.cos(angleRad),
    z: centerZ + distance * Math.sin(angleRad),
  };
}
