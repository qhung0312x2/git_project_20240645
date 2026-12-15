/**
 * terrain.js
 * 역할: 지형 높이 계산과 청크 하나의 자연 지형 블록 데이터(Map) 생성을 담당한다. // [NEW] mesh 만들기는 chunk-manager.js 로 옮겼다
 * 사용처: player.js, chunk-manager.js
 * 의존: config.js, simplex-noise.js, terrain-layers.js // [NEW] 화면(THREE, scene)과 state 에 의존하지 않는 순수 계산 모듈
 */

import { CONFIG } from './config.js';
import { createSimplexNoise2D } from './simplex-noise.js';
import { getNaturalBlockType } from './terrain-layers.js'; // [NEW] Part 9: 깊이와 높이로 눈·잔디·흙·돌을 정하는 순수 함수

// 프로그램 시작 때 한 번만 만든다. 시드가 같으므로 새로고침해도 같은 지형이다
const getNoise = createSimplexNoise2D(CONFIG.NOISE_SEED);

// ===== 블록 지형 만들기 =====
// 좌표 약속: 블록 (x, y, z) 의 "중심"이 정수 좌표이고, 한 변 길이는 1이다.
// 그래서 블록 윗면의 높이는 y + 0.5 이다.

/**
 * 블록 하나의 좌표를 문자열 키로 바꾼다. (예: 10, 5, -3 → "10,5,-3")
 * 가이드의 약속대로 Map 의 키로 쓴다.
 */
export function getBlockKey(x, y, z) {
  return `${x},${y},${z}`;
}

/**
 * 해당 (x, z) 칸에 쌓을 블록 개수(= 지형 높이)를 돌려준다.
 * 같은 칸이면 항상 같은 값이 나온다.
 *
 * @param {number} x - 좌우 블록 좌표
 * @param {number} z - 앞뒤 블록 좌표
 * @returns {number} 1 이상 MAX_TERRAIN_HEIGHT 이하의 정수
 */
export function getTerrainHeight(x, z) {
  // 큰 언덕 + 작은 울퉁불퉁함을 더한다. 둘 다 -1 ~ 1 이다
  const bigHills = getNoise(x * CONFIG.NOISE_SCALE, z * CONFIG.NOISE_SCALE);
  const smallBumps = getNoise(x * CONFIG.NOISE_DETAIL_SCALE, z * CONFIG.NOISE_DETAIL_SCALE);
  const combined = bigHills + smallBumps * CONFIG.NOISE_DETAIL_WEIGHT;

  // 합친 값의 범위(-1.3 ~ 1.3)를 0 ~ 1 로 바꾼다
  const maxCombined = 1 + CONFIG.NOISE_DETAIL_WEIGHT;
  const normalized = (combined / maxCombined + 1) / 2;
  // 0 ~ 1 을 1 ~ MAX_TERRAIN_HEIGHT 블록으로 바꾼다 (최소 1: 구멍이 뚫리지 않게)
  const clamped = Math.max(0, Math.min(1, normalized));
  return 1 + Math.floor(clamped * (CONFIG.MAX_TERRAIN_HEIGHT - 1));
}

/**
 * [NEW] 청크 하나(cx, cz)의 자연 지형 블록을 Map 에 담아 돌려준다.
 * 각 칸에서 y = 0 부터 높이까지 빈틈없이 쌓고, 블록 종류는 높이·깊이에 따라 정한다. // [NEW]
 * NOTE: 플레이어가 바꾼 블록(modifiedBlocks)은 여기서 적용하지 않는다. 적용은 chunk-manager.js 가 한다.
 *
 * @param {number} cx - 청크의 x 번호
 * @param {number} cz - 청크의 z 번호
 * @returns {Map<string, string>} 키는 "x,y,z", 값은 블록 종류('snow'|'grass'|'dirt'|'stone') // [NEW]
 */
export function createChunkBlocks(cx, cz) {
  const blocks = new Map();
  // [NEW] 청크 (cx, cz) 의 첫 블록 좌표. 블록 x 범위는 cx*S ... cx*S+S-1 이다
  const startX = cx * CONFIG.CHUNK_SIZE;
  const startZ = cz * CONFIG.CHUNK_SIZE;

  for (let xIndex = 0; xIndex < CONFIG.CHUNK_SIZE; xIndex++) {
    for (let zIndex = 0; zIndex < CONFIG.CHUNK_SIZE; zIndex++) {
      const x = startX + xIndex;
      const z = startZ + zIndex;
      const height = getTerrainHeight(x, z);
      const topY = height - 1; // [NEW] 이 칸의 맨 위 블록 y. 깊이는 여기서부터 센다
      for (let y = 0; y < height; y++) {
        blocks.set(getBlockKey(x, y, z), getNaturalBlockType(y, topY)); // [NEW] 고정 'grass' 대신 층별 종류
      }
    }
  }
  return blocks;
}

/**
 * 블록이 겉으로 드러나 있는지(여섯 면 중 하나라도 공기와 닿는지) 확인한다.
 * 땅속에 완전히 파묻힌 블록은 보이지 않으므로 그릴 필요가 없다.
 *
 * @param {Map<string, string>} blocks - 지형 블록들
 * @returns {boolean} 보이면 true
 */
export function isBlockExposed(blocks, x, y, z) { // [NEW] chunk-manager.js 가 쓰도록 export
  // 위/아래/좌/우/앞/뒤 이웃 여섯 곳
  const neighborOffsets = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const [dx, dy, dz] of neighborOffsets) {
    const neighborY = y + dy;
    // 맨 아래(y = 0)의 바닥면은 아무도 볼 수 없으므로 "막혀 있다"고 친다
    if (neighborY < 0) continue;
    if (!blocks.has(getBlockKey(x + dx, neighborY, z + dz))) return true;
  }
  return false;
}
