/**
 * zombie.js
 * 역할: 좀비를 만들고, 플레이어를 향해 걷게 하고(중력·충돌·점프 포함), 멀어지면 다시 만든다.
 * 사용처: main.js (initZombies, updateZombies), game-over.js (resetZombies)
 * 의존: Three.js(r128) 전역 THREE, config.js, game-state.js, scene-setup.js, physics.js,
 *       chunk-manager.js, terrain.js, zombie-spawn.js
 */

import { CONFIG } from './config.js';
import { state } from './game-state.js';
import { scene, camera } from './scene-setup.js';
import { doesBoxCollide, getLandingFeetY } from './physics.js';
import { getChunkCoords, getChunkKey } from './chunk-manager.js';
import { getBlockKey } from './terrain.js';
import { pickSpawnPosition } from './zombie-spawn.js';

// ===== 1. 설정 (모델 모양과 생성 시도 횟수) =====
// 충돌 상자는 CONFIG 의 ZOMBIE_HALF_WIDTH / ZOMBIE_HEIGHT 를 쓰고, 아래 값은 눈에 보이는 모양만 정한다
const BODY_WIDTH = 0.6;     // 몸통 가로·세로 두께(블록 단위). 충돌 폭(반폭 0.3 x 2)과 맞춘다
const BODY_HEIGHT = 1.2;    // 몸통 높이. 몸통 위에 머리를 얹어 전체가 ZOMBIE_HEIGHT 에 가깝게 한다
const HEAD_SIZE = 0.5;      // 머리 한 변
const SPAWN_ATTEMPTS = 5;   // 땅 없는 자리(청크 미로드)를 만났을 때 한 마리당 다시 뽑아 보는 횟수
const MIN_MOVE_DISTANCE = 0.05; // 플레이어와 수평 거리가 이보다 가까우면 제자리에 선다 (떨림 방지)

// PERF: 좀비마다 geometry/material 을 새로 만들지 않고 전부 공유한다 (dispose 는 하지 않는다)
const bodyGeometry = new THREE.BoxGeometry(BODY_WIDTH, BODY_HEIGHT, BODY_WIDTH);
const headGeometry = new THREE.BoxGeometry(HEAD_SIZE, HEAD_SIZE, HEAD_SIZE);
const bodyMaterial = new THREE.MeshLambertMaterial({ color: CONFIG.ZOMBIE_BODY_COLOR });
const headMaterial = new THREE.MeshLambertMaterial({ color: CONFIG.ZOMBIE_HEAD_COLOR });

// ===== 2. 모델 만들기 =====
/**
 * 몸통과 머리를 가진 좀비 모델을 만든다. 그룹의 원점은 발 아래 중심이다.
 *
 * @returns {THREE.Group} 아직 scene 에 넣지 않은 좀비 모델
 */
function createZombieModel() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  // 상자 중심이 원점이므로 높이의 절반만큼 올려 발이 원점(바닥)에 오게 한다
  body.position.y = BODY_HEIGHT / 2;
  const head = new THREE.Mesh(headGeometry, headMaterial);
  // 머리는 몸통 바로 위에 얹는다
  head.position.y = BODY_HEIGHT + HEAD_SIZE / 2;
  group.add(body);
  group.add(head);
  return group;
}

// ===== 3. 생성 위치 찾기 =====
/**
 * 한 칸 (x, z) 에서 가장 높은 블록의 y 를 위에서부터 훑어 찾는다.
 *
 * @returns {number|null} 가장 높은 블록의 y. 땅이 없으면(청크 미로드) null
 */
function findTopBlockY(x, z) {
  // 플레이어가 높이 쌓은 블록 위도 땅으로 보려고 높은 곳에서 시작한다
  for (let y = CONFIG.ZOMBIE_SPAWN_SCAN_TOP_Y; y >= CONFIG.FALL_RESET_Y; y--) {
    if (state.terrainBlocks.has(getBlockKey(x, y, z))) return y;
  }
  return null;
}

/**
 * 플레이어 근처에 서 있을 수 있는 발 위치를 고른다.
 *
 * @returns {{x:number, feetY:number, z:number}|null} 못 찾으면 null
 */
function findSpawnPoint() {
  for (let attempt = 0; attempt < SPAWN_ATTEMPTS; attempt++) {
    const picked = pickSpawnPosition(camera.position.x, camera.position.z);
    // 블록 중심이 정수라서 칸 가운데에 세우도록 반올림한다
    const x = Math.round(picked.x);
    const z = Math.round(picked.z);
    const topBlockY = findTopBlockY(x, z);
    if (topBlockY === null) continue;
    // 맨 위 블록의 윗면 = 중심 y + 0.5
    return { x, feetY: topBlockY + 0.5, z };
  }
  return null;
}

/**
 * 좀비 한 마리를 만들어 scene 과 state.zombies 에 넣는다.
 *
 * @returns {boolean} 만들었으면 true, 땅을 못 찾아 건너뛰었으면 false
 */
function spawnZombie() {
  const spawnPoint = findSpawnPoint();
  if (spawnPoint === null) return false;
  const group = createZombieModel();
  group.position.set(spawnPoint.x, spawnPoint.feetY, spawnPoint.z);
  scene.add(group);
  state.zombies.push({ group, velocityY: 0, isOnGround: false });
  return true;
}

/**
 * 좀비 한 마리를 scene 과 state.zombies 에서 치운다.
 */
function removeZombie(zombie) {
  // NOTE: geometry/material 은 모든 좀비가 공유하므로 dispose 하면 남은 좀비가 사라진다
  scene.remove(zombie.group);
  const index = state.zombies.indexOf(zombie);
  if (index !== -1) state.zombies.splice(index, 1);
}

