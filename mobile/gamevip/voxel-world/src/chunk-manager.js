/**
 * chunk-manager.js
 * 역할: 청크 생성, 정리, 블록 수정과 청크별 InstancedMesh를 관리한다.
 * 사용처: main.js, player.js, block-interaction.js
 * 의존: Three.js 전역 THREE, config.js, game-state.js, scene-setup.js, terrain.js, block-textures.js
 */

import { CONFIG } from './config.js';
import { state } from './game-state.js';
import { scene } from './scene-setup.js';
import { getBlockKey, isBlockExposed, createChunkBlocks } from './terrain.js';
import { getBlockMaterials } from './block-textures.js';
// [NEW] 블록이 바뀔 때마다 저장을 예약한다 (storage.js 는 chunk-manager 를 import 하지 않아 순환이 없다)
import { scheduleSave } from './storage.js';

// [NEW] 모든 청크 mesh 가 같은 상자 모양을 공유한다 (mesh 를 다시 만들어도 모양은 새로 만들지 않는다)
const blockGeometry = new THREE.BoxGeometry(1, 1, 1);

/**
 * 청크 좌표를 Map과 scene 식별에 쓰는 문자열 키로 바꾼다.
 *
 * @param {number} cx - 청크의 x 좌표
 * @param {number} cz - 청크의 z 좌표
 * @returns {string} "cx,cz" 형태의 키
 */
export function getChunkKey(cx, cz) {
  // [NEW] 청크 키 형식을 한 곳에서만 만들면 모든 관리 코드가 같은 약속을 따른다.
  return `${cx},${cz}`;
}

/**
 * 블록 좌표가 속한 청크 좌표를 계산한다.
 *
 * @param {number} blockX - 블록의 x 좌표
 * @param {number} blockZ - 블록의 z 좌표
 * @returns {{cx: number, cz: number}} 청크 좌표
 */
export function getChunkCoords(blockX, blockZ) {
  // [NEW] 음수 좌표도 왼쪽 청크로 정확히 내려가야 하므로 floor를 사용한다.
  return {
    cx: Math.floor(blockX / CONFIG.CHUNK_SIZE),
    cz: Math.floor(blockZ / CONFIG.CHUNK_SIZE),
  };
}

/**
 * 청크의 자연 지형에 저장된 블록 변경 사항을 적용한다.
 *
 * @param {number} cx - 청크의 x 좌표
 * @param {number} cz - 청크의 z 좌표
 * @param {Map<string, string>} chunkBlocks - 자연 지형 블록 Map
 * @returns {Set<string>} 이 청크에 속한 블록 키 집합
 */
function applyChunkModifiedBlocks(cx, cz, chunkBlocks) {
  // [NEW] 변경 목록은 전역 크기로 유지하되 현재 청크 범위만 골라 적용한다.
  const blockKeys = new Set();

  for (const key of chunkBlocks.keys()) {
    blockKeys.add(key);
  }

  for (const [key, blockType] of state.modifiedBlocks) {
    const [x, y, z] = key.split(',').map(Number);
    const chunkCoords = getChunkCoords(x, z);
    if (chunkCoords.cx !== cx || chunkCoords.cz !== cz) continue;

    if (typeof blockType === 'string') {
      // [NEW] 문자열이면 자연 지형 위에 놓은 블록도 포함해 추가한다.
      chunkBlocks.set(key, blockType);
      blockKeys.add(key);
      continue;
    }

    // [NEW] null이면 자연 블록과 놓은 블록을 구분하지 않고 해당 칸을 제거한다.
    chunkBlocks.delete(key);
    blockKeys.delete(key);
  }

  return blockKeys;
}

/**
 * 청크의 드러난 블록을 종류별 InstancedMesh Map으로 만든다.
 *
 * @param {number} cx - 청크의 x 좌표
 * @param {number} cz - 청크의 z 좌표
 * @param {Set<string>} blockKeys - 이 청크에 속한 블록 키 집합
 * @returns {Map<string, THREE.InstancedMesh>} 블록 종류별로 만든 청크 mesh
 */
