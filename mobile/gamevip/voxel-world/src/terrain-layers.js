/**
 * terrain-layers.js
 * 역할: 자연 지형 한 칸(열)에서 높이에 따라 블록 종류(눈·잔디·흙·돌)를 정한다.
 * 사용처: terrain.js (createChunkBlocks)
 * 의존: config.js (화면·state 에 의존하지 않는 순수 계산 모듈)
 */

import { CONFIG } from './config.js';

/**
 * 열 안의 한 블록이 어떤 종류여야 하는지 돌려준다.
 * 맨 위는 눈(산 정상) 또는 잔디, 그 아래 DIRT_LAYER_DEPTH 겹은 흙, 더 깊은 곳은 돌이다.
 *
 * @param {number} y - 판정할 블록의 높이 (0 <= y <= topY)
 * @param {number} topY - 이 열에서 가장 높은 자연 블록의 y (= 지형 높이 - 1)
 * @returns {'snow'|'grass'|'dirt'|'stone'} 블록 종류
 */
export function getNaturalBlockType(y, topY) {
  // 맨 위 블록: 기준 높이 이상이면 눈, 아니면 잔디
  if (y === topY) {
    return topY >= CONFIG.SNOW_MIN_TOP_Y ? 'snow' : 'grass';
  }

  // 맨 위에서 몇 칸 아래인지. 높이가 낮은 열(1~2칸)도 구멍 없이 위의 규칙만으로 채워진다
  const depthBelowTop = topY - y;
  if (depthBelowTop <= CONFIG.DIRT_LAYER_DEPTH) {
    return 'dirt';
  }

  // 흙층보다 깊은 곳은 돌
  return 'stone';
}
