/**
 * player.js
 * 역할: 플레이어의 키 입력, WASD 이동, 중력, 점프, 블록 충돌, 시작 위치를 담당한다.
 * 사용처: main.js
 * 의존: config.js, game-state.js, scene-setup.js(camera), terrain.js, chunk-manager.js
 */

import { CONFIG } from './config.js';
import { state, gameCanvas } from './game-state.js';
import { camera } from './scene-setup.js';
import { getBlockKey, getTerrainHeight } from './terrain.js';
// [NEW] 플레이어가 선 곳의 청크가 만들어졌는지 확인하려고 가져온다
import { getChunkCoords, getChunkKey } from './chunk-manager.js';

/**
 * 카메라를 지형 가운데(0, 0) 위, 지면보다 높게 놓아 중력으로 떨어지게 한다.
 */
export function placeCameraOnTerrain() {
  const topBlockY = getTerrainHeight(0, 0) - 1;
  // 맨 위 블록의 윗면 = 중심 y + 0.5. 거기에 눈높이를 더한다
  // 시작 높이를 더해 게임을 시작할 때 낙하가 보이게 한다
  camera.position.set(0, topBlockY + 0.5 + CONFIG.EYE_HEIGHT + CONFIG.SPAWN_HEIGHT_ABOVE_GROUND, 0);
}

/**
 * 플레이어를 공통 시작 위치로 되돌리고 세로 운동을 초기화한다.
 */
function resetPlayerPosition() {
  // 재시작과 낙하 초기화가 같은 위치 계산을 사용하게 한다
  placeCameraOnTerrain();
  // 이전 낙하 속도와 접지 상태가 새 위치에 영향을 주지 않게 한다
  state.velocityY = 0;
  state.isOnGround = false;
}

/**
 * 실수 좌표가 속한 블록 칸에 단단한 블록이 있는지 확인한다.
 */
function isSolidBlockAt(x, y, z) {
  // 블록 중심이 정수 좌표이므로 가장 가까운 칸을 Map 에서 찾는다
  return state.terrainBlocks.has(getBlockKey(Math.round(x), Math.round(y), Math.round(z)));
}

/**
 * 플레이어의 충돌 상자와 겹치는 단단한 블록이 있는지 확인한다.
 */
function doesPlayerBoxCollide(centerX, feetY, centerZ) {
  // 경계에서 미세하게 겹치는 오차를 줄여 정확히 선 상태를 허용한다
  const minX = centerX - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxX = centerX + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const minY = feetY + CONFIG.COLLISION_EPSILON;
  const maxY = feetY + CONFIG.PLAYER_HEIGHT - CONFIG.COLLISION_EPSILON;
  const minZ = centerZ - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxZ = centerZ + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;

  // 반올림한 경계 칸을 모두 살펴 어떤 축의 블록도 놓치지 않는다
  for (let x = Math.round(minX); x <= Math.round(maxX); x++) {
    for (let y = Math.round(minY); y <= Math.round(maxY); y++) {
      for (let z = Math.round(minZ); z <= Math.round(maxZ); z++) {
        // 한 칸이라도 블록이면 플레이어 상자와 충돌한 것이다
        if (isSolidBlockAt(x, y, z)) return true;
      }
    }
  }
  // 검사한 모든 칸이 비어 있으면 이동할 수 있다
  return false;
}

/**
 * 낙하 중 충돌한 블록의 윗면에 맞춰 발 높이를 계산한다.
 */