function buildChunkMeshes(cx, cz, blockKeys) {
  // [NEW] 종류가 섞여도 각 mesh가 한 종류만 그리도록 좌표를 종류별로 묶는다.
  const exposedPositionsByBlockType = new Map();
  for (const key of blockKeys) {
    if (!state.terrainBlocks.has(key)) continue;

    const [x, y, z] = key.split(',').map(Number);
    if (isBlockExposed(state.terrainBlocks, x, y, z)) {
      const blockType = state.terrainBlocks.get(key);
      if (!exposedPositionsByBlockType.has(blockType)) {
        exposedPositionsByBlockType.set(blockType, []);
      }
      exposedPositionsByBlockType.get(blockType).push({ x, y, z });
    }
  }

  // [NEW] 종류마다 하나의 mesh를 만들면 같은 종류 텍스처를 한 번에 그리고 재질을 공유한다.
  const meshes = new Map();
  const placeholder = new THREE.Object3D();
  const blockColor = new THREE.Color();
  const heightRange = Math.max(1, CONFIG.MAX_TERRAIN_HEIGHT - 1);

  for (const [blockType, exposedPositions] of exposedPositionsByBlockType) {
    const mesh = new THREE.InstancedMesh(
      blockGeometry,
      getBlockMaterials(blockType),
      exposedPositions.length
    );

    exposedPositions.forEach(({ x, y, z }, index) => {
      // [NEW] 인스턴스 번호와 좌표를 쌍으로 저장해 raycaster가 맞은 블록을 찾는다.
      placeholder.position.set(x, y, z);
      placeholder.updateMatrix();
      mesh.setMatrixAt(index, placeholder.matrix);

      const heightRatio = y / heightRange;
      const brightness =
        CONFIG.BLOCK_BRIGHTNESS_LOW +
        (CONFIG.BLOCK_BRIGHTNESS_HIGH - CONFIG.BLOCK_BRIGHTNESS_LOW) * heightRatio;
      blockColor.setRGB(brightness, brightness, brightness);
      mesh.setColorAt(index, blockColor);
    });

    // [NEW] 종류와 좌표 메타데이터를 mesh에 붙여 상호작용과 종류 구분에 사용한다.
    mesh.userData.exposedPositions = exposedPositions;
    mesh.userData.blockType = blockType;
    meshes.set(blockType, mesh);
    scene.add(mesh);
  }

  return meshes;
}

/**
 * 기존 청크 mesh를 치우고 새 mesh로 다시 만든다.
 *
 * @param {{cx: number, cz: number, meshes: Map<string, THREE.InstancedMesh>, blockKeys: Set<string>}} chunk
 * 청크 상태
 * @returns {void}
 */
function rebuildChunkMesh(chunk) {
  // [NEW] 종류가 바뀌었을 수 있으므로 이 청크의 모든 오래된 mesh를 먼저 치운다.
  for (const mesh of chunk.meshes.values()) {
    scene.remove(mesh);
    if (typeof mesh.dispose === 'function') mesh.dispose();
  }
  chunk.meshes = buildChunkMeshes(chunk.cx, chunk.cz, chunk.blockKeys);
}

/**
 * 새 청크를 만들고 상태와 화면에 등록한다.
 *
 * @param {number} cx - 청크의 x 좌표
 * @param {number} cz - 청크의 z 좌표
 * @returns {void}
 */
function createChunk(cx, cz) {
  // [NEW] 자연 지형을 만든 뒤 전역 변경 목록만 이 청크에 적용한다.
  const chunkBlocks = createChunkBlocks(cx, cz);
  const blockKeys = applyChunkModifiedBlocks(cx, cz, chunkBlocks);

  // [NEW] 자연 블록과 수정 블록을 충돌 검사용 전역 Map에 먼저 넣는다.
  for (const [key, blockType] of chunkBlocks) {
    state.terrainBlocks.set(key, blockType);
  }

  // [NEW] 청크는 종류별 mesh Map을 소유해 각 종류를 독립적으로 다시 만들 수 있다.
  const chunk = { cx, cz, meshes: new Map(), blockKeys };
  chunk.meshes = buildChunkMeshes(cx, cz, blockKeys);
  state.chunks.set(getChunkKey(cx, cz), chunk);
}

