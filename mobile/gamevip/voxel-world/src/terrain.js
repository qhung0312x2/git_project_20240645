/**
 * terrain.js
 * 역할: 지형 높이 계산, 블록 데이터(Map) 생성, 화면용 InstancedMesh 만들기·치우기를 담당한다.
 * 사용처: player.js, block-interaction.js, main.js
 * 의존: Three.js 전역 THREE, config.js, game-state.js, scene-setup.js, simplex-noise.js
 */

import { CONFIG } from './config.js';
import { state } from './game-state.js';
import { scene } from './scene-setup.js';
import { createSimplexNoise2D } from './simplex-noise.js';
import { getBlockMaterials } from './block-textures.js'; // [NEW]

// 프로그램 시작 때 한 번만 만든다. 시드가 같으므로 새로고침해도 같은 지형이다
const getNoise = createSimplexNoise2D(CONFIG.NOISE_SEED);

// ===== 블록 지형 만들기 =====
// 좌표 약속: 블록 (x, y, z) 의 "중심"이 정수 좌표이고, 한 변 길이는 1이다.
// 그래서 블록 윗면의 높이는 y + 0.5 이다.

// 모든 블록이 같은 모양을 쓰므로 한 번만 만들어 둔다 (mesh 를 새로 만들 때마다 다시 만들지 않는다)
const blockGeometry = new THREE.BoxGeometry(1, 1, 1);
// [NEW] 재질(텍스처)은 block-textures.js 가 종류별로 한 번만 만들어 둔다
// NOTE: 지금 블록은 모두 'grass' 한 종류라 mesh 하나에 이 재질을 쓴다. Part 7 에서 종류가 늘면 종류마다 mesh 를 나눈다
const TERRAIN_BLOCK_TYPE = 'grass';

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
 * 지형의 모든 블록을 Map 에 담아 돌려준다.
 * 각 칸에서 y = 0 부터 높이까지 빈틈없이 쌓는다.
 *
 * @returns {Map<string, string>} 키는 "x,y,z", 값은 블록 종류('grass')
 */
export function createTerrainBlocks() {
  const blocks = new Map();
  // 지형 중심이 (0, 0) 이 되도록 시작 좌표를 반만큼 뒤로 민다
  const startCoordinate = -Math.floor(CONFIG.TERRAIN_SIZE / 2);

  for (let xIndex = 0; xIndex < CONFIG.TERRAIN_SIZE; xIndex++) {
    for (let zIndex = 0; zIndex < CONFIG.TERRAIN_SIZE; zIndex++) {
      const x = startCoordinate + xIndex;
      const z = startCoordinate + zIndex;
      const height = getTerrainHeight(x, z);
      for (let y = 0; y < height; y++) {
        blocks.set(getBlockKey(x, y, z), 'grass');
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
function isBlockExposed(blocks, x, y, z) {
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

/**
 * 블록 Map 을 화면에 그릴 물체로 만들어 scene 에 넣는다.
 * PERF: 블록마다 Mesh 를 만들면 수만 개가 되어 느리다. InstancedMesh 는 같은 모양을
 *       한 번에 묶어 그리므로, 드러난 블록만 골라 InstancedMesh 하나로 그린다.
 *
 * @param {Map<string, string>} blocks - 지형 블록들
 */
export function buildTerrainMesh(blocks) {
  // 0) 이전에 만든 mesh 가 있으면 먼저 치운다. 안 치우면 겹쳐 그려지고 메모리도 샌다
  removeTerrainMesh();

  // 1) 드러난 블록의 좌표만 모은다
  const exposedPositions = [];
  for (const key of blocks.keys()) {
    const [x, y, z] = key.split(',').map(Number);
    if (isBlockExposed(blocks, x, y, z)) exposedPositions.push({ x, y, z });
  }

  // 2) 모양과 재질은 맨 위에서 한 번만 만든 것을 계속 쓴다. 색은 블록마다 따로 준다
  // [NEW] 재질 배열을 넘기면 BoxGeometry 의 여섯 면이 각각 다른 텍스처를 쓴다
  const terrainMesh = new THREE.InstancedMesh(
    blockGeometry,
    getBlockMaterials(TERRAIN_BLOCK_TYPE),
    exposedPositions.length
  );

  // 3) 블록마다 위치와 밝기를 정해 넣는다
  const placeholder = new THREE.Object3D(); // 위치 계산용 빈 물체
  const blockColor = new THREE.Color();
  exposedPositions.forEach(({ x, y, z }, index) => {
    placeholder.position.set(x, y, z);
    placeholder.updateMatrix();
    terrainMesh.setMatrixAt(index, placeholder.matrix);

    // [NEW] 높을수록 밝게 해서 산과 계곡이 구분되게 한다. 회색(r=g=b)이라 텍스처 색조는 바뀌지 않고 밝기만 곱해진다
    const heightRatio = y / (CONFIG.MAX_TERRAIN_HEIGHT - 1);
    const brightness =
      CONFIG.BLOCK_BRIGHTNESS_LOW + (CONFIG.BLOCK_BRIGHTNESS_HIGH - CONFIG.BLOCK_BRIGHTNESS_LOW) * heightRatio;
    blockColor.setRGB(brightness, brightness, brightness);
    terrainMesh.setColorAt(index, blockColor);
  });
  scene.add(terrainMesh);

  // 4) 나중에 "조준한 칸이 어느 블록인지" 알아낼 수 있도록 기억해 둔다
  state.terrainMesh = terrainMesh;
  state.exposedPositions = exposedPositions;
}

/**
 * 화면에 있는 지형 mesh 를 scene 에서 떼어 내고 메모리를 돌려준다.
 * 블록이 바뀔 때마다 mesh 를 새로 만들기 때문에 필요하다.
 */
function removeTerrainMesh() {
  if (state.terrainMesh === null) return;
  scene.remove(state.terrainMesh);
  // NOTE: InstancedMesh 가 쓰는 위치·색 버퍼를 해제한다. 이 버전에 dispose 가 없으면 건너뛴다
  if (typeof state.terrainMesh.dispose === 'function') state.terrainMesh.dispose();
  state.terrainMesh = null;
  state.exposedPositions = [];
}