function getLandingFeetY(centerX, feetY, centerZ, previousFeetY) {
  // 발이 지나간 수직 구간과 플레이어 폭 안의 블록만 확인한다
  const minX = centerX - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxX = centerX + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const minZ = centerZ - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxZ = centerZ + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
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

// ===== 키보드 입력과 플레이어 물리 =====
// 키 상태를 기록하고, 매 프레임 그 상태로 이동과 물리를 계산한다.
/**
 * 포인터 락 중에 누른 키를 저장해 다음 프레임의 플레이어 이동에 사용한다.
 *
 * @param {KeyboardEvent} event - 브라우저가 전달한 키 입력 정보
 */
export function handleKeyDown(event) {
  // 포인터 락 중에만 게임 조작 키를 받아들인다
  if (document.pointerLockElement !== gameCanvas) return;
  // event.code 는 키보드 배열과 관계없이 물리 키를 식별한다
  state.pressedKeys.add(event.code);
  // 스페이스바가 페이지를 스크롤하지 않게 막는다
  if (event.code === 'Space') event.preventDefault();
}

/**
 * 키를 놓았을 때 저장한 입력 상태를 해제한다.
 *
 * @param {KeyboardEvent} event - 브라우저가 전달한 키 입력 정보
 */
export function handleKeyUp(event) {
  // 해제된 키만 지워 다른 누른 키의 상태는 유지한다
  state.pressedKeys.delete(event.code);
}

/**
 * 창이 포커스를 잃으면 모든 키 상태를 비워 키가 고착되지 않게 한다.
 */
export function handleWindowBlur() {
  // blur 중에는 keyup 이벤트가 오지 않을 수 있으므로 전체를 초기화한다
  state.pressedKeys.clear();
}

/**
 * 잠긴 동안의 수평 이동 방향과 점프 입력을 계산한다.
 *
 * @returns {{moveX:number, moveZ:number, isJumpPressed:boolean}} 정규화된 입력 방향과 점프 상태
 */
function getPlayerMovementInput() {
  // 포인터 락이 없으면 WASD와 점프 입력을 모두 무시한다
  if (document.pointerLockElement !== gameCanvas) {
    return { moveX: 0, moveZ: 0, isJumpPressed: false };
  }
  // 앞뒤와 좌우 입력을 각각 -1, 0, 1 로 나타낸다
  const forwardInput = Number(state.pressedKeys.has('KeyW')) - Number(state.pressedKeys.has('KeyS'));
  const strafeInput = Number(state.pressedKeys.has('KeyD')) - Number(state.pressedKeys.has('KeyA'));

  // yaw 만 사용해 수평면의 전방·우측 방향을 구한다 (pitch 는 이동에 반영하지 않는다)
  const forwardX = -Math.sin(state.yawRad);
  const forwardZ = -Math.cos(state.yawRad);
  const rightX = Math.cos(state.yawRad);
  const rightZ = -Math.sin(state.yawRad);

  // 두 입력 방향을 합쳐 대각선 이동 벡터를 만든다
  let moveX = forwardX * forwardInput + rightX * strafeInput;
  let moveZ = forwardZ * forwardInput + rightZ * strafeInput;
  // 대각선도 같은 속도가 되도록 길이 1 로 맞춘다
  const moveLength = Math.hypot(moveX, moveZ);
  if (moveLength > 0) {
    // 1 보다 긴 벡터만 줄여 한 방향 이동 속도는 그대로 둔다
    moveX /= moveLength;
    moveZ /= moveLength;
  }

  // 점프 입력도 포인터 락이 있을 때만 읽는다
  const isJumpPressed = state.pressedKeys.has('Space');
  // 두 수평 축을 따로 처리할 수 있도록 입력 값을 돌려준다
  return { moveX, moveZ, isJumpPressed };
}

/**
 * 한 축만 이동해 충돌하면 그 축의 이동만 되돌린다.
 */
function movePlayerAlongAxis(axis, movement, feetY) {
  // 입력이 없는 축은 건드리지 않아 불필요한 충돌 검사를 피한다
  if (movement === 0) return;
  // 현재 축 위치를 저장해 충돌 시 해당 축만 되돌린다
  const previousPosition = camera.position[axis];
  // 한 축만 이동하므로 다른 축 방향으로 벽을 따라 미끄러질 수 있다
  camera.position[axis] += movement;
  // 몸 상자가 블록과 겹치면 방금 이동한 축만 원래대로 복구한다
  if (doesPlayerBoxCollide(camera.position.x, feetY, camera.position.z)) {
    camera.position[axis] = previousPosition;
  }
}

/**
 * 중력과 점프를 적용하고 수직 충돌을 처리한다.
 */
function updatePlayerVertical(dtSeconds, isJumpPressed) {
  // 점프는 포인터 락 중 지면에 있을 때만 시작한다
  if (isJumpPressed && state.isOnGround) state.velocityY = CONFIG.JUMP_POWER;
  // 중력은 포인터 락 여부와 관계없이 항상 적용한다
  state.velocityY -= CONFIG.GRAVITY * dtSeconds;
  // 최대 낙하 속도를 제한해 한 프레임에 바닥을 통과하지 않게 한다
  state.velocityY = Math.max(state.velocityY, -CONFIG.MAX_FALL_SPEED);

  // 카메라 높이에서 눈높이를 빼 발 위치를 구한다
  const previousFeetY = camera.position.y - CONFIG.EYE_HEIGHT;
  // 세로 속도와 프레임 시간을 곱해 다음 위치를 시험한다
  const nextFeetY = previousFeetY + state.velocityY * dtSeconds;
  // 다음 위치에서 충돌하지 않으면 계산한 발 높이를 적용한다
  if (!doesPlayerBoxCollide(camera.position.x, nextFeetY, camera.position.z)) {
    camera.position.y = nextFeetY + CONFIG.EYE_HEIGHT;
    state.isOnGround = false;
    return;
  }

  // 충돌했으므로 수직 이동은 취소하고 방향에 따라 착지나 머리 충돌을 처리한다
  if (state.velocityY < 0) {
    // 낙하 중이면 블록 윗면에 발을 정확히 맞춘다
    const landingFeetY = getLandingFeetY(camera.position.x, nextFeetY, camera.position.z, previousFeetY);
    if (landingFeetY !== null) camera.position.y = landingFeetY + CONFIG.EYE_HEIGHT;
    state.isOnGround = true;
  } else {
    // 상승 중 머리가 블록에 닿으면 위쪽 이동을 멈춘다
    state.isOnGround = false;
  }
  // 착지와 머리 충돌 모두 다음 프레임의 세로 속도를 초기화한다
  state.velocityY = 0;
}

/**
 * 수평 이동과 세로 물리를 한 프레임만큼 갱신한다.
 */
export function updatePlayer(dtSeconds) {
  // [NEW] 안전장치: 발밑 청크가 아직 없으면 땅이 없는 곳으로 떨어지므로 이번 프레임은 이동·중력을 건너뛴다
  const { cx, cz } = getChunkCoords(Math.round(camera.position.x), Math.round(camera.position.z));
  if (!state.chunks.has(getChunkKey(cx, cz))) return;
  // 입력은 락 상태에 따라 0 또는 현재 키 방향이 된다
  const movementInput = getPlayerMovementInput();
  // 매 프레임 현재 발 높이를 계산해 수평 충돌 상자에 사용한다
  const feetY = camera.position.y - CONFIG.EYE_HEIGHT;
  // X축부터 검사해 충돌하면 X만 되돌린다
  movePlayerAlongAxis('x', movementInput.moveX * CONFIG.PLAYER_SPEED * dtSeconds, feetY);
  // Z축을 별도로 검사해 벽을 따라 이동할 수 있게 한다
  movePlayerAlongAxis('z', movementInput.moveZ * CONFIG.PLAYER_SPEED * dtSeconds, feetY);
  // 중력과 점프는 입력 잠금과 관계없이 매 프레임 적용한다
  updatePlayerVertical(dtSeconds, movementInput.isJumpPressed);
  // 세계 아래로 떨어지면 공통 시작 위치로 되돌린다
  if (camera.position.y - CONFIG.EYE_HEIGHT < CONFIG.FALL_RESET_Y) resetPlayerPosition();
}