/**
 * 멀어진 청크를 scene과 충돌 Map에서 해제한다.
 *
 * @param {number} cx - 청크의 x 좌표
 * @param {number} cz - 청크의 z 좌표
 * @returns {boolean} 청크를 해제했으면 true
 */
function unloadChunk(cx, cz) {
  // [NEW] Map을 반복하면서 삭제하려면 먼저 키를 찾은 뒤 안전하게 해제한다.
  const chunkKey = getChunkKey(cx, cz);
  const chunk = state.chunks.get(chunkKey);
  if (!chunk) return false;

  // [NEW] 정리할 때도 종류별 mesh를 하나씩 모두 scene과 자원 목록에서 제거한다.
  for (const mesh of chunk.meshes.values()) {
    scene.remove(mesh);
    if (typeof mesh.dispose === 'function') mesh.dispose();
  }

  for (const blockKey of chunk.blockKeys) {
    // [NEW] 놓은 블록도 지금 청크에 속한 경우 함께 제거해 메모리 크기를 비례하게 유지한다.
    state.terrainBlocks.delete(blockKey);
  }
  state.chunks.delete(chunkKey);
  return true;
}

/**
 * 플레이어 주변 청크를 가까운 순서로 만들고 멀어진 청크를 정리한다.
 *
 * @param {number} blockX - 카메라 위치의 블록 x 좌표
 * @param {number} blockZ - 카메라 위치의 블록 z 좌표
 * @param {number} maxBuilds - 한 번에 만들 청크 수; Infinity 가능
 * @returns {{builtCount: number, unloadedCount: number}} 생성·정리한 청크 수
 */
export function updateChunksAround(blockX, blockZ, maxBuilds) {
  const playerChunk = getChunkCoords(blockX, blockZ);
  const renderDistance = CONFIG.RENDER_DISTANCE;
  const candidates = [];

  // [NEW] 로드 반경의 청크만 후보로 모아 가깝고 멀리까지 정렬한다.
  for (let dx = -renderDistance; dx <= renderDistance; dx++) {
    for (let dz = -renderDistance; dz <= renderDistance; dz++) {
      const cx = playerChunk.cx + dx;
      const cz = playerChunk.cz + dz;
      if (state.chunks.has(getChunkKey(cx, cz))) continue;

      candidates.push({
        cx,
        cz,
        distance: dx * dx + dz * dz,
        dx,
        dz,
      });
    }
  }

  candidates.sort((first, second) => {
    if (first.distance !== second.distance) return first.distance - second.distance;
    if (first.dx !== second.dx) return first.dx - second.dx;
    return first.dz - second.dz;
  });

  let builtCount = 0;
  const buildLimit = Math.max(0, maxBuilds);
  for (const candidate of candidates) {
    if (builtCount >= buildLimit) break;
    createChunk(candidate.cx, candidate.cz);
    builtCount++;
  }

  let unloadedCount = 0;
  const unloadDistance = renderDistance + CONFIG.UNLOAD_EXTRA_CHUNKS;
  for (const chunk of Array.from(state.chunks.values())) {
    const dx = Math.abs(chunk.cx - playerChunk.cx);
    const dz = Math.abs(chunk.cz - playerChunk.cz);
    // [NEW] Chebyshev 경계를 넘은 청크만 정리해 경계 깜빡임을 완화한다.
    if (Math.max(dx, dz) <= unloadDistance) continue;
    if (unloadChunk(chunk.cx, chunk.cz)) unloadedCount++;
  }

  // [NEW] 반환값은 진단과 검증 스크립트가 실제 생성·정리량을 세는 데 사용한다.
  return { builtCount, unloadedCount };
}

/**
 * 한 블록을 설치하거나 제거하고 관련 청크 mesh를 다시 만든다.
 *
 * @param {number} x - 블록 x 좌표
 * @param {number} y - 블록 y 좌표
 * @param {number} z - 블록 z 좌표
 * @param {string|null} blockType - 설치할 종류 또는 제거를 뜻하는 null
 * @returns {void}
 */
