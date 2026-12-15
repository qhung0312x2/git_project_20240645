/**
 * block-interaction.js
 * 역할: 화면 가운데로 광선을 쏘아 블록을 조준하고, 좌클릭으로 부수고 우클릭으로 놓는다.
 * 사용처: main.js
 * 의존: Three.js 전역 THREE, config.js, game-state.js, scene-setup.js(camera), terrain.js, chunk-manager.js
 */

import { CONFIG } from './config.js';
import { state, gameCanvas } from './game-state.js';
import { camera } from './scene-setup.js';
import { getBlockKey } from './terrain.js';
// [NEW] 지형 mesh 가 청크마다 하나씩이라, 광선 대상 목록과 블록 변경(+해당 청크만 다시 만들기)을 chunk-manager 에서 가져온다
import { getChunkMeshes, setBlockAt } from './chunk-manager.js';
// [NEW] 블록을 부술 때 튀는 파편
import { spawnBreakParticles } from './particles.js';

// ===== 블록 조준·파괴·설치 =====
// 화면 가운데에서 앞으로 보이지 않는 "광선"을 쏘아, 처음 닿는 블록이 무엇인지 알아낸다 (Raycaster)
const raycaster = new THREE.Raycaster();
// 광선은 이 거리까지만 나간다. 더 먼 블록은 조준되지 않는다
raycaster.far = CONFIG.REACH_DISTANCE;
// 화면 가운데 좌표. Three.js 에서 화면 중앙은 (0, 0), 모서리는 -1 ~ 1 이다
const SCREEN_CENTER = new THREE.Vector2(0, 0);

/**
 * 지금 조준 중인 블록과, 조준한 면이 바라보는 방향을 알아낸다.
 *
 * @returns {{x:number, y:number, z:number, normal:{x:number, y:number, z:number}}|null}
 *   조준한 블록 좌표와 면의 바깥 방향(예: 윗면이면 y:1). 아무것도 조준하지 않으면 null
 */
function findTargetedBlock() {
  // NOTE: 카메라의 위치·방향 행렬은 화면을 그릴 때만 갱신된다. 마우스를 돌린 직후 클릭하면 한 프레임 전 방향으로
  //       광선이 나가므로, 쏘기 직전에 직접 갱신한다
  camera.updateMatrixWorld();
  // 카메라가 보는 방향, 화면 가운데로 광선을 맞춘다
  raycaster.setFromCamera(SCREEN_CENTER, camera);
  // 광선이 닿은 것들이 가까운 순서로 들어 있다
  // [NEW] 지형이 청크별 mesh 여러 개이므로 전부를 한꺼번에 검사한다 (결과는 여러 mesh 에 걸쳐 가까운 순서로 정렬된다)
  const hits = raycaster.intersectObjects(getChunkMeshes());
  if (hits.length === 0) return null;

  const closestHit = hits[0];
  // instanceId 는 "InstancedMesh 의 몇 번째 칸에 맞았나". 그 칸이 어느 블록인지는 맞은 mesh 의 목록에서 찾는다
  // [NEW] 목록이 전역 하나가 아니라 청크 mesh 마다 userData 에 들어 있다
  const position = closestHit.object.userData.exposedPositions[closestHit.instanceId];
  const faceNormal = closestHit.face.normal;
  return {
    x: position.x,
    y: position.y,
    z: position.z,
    // NOTE: 부동소수점 오차(0.9999...)를 없애려고 반올림한다. 블록은 회전하지 않으므로 방향이 그대로 쓰인다
    normal: { x: Math.round(faceNormal.x), y: Math.round(faceNormal.y), z: Math.round(faceNormal.z) },
  };
}

// [NEW] rebuildTerrainMesh 삭제: 전체 재생성은 이제 setBlockAt 이 바뀐 청크(와 이웃)만 다시 만드는 것으로 대체됐다

/**
 * 조준한 블록을 부순다.
 *
 * @param {{x:number, y:number, z:number}} target - 부술 블록 좌표
 */
function breakBlock(target) {
  // [NEW] 지우고 나면 종류를 알 수 없으므로, 지우기 전에 종류를 읽어 둔다 (파편 색을 정하는 데 쓴다)
  const blockType = state.terrainBlocks.get(getBlockKey(target.x, target.y, target.z));
  // [NEW] null = 제거. 변경 기록(modifiedBlocks)과 mesh 갱신까지 chunk-manager 가 한 번에 처리한다
  setBlockAt(target.x, target.y, target.z, null);
  // [NEW] 블록이 사라진 자리에서 같은 색 파편을 튀긴다
  spawnBreakParticles(target.x, target.y, target.z, blockType);
}