// ===== 4. 이동 =====
/**
 * 한 축만 이동해 충돌하면 그 축의 이동만 되돌린다.
 *
 * @returns {boolean} 충돌로 되돌렸으면 true
 */
function moveZombieAlongAxis(zombie, axis, movement) {
  if (movement === 0) return false;
  const position = zombie.group.position;
  const previousPosition = position[axis];
  position[axis] += movement;
  if (doesBoxCollide(position.x, position.y, position.z, CONFIG.ZOMBIE_HALF_WIDTH, CONFIG.ZOMBIE_HEIGHT)) {
    position[axis] = previousPosition;
    return true;
  }
  return false;
}

/**
 * 중력과 점프를 적용하고 수직 충돌을 처리한다.
 */
function updateZombieVertical(zombie, dtSeconds, shouldJump) {
  // 지면에 있을 때만 점프한다 (블록 한 칸 높이 벽을 넘는 용도)
  if (shouldJump && zombie.isOnGround) zombie.velocityY = CONFIG.JUMP_POWER;
  zombie.velocityY -= CONFIG.GRAVITY * dtSeconds;
  zombie.velocityY = Math.max(zombie.velocityY, -CONFIG.MAX_FALL_SPEED);

  const position = zombie.group.position;
  const previousFeetY = position.y;
  const nextFeetY = previousFeetY + zombie.velocityY * dtSeconds;
  if (!doesBoxCollide(position.x, nextFeetY, position.z, CONFIG.ZOMBIE_HALF_WIDTH, CONFIG.ZOMBIE_HEIGHT)) {
    position.y = nextFeetY;
    zombie.isOnGround = false;
    return;
  }

  if (zombie.velocityY < 0) {
    // 낙하 중 충돌이면 블록 윗면에 발을 맞춘다
    const landingFeetY = getLandingFeetY(position.x, nextFeetY, position.z, previousFeetY, CONFIG.ZOMBIE_HALF_WIDTH);
    if (landingFeetY !== null) position.y = landingFeetY;
    zombie.isOnGround = true;
  } else {
    // 상승 중 머리가 막히면 위쪽 이동만 멈춘다
    zombie.isOnGround = false;
  }
  zombie.velocityY = 0;
}

/**
 * 좀비 한 마리를 플레이어 쪽으로 한 프레임만큼 움직인다.
 */
function updateZombie(zombie, dtSeconds) {
  const position = zombie.group.position;
  const offsetX = camera.position.x - position.x;
  const offsetZ = camera.position.z - position.z;
  const distance = Math.hypot(offsetX, offsetZ);

  // 플레이어를 바라본다 (모델 앞면이 +z 이므로 atan2(x, z))
  if (distance > MIN_MOVE_DISTANCE) zombie.group.rotation.y = Math.atan2(offsetX, offsetZ);

  let isBlocked = false;
  if (distance > MIN_MOVE_DISTANCE) {
    // 방향을 길이 1 로 맞춘 뒤 속도와 시간을 곱한다
    const step = CONFIG.ZOMBIE_SPEED * dtSeconds;
    // 플레이어처럼 x 를 먼저, 그다음 z 를 따로 검사해 벽을 따라 미끄러지게 한다
    const blockedX = moveZombieAlongAxis(zombie, 'x', (offsetX / distance) * step);
    const blockedZ = moveZombieAlongAxis(zombie, 'z', (offsetZ / distance) * step);
    isBlocked = blockedX || blockedZ;
  }
  updateZombieVertical(zombie, dtSeconds, isBlocked);
}

// ===== 5. 공개 함수 =====
/**
 * 처음 ZOMBIE_COUNT 마리를 만든다. 땅을 못 찾은 만큼은 updateZombies 가 나중에 채운다.
 */
export function initZombies() {
  for (let i = 0; i < CONFIG.ZOMBIE_COUNT; i++) spawnZombie();
}

/**
 * 모든 좀비를 치우고 새로 만든다. (재시작 때 사용)
 */
export function resetZombies() {
  // 순회 중 배열이 바뀌지 않도록 복사본으로 돈다
  for (const zombie of [...state.zombies]) removeZombie(zombie);
  initZombies();
}

/**
 * 좀비를 한 프레임만큼 갱신한다. 멀어지거나 추락한 좀비는 치우고 부족한 수는 한 프레임에 한 마리씩 채운다.
 *
 * @param {number} dtSeconds - 프레임 간격(초)
 */
export function updateZombies(dtSeconds) {
  // 순회 중 removeZombie 가 배열을 바꾸므로 복사본으로 돈다
  for (const zombie of [...state.zombies]) {
    const position = zombie.group.position;
    const distanceToPlayer = Math.hypot(camera.position.x - position.x, camera.position.z - position.z);
    // 너무 멀거나 세계 밖으로 떨어졌으면 치운다 (아래에서 가까운 곳에 다시 만든다)
    if (distanceToPlayer > CONFIG.ZOMBIE_DESPAWN_DISTANCE || position.y < CONFIG.FALL_RESET_Y) {
      removeZombie(zombie);
      continue;
    }
    // 발밑 청크가 아직 없으면 땅이 없어 떨어지므로 이번 프레임은 제자리에 둔다
    const { cx, cz } = getChunkCoords(Math.round(position.x), Math.round(position.z));
    if (!state.chunks.has(getChunkKey(cx, cz))) continue;
    updateZombie(zombie, dtSeconds);
  }
  // PERF: 한 프레임에 한 마리만 채워 지형 훑기 비용이 몰리지 않게 한다
  if (state.zombies.length < CONFIG.ZOMBIE_COUNT) spawnZombie();
}