export function setBlockAt(x, y, z, blockType) {
  const key = getBlockKey(x, y, z);

  // [NEW] 변경 목록은 청크 정리 후에도 남아 돌아왔을 때 자연 지형에 다시 적용된다.
  if (typeof blockType === 'string') {
    state.modifiedBlocks.set(key, blockType);
    state.terrainBlocks.set(key, blockType);
  } else {
    state.modifiedBlocks.set(key, null);
    state.terrainBlocks.delete(key);
  }

  const chunkCoords = getChunkCoords(x, z);
  const chunkKey = getChunkKey(chunkCoords.cx, chunkCoords.cz);
  const chunk = state.chunks.get(chunkKey);
  if (chunk) {
    // [NEW] 로드된 청크의 blockKeys도 전역 Map과 같은 수정 결과를 유지한다.
    if (typeof blockType === 'string') chunk.blockKeys.add(key);
    else chunk.blockKeys.delete(key);
    rebuildChunkMesh(chunk);
  }

  const chunkStartX = chunkCoords.cx * CONFIG.CHUNK_SIZE;
  const chunkStartZ = chunkCoords.cz * CONFIG.CHUNK_SIZE;
  const chunkEndX = chunkStartX + CONFIG.CHUNK_SIZE - 1;
  const chunkEndZ = chunkStartZ + CONFIG.CHUNK_SIZE - 1;
  const isXBoundary = x === chunkStartX || x === chunkEndX;
  const isZBoundary = z === chunkStartZ || z === chunkEndZ;

  // [NEW] x 경계의 드러난 면은 좌우 청크의 보이는 면에 영향을 준다.
  if (isXBoundary) {
    const neighborOffsets = [-1, 1];
    for (const neighborOffset of neighborOffsets) {
      const neighborChunk = state.chunks.get(
        getChunkKey(chunkCoords.cx + neighborOffset, chunkCoords.cz)
      );
      if (neighborChunk) rebuildChunkMesh(neighborChunk);
    }
  }

  // [NEW] z 경계의 드러난 면은 앞뒤 청크의 보이는 면에 영향을 준다.
  if (isZBoundary) {
    const neighborOffsets = [-1, 1];
    for (const neighborOffset of neighborOffsets) {
      const neighborChunk = state.chunks.get(
        getChunkKey(chunkCoords.cx, chunkCoords.cz + neighborOffset)
      );
      if (neighborChunk) rebuildChunkMesh(neighborChunk);
    }
  }

  // [NEW] 변경이 끝난 맨 끝에서 저장을 예약한다 (디바운스라 연속 변경은 한 번만 저장된다)
  scheduleSave();
}

/**
 * [NEW] 로드된 모든 청크를 치우고 주변 청크를 처음부터 다시 만든다. 세계 초기화에 쓴다.
 *
 * @param {number} blockX - 카메라 위치의 블록 x 좌표
 * @param {number} blockZ - 카메라 위치의 블록 z 좌표
 * @returns {void}
 */
export function rebuildAllChunks(blockX, blockZ) {
  // [NEW] 순회 중 state.chunks 가 바뀌므로 먼저 배열 복사본을 만든다
  for (const chunk of Array.from(state.chunks.values())) {
    unloadChunk(chunk.cx, chunk.cz);
  }
  // [NEW] 상한 없이(Infinity) 만들어 초기화 직후 빈 땅이 보이지 않게 한다
  updateChunksAround(blockX, blockZ, Infinity);
}

/**
 * 현재 로드된 모든 청크의 InstancedMesh 배열을 돌려준다.
 *
 * @returns {THREE.InstancedMesh[]} Raycaster에 넘길 mesh 배열
 */
export function getChunkMeshes() {
  // [NEW] 모든 청크의 종류별 Map을 펼쳐 Raycaster가 건드릴 전체 mesh 배열을 만든다.
  const meshes = [];
  for (const chunk of state.chunks.values()) {
    for (const mesh of chunk.meshes.values()) {
      meshes.push(mesh);
    }
  }
  return meshes;
}