/**
 * 해당 칸이 플레이어 몸과 겹치는지 확인한다. 겹치는 곳에 블록을 놓으면 플레이어가 블록 속에 갇힌다.
 * 플레이어 몸은 이동 충돌(doesPlayerBoxCollide)과 같은 상자로 본다: 가로·세로 폭 2 * PLAYER_HALF_WIDTH, 높이 PLAYER_HEIGHT.
 * 발 높이 = 카메라 높이 - 눈높이.
 *
 * @returns {boolean} 겹치면 true
 */
function isCellOverlappingPlayer(x, y, z) {
  // 칸(중심 x, 한 변 1)과 플레이어 상자가 겹치려면, 중심 사이 거리가 (칸 반폭 0.5 + 플레이어 반폭) 보다 작아야 한다
  // COLLISION_EPSILON 을 빼서, 이동 충돌과 똑같이 "딱 붙어 선 것"은 겹침으로 보지 않는다
  const reachX = 0.5 + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const reachZ = 0.5 + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const overlapsX = Math.abs(camera.position.x - x) < reachX;
  const overlapsZ = Math.abs(camera.position.z - z) < reachZ;
  if (!overlapsX || !overlapsZ) return false;

  const feetY = camera.position.y - CONFIG.EYE_HEIGHT;
  const headY = feetY + CONFIG.PLAYER_HEIGHT;
  // 블록이 차지하는 높이 범위(y - 0.5 ~ y + 0.5)가 발~머리 범위와 겹치는가
  return y + 0.5 > feetY + CONFIG.COLLISION_EPSILON && y - 0.5 < headY - CONFIG.COLLISION_EPSILON;
}

/**
 * 조준한 면의 바깥쪽 칸에 블록을 놓는다.
 *
 * @param {{x:number, y:number, z:number, normal:{x:number, y:number, z:number}}} target - 조준 정보
 */
function placeBlock(target) {
  // 조준한 블록에서 면이 바라보는 방향으로 한 칸 나간 곳이 새 블록 자리다
  const newX = target.x + target.normal.x;
  const newY = target.y + target.normal.y;
  const newZ = target.z + target.normal.z;

  // 땅 아래로는 놓지 않는다
  if (newY < 0) return;
  // 이미 블록이 있는 칸이면 놓지 않는다 (조준이 항상 바깥 칸을 가리키므로 보통은 비어 있다)
  if (state.terrainBlocks.has(getBlockKey(newX, newY, newZ))) return;
  // 플레이어가 서 있는 칸이면 놓지 않는다
  if (isCellOverlappingPlayer(newX, newY, newZ)) return;

  // [NEW] 문자열 = 설치. 청크가 사라졌다 다시 생겨도 modifiedBlocks 덕분에 유지된다
  // [NEW] 고정 종류 대신 인벤토리에서 고른 종류를 놓는다
  setBlockAt(newX, newY, newZ, state.selectedBlockType);
}

/**
 * 마우스 버튼을 눌렀을 때 왼쪽이면 블록을 부수고 오른쪽이면 블록을 놓는다.
 * 포인터 락이 걸려 있을 때만 동작한다. (게임을 시작하려고 누른 첫 클릭은 무시된다)
 *
 * @param {MouseEvent} event - event.button: 0 왼쪽, 1 가운데, 2 오른쪽
 */
export function handleMouseDown(event) {
  // [NEW] 게임 오버 중에는 블록을 부수거나 놓을 수 없다
  if (state.isGameOver) return;
  if (document.pointerLockElement !== gameCanvas) return;

  const target = findTargetedBlock();
  if (target === null) return;

  if (event.button === CONFIG.MOUSE_BUTTON_BREAK) {
    breakBlock(target);
  } else if (event.button === CONFIG.MOUSE_BUTTON_PLACE) {
    placeBlock(target);
  }
}

/**
 * 오른쪽 클릭으로 브라우저 기본 메뉴가 뜨지 않게 막는다.
 *
 * @param {MouseEvent} event
 */
export function handleContextMenu(event) {
  event.preventDefault();
}
