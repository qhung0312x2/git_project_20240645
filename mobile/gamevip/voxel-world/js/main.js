/**
 * main.js
 * [NEW] 역할: 프로그램의 시작점. 화면 준비, 노이즈 지형 생성, 블록 설치·파괴, 플레이어 물리, 메인 루프를 담당한다.
 * 사용처: index.html 에서 <script src="js/main.js"> 로 불러온다.
 * 의존: Three.js(r128)가 이 파일보다 먼저 불러와져 있어야 한다 (THREE 변수 사용).
 */

// ===== 1. 설정 (값은 여기서만 바꾼다) =====
// 숫자를 코드 곳곳에 적지 않고 이름을 붙여 한곳에 모은다
const CONFIG = {
  SKY_COLOR: 0x87ceeb,        // 하늘색 (밝은 파랑)
  TERRAIN_SIZE: 64,           // 지형 한 변의 블록 수. 클수록 넓지만 느려짐
  MAX_TERRAIN_HEIGHT: 24,     // 지형 최대 높이(블록 수). 가장 높은 산꼭대기
  NOISE_SEED: 1234,           // 같은 숫자면 항상 같은 지형이 나온다. 바꾸면 다른 지형
  NOISE_SCALE: 0.04,          // 작을수록 완만하고 넓은 언덕, 클수록 잘고 가파른 지형
  NOISE_DETAIL_SCALE: 0.1,    // 큰 언덕 위에 얹는 작은 울퉁불퉁함의 크기
  NOISE_DETAIL_WEIGHT: 0.3,   // 작은 울퉁불퉁함의 비중 (0이면 매끈, 1이면 큰 언덕과 같은 세기)
  BLOCK_LIGHTNESS_LOW: 0.25,  // 가장 낮은 블록의 밝기 (0~1). 높이 차이가 눈에 보이게 하려는 값
  BLOCK_LIGHTNESS_HIGH: 0.5,  // 가장 높은 블록의 밝기 (0~1)
  BLOCK_HUE: 0.33,            // 블록 색조 (0.33 = 초록)
  BLOCK_SATURATION: 0.5,      // 블록 채도 (0~1)
  AMBIENT_LIGHT_INTENSITY: 0.6, // 모든 면을 고르게 비추는 빛의 세기
  SUN_LIGHT_INTENSITY: 0.8,   // 한 방향에서 오는 햇빛의 세기. 면마다 밝기가 달라 입체감이 생긴다
  CAMERA_FOV_DEG: 75,         // 시야각(도). 클수록 넓게 보임
  CAMERA_NEAR: 0.1,           // 이보다 가까운 것은 그리지 않음
  CAMERA_FAR: 500,            // 이보다 먼 것은 그리지 않음 (지형 대각선보다 길게)
  EYE_HEIGHT: 1.6,            // 땅에서 눈(카메라)까지 높이 (블록 단위)
  MOUSE_SENSITIVITY: 0.002,   // 마우스 1픽셀당 회전량(라디안). 크면 시야가 빨리 돈다
  MAX_PITCH_RAD: Math.PI / 2 - 0.01, // 위아래 회전 한계. 90도에 닿으면 화면이 뒤집히므로 살짝 못 미치게
  PLAYER_SPEED: 5,            // 플레이어가 초당 이동하는 블록 수
  MAX_FRAME_SECONDS: 0.05,    // 끊김으로 이동 거리가 커지지 않도록 한 프레임의 최대 시간
  GRAVITY: 20,                // [NEW] 낙하를 만들고 점프를 멈추게 하는 초당 중력 가속도
  JUMP_POWER: 8,               // [NEW] 중력 20에서 약 1.6블록 높이까지 오르도록 맞춘 초기 속도
  PLAYER_HALF_WIDTH: 0.3,      // [NEW] 한 블록보다 좁은 충돌 폭으로 좁은 틈을 지나게 한다
  PLAYER_HEIGHT: 1.8,          // [NEW] 눈높이보다 약간 높은 머리까지 막아 블록을 통과하지 않게 한다
  MAX_FALL_SPEED: 15,          // [NEW] 최대 낙하 속도를 제한해 한 프레임에 바닥을 통과하지 않게 한다
  COLLISION_EPSILON: 0.001,    // [NEW] 경계 오차를 줄여 블록 표면에 정확히 설 수 있게 한다
  SPAWN_HEIGHT_ABOVE_GROUND: 8, // [NEW] 시작 지점에서 낙하를 볼 수 있도록 지면보다 높게 둔다
  FALL_RESET_Y: -20,           // [NEW] 이 높이 아래로 떨어지면 플레이어를 시작 위치로 되돌린다
  REACH_DISTANCE: 5,          // 블록을 조준해서 부수거나 놓을 수 있는 최대 거리(블록 단위)
  PLACED_BLOCK_TYPE: 'grass', // 우클릭으로 놓는 블록 종류. Part 7(인벤토리)에서 선택 가능해진다
  MOUSE_BUTTON_BREAK: 0,      // 블록을 부수는 마우스 버튼 번호 (0 = 왼쪽)
  MOUSE_BUTTON_PLACE: 2,      // 블록을 놓는 마우스 버튼 번호 (2 = 오른쪽)
};

// ===== 2. 화면 요소 찾기 =====
// 이름은 index.html 의 id 와 철자가 같아야 한다 (다르면 null 오류)
const gameCanvas = document.getElementById('game-canvas');
const startScreen = document.getElementById('start-screen');
const crosshair = document.getElementById('crosshair'); // 화면 가운데 조준점

// ===== 3. 상태 =====
// 바뀌는 값은 state 한곳에 모은다
const state = {
  yawRad: 0,   // 좌우 회전 각도(라디안)
  pitchRad: 0, // 위아래 회전 각도(라디안)
  pressedKeys: new Set(), // 현재 누르고 있는 키의 event.code
  previousFrameTimeMs: null, // 프레임 간격을 계산하기 위한 이전 시각
  velocityY: 0, // [NEW] 중력과 점프에 사용하는 세로 속도
  isOnGround: false, // [NEW] 바닥에 닿아 다음 점프가 가능한지 나타낸다
  terrainBlocks: new Map(),  // 지금 존재하는 모든 블록. 키 "x,y,z" → 블록 종류
  terrainMesh: null,         // 화면에 그려지는 InstancedMesh (블록이 바뀌면 새로 만든다)
  exposedPositions: [],      // terrainMesh 의 n번째 칸이 어느 블록인지 알려 주는 좌표 목록
};

// ===== 4. Three.js 기본 준비 =====
// scene: 모든 물체를 담는 무대
const scene = new THREE.Scene();
// 배경색을 하늘색으로 하면 "파란 하늘"이 된다
scene.background = new THREE.Color(CONFIG.SKY_COLOR);

// camera: 플레이어의 눈
const camera = new THREE.PerspectiveCamera(
  CONFIG.CAMERA_FOV_DEG,
  window.innerWidth / window.innerHeight, // 가로세로 비율
  CONFIG.CAMERA_NEAR,
  CONFIG.CAMERA_FAR
);
camera.position.set(0, CONFIG.EYE_HEIGHT, 0); // 임시 위치. 지형이 만들어진 뒤 placeCameraOnTerrain 이 다시 맞춘다
// NOTE: 'YXZ' 순서여야 좌우(yaw)를 돌린 뒤 위아래(pitch)가 자연스럽다. 바꾸면 시야가 기울어진다
camera.rotation.order = 'YXZ';

// renderer: scene 을 canvas 에 그려 주는 도구
const renderer = new THREE.WebGLRenderer({ canvas: gameCanvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

// ===== 5. 심플렉스 노이즈 (산과 계곡의 재료) =====
// 노이즈: 서로 이웃한 위치끼리는 값이 비슷하게 변하는 "부드러운 난수".
// 그냥 난수를 쓰면 땅이 가시밭처럼 들쭉날쭉하지만, 노이즈를 쓰면 완만한 언덕이 된다.

/**
 * 시드(seed)가 같으면 항상 같은 순서의 숫자를 돌려주는 난수 생성기를 만든다.
 * (Math.random 은 시드를 정할 수 없어서 지형이 매번 달라지므로 쓰지 않는다)
 *
 * @param {number} seed - 시작 숫자
 * @returns {function(): number} 호출할 때마다 0 이상 1 미만의 숫자를 돌려주는 함수
 */
function createSeededRandom(seed) {
  let value = seed;
  return function getNextRandom() {
    // mulberry32 알고리즘: 숫자를 섞는 짧은 공식. 외울 필요는 없다
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 2차원 심플렉스 노이즈 함수를 만든다.
 *
 * @param {number} seed - 지형 모양을 정하는 숫자
 * @returns {function(number, number): number} (x, z) 를 넣으면 -1 ~ 1 사이 값을 돌려주는 함수
 */
function createSimplexNoise2D(seed) {
  const getRandom = createSeededRandom(seed);

  // 0~255 숫자를 섞어 놓은 표. 위치마다 "어느 방향 기울기를 쓸지" 정하는 데 쓴다
  const shuffled = [];
  for (let i = 0; i < 256; i++) shuffled.push(i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(getRandom() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  // 표를 두 번 이어 붙여 두면 인덱스가 256을 넘어도 안전하다
  const permutation = new Uint8Array(512);
  for (let i = 0; i < 512; i++) permutation[i] = shuffled[i & 255];

  // 기울기 방향 8가지 (상하좌우 + 대각선)
  const gradients = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

  // 2차원 좌표를 삼각형 격자로 바꾸는 상수 (심플렉스 노이즈 공식에서 정해진 값)
  const SKEW = 0.5 * (Math.sqrt(3) - 1);
  const UNSKEW = (3 - Math.sqrt(3)) / 6;

  /**
   * 격자 꼭짓점 하나가 현재 위치에 주는 영향을 계산한다. 꼭짓점에서 멀수록 영향이 0에 가까워진다.
   */
  function getCornerContribution(gradientIndex, offsetX, offsetZ) {
    const falloff = 0.5 - offsetX * offsetX - offsetZ * offsetZ;
    if (falloff < 0) return 0; // 너무 멀면 영향 없음
    const gradient = gradients[gradientIndex];
    const falloffSquared = falloff * falloff;
    return falloffSquared * falloffSquared * (gradient[0] * offsetX + gradient[1] * offsetZ);
  }

  return function getNoise(x, z) {
    // 1) 현재 위치가 속한 삼각형 격자 칸을 찾는다
    const skewAmount = (x + z) * SKEW;
    const cellX = Math.floor(x + skewAmount);
    const cellZ = Math.floor(z + skewAmount);
    const unskewAmount = (cellX + cellZ) * UNSKEW;

    // 2) 칸의 첫 꼭짓점에서 현재 위치까지의 거리
    const offsetX0 = x - (cellX - unskewAmount);
    const offsetZ0 = z - (cellZ - unskewAmount);

    // 3) 칸 안에서 위쪽/아래쪽 삼각형 중 어디인지에 따라 두 번째 꼭짓점이 달라진다
    const stepX = offsetX0 > offsetZ0 ? 1 : 0;
    const stepZ = offsetX0 > offsetZ0 ? 0 : 1;

    // 4) 나머지 두 꼭짓점에서 현재 위치까지의 거리
    const offsetX1 = offsetX0 - stepX + UNSKEW;
    const offsetZ1 = offsetZ0 - stepZ + UNSKEW;
    const offsetX2 = offsetX0 - 1 + 2 * UNSKEW;
    const offsetZ2 = offsetZ0 - 1 + 2 * UNSKEW;

    // 5) 꼭짓점마다 기울기 방향을 표에서 골라 영향을 합친다
    const tableX = cellX & 255;
    const tableZ = cellZ & 255;
    const gradientIndex0 = permutation[tableX + permutation[tableZ]] % 8;
    const gradientIndex1 = permutation[tableX + stepX + permutation[tableZ + stepZ]] % 8;
    const gradientIndex2 = permutation[tableX + 1 + permutation[tableZ + 1]] % 8;

    const total =
      getCornerContribution(gradientIndex0, offsetX0, offsetZ0) +
      getCornerContribution(gradientIndex1, offsetX1, offsetZ1) +
      getCornerContribution(gradientIndex2, offsetX2, offsetZ2);

    // 70 은 결과가 대략 -1 ~ 1 이 되도록 맞추는 값
    return 70 * total;
  };
}

// 프로그램 시작 때 한 번만 만든다. 시드가 같으므로 새로고침해도 같은 지형이다
const getNoise = createSimplexNoise2D(CONFIG.NOISE_SEED);

// ===== 6. 블록 지형 만들기 =====
// 좌표 약속: 블록 (x, y, z) 의 "중심"이 정수 좌표이고, 한 변 길이는 1이다.
// 그래서 블록 윗면의 높이는 y + 0.5 이다.

// 모든 블록이 같은 모양·재질을 쓰므로 한 번만 만들어 둔다 (mesh 를 새로 만들 때마다 다시 만들지 않는다)
const blockGeometry = new THREE.BoxGeometry(1, 1, 1);
const blockMaterial = new THREE.MeshLambertMaterial();

/**
 * 블록 하나의 좌표를 문자열 키로 바꾼다. (예: 10, 5, -3 → "10,5,-3")
 * 가이드의 약속대로 Map 의 키로 쓴다.
 */
function getBlockKey(x, y, z) {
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
function getTerrainHeight(x, z) {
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
function createTerrainBlocks() {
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
function buildTerrainMesh(blocks) {
  // 0) 이전에 만든 mesh 가 있으면 먼저 치운다. 안 치우면 겹쳐 그려지고 메모리도 샌다
  removeTerrainMesh();

  // 1) 드러난 블록의 좌표만 모은다
  const exposedPositions = [];
  for (const key of blocks.keys()) {
    const [x, y, z] = key.split(',').map(Number);
    if (isBlockExposed(blocks, x, y, z)) exposedPositions.push({ x, y, z });
  }

  // 2) 모양과 재질은 맨 위에서 한 번만 만든 것을 계속 쓴다. 색은 블록마다 따로 준다
  const terrainMesh = new THREE.InstancedMesh(blockGeometry, blockMaterial, exposedPositions.length);

  // 3) 블록마다 위치와 색을 정해 넣는다
  const placeholder = new THREE.Object3D(); // 위치 계산용 빈 물체
  const blockColor = new THREE.Color();
  exposedPositions.forEach(({ x, y, z }, index) => {
    placeholder.position.set(x, y, z);
    placeholder.updateMatrix();
    terrainMesh.setMatrixAt(index, placeholder.matrix);

    // 높을수록 밝게 칠해서 산과 계곡이 한눈에 구분되게 한다
    const heightRatio = y / (CONFIG.MAX_TERRAIN_HEIGHT - 1);
    const lightness =
      CONFIG.BLOCK_LIGHTNESS_LOW + (CONFIG.BLOCK_LIGHTNESS_HIGH - CONFIG.BLOCK_LIGHTNESS_LOW) * heightRatio;
    blockColor.setHSL(CONFIG.BLOCK_HUE, CONFIG.BLOCK_SATURATION, lightness);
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

/**
 * 조명을 scene 에 넣는다. MeshLambertMaterial 은 빛이 없으면 새까맣게 보인다.
 */
function createLights() {
  // 환경광: 모든 면을 똑같이 밝힌다 (그림자 쪽도 완전히 검지 않게)
  scene.add(new THREE.AmbientLight(0xffffff, CONFIG.AMBIENT_LIGHT_INTENSITY));
  // 햇빛: 한 방향에서 비춘다. 면마다 밝기가 달라져 입체감이 생긴다
  const sunLight = new THREE.DirectionalLight(0xffffff, CONFIG.SUN_LIGHT_INTENSITY);
  sunLight.position.set(1, 2, 0.5);
  scene.add(sunLight);
}

/**
 * [NEW] 카메라를 지형 가운데(0, 0) 위, 지면보다 높게 놓아 중력으로 떨어지게 한다.
 */
function placeCameraOnTerrain() {
  const topBlockY = getTerrainHeight(0, 0) - 1;
  // 맨 위 블록의 윗면 = 중심 y + 0.5. 거기에 눈높이를 더한다
  // [NEW] 시작 높이를 더해 게임을 시작할 때 낙하가 보이게 한다
  camera.position.set(0, topBlockY + 0.5 + CONFIG.EYE_HEIGHT + CONFIG.SPAWN_HEIGHT_ABOVE_GROUND, 0);
}

/**
 * [NEW] 플레이어를 공통 시작 위치로 되돌리고 세로 운동을 초기화한다.
 */
function resetPlayerPosition() {
  // [NEW] 재시작과 낙하 초기화가 같은 위치 계산을 사용하게 한다
  placeCameraOnTerrain();
  // [NEW] 이전 낙하 속도와 접지 상태가 새 위치에 영향을 주지 않게 한다
  state.velocityY = 0;
  state.isOnGround = false;
}

/**
 * [NEW] 실수 좌표가 속한 블록 칸에 단단한 블록이 있는지 확인한다.
 */
function isSolidBlockAt(x, y, z) {
  // [NEW] 블록 중심이 정수 좌표이므로 가장 가까운 칸을 Map 에서 찾는다
  return state.terrainBlocks.has(getBlockKey(Math.round(x), Math.round(y), Math.round(z)));
}

/**
 * [NEW] 플레이어의 충돌 상자와 겹치는 단단한 블록이 있는지 확인한다.
 */
function doesPlayerBoxCollide(centerX, feetY, centerZ) {
  // [NEW] 경계에서 미세하게 겹치는 오차를 줄여 정확히 선 상태를 허용한다
  const minX = centerX - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxX = centerX + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const minY = feetY + CONFIG.COLLISION_EPSILON;
  const maxY = feetY + CONFIG.PLAYER_HEIGHT - CONFIG.COLLISION_EPSILON;
  const minZ = centerZ - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxZ = centerZ + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;

  // [NEW] 반올림한 경계 칸을 모두 살펴 어떤 축의 블록도 놓치지 않는다
  for (let x = Math.round(minX); x <= Math.round(maxX); x++) {
    for (let y = Math.round(minY); y <= Math.round(maxY); y++) {
      for (let z = Math.round(minZ); z <= Math.round(maxZ); z++) {
        // [NEW] 한 칸이라도 블록이면 플레이어 상자와 충돌한 것이다
        if (isSolidBlockAt(x, y, z)) return true;
      }
    }
  }
  // [NEW] 검사한 모든 칸이 비어 있으면 이동할 수 있다
  return false;
}

/**
 * [NEW] 낙하 중 충돌한 블록의 윗면에 맞춰 발 높이를 계산한다.
 */
function getLandingFeetY(centerX, feetY, centerZ, previousFeetY) {
  // [NEW] 발이 지나간 수직 구간과 플레이어 폭 안의 블록만 확인한다
  const minX = centerX - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxX = centerX + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const minZ = centerZ - CONFIG.PLAYER_HALF_WIDTH + CONFIG.COLLISION_EPSILON;
  const maxZ = centerZ + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  let landingFeetY = null;
  // [NEW] 가장 높은 윗면을 골라 발이 블록 속으로 들어가지 않게 한다
  for (let x = Math.round(minX); x <= Math.round(maxX); x++) {
    for (let y = Math.round(feetY); y <= Math.round(previousFeetY); y++) {
      for (let z = Math.round(minZ); z <= Math.round(maxZ); z++) {
        // [NEW] 낙하 중 실제로 통과한 블록의 윗면만 착지 후보로 삼는다
        if (isSolidBlockAt(x, y, z) && y + 0.5 >= feetY && y + 0.5 <= previousFeetY) {
          landingFeetY = landingFeetY === null ? y + 0.5 : Math.max(landingFeetY, y + 0.5);
        }
      }
    }
  }
  // [NEW] 충돌한 블록이 있다면 정확한 윗면 높이를 반환한다
  return landingFeetY;
}

// ===== 7. 블록 조준·파괴·설치 =====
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
  const hits = raycaster.intersectObject(state.terrainMesh);
  if (hits.length === 0) return null;

  const closestHit = hits[0];
  // instanceId 는 "InstancedMesh 의 몇 번째 칸에 맞았나". 그 칸이 어느 블록인지는 목록에서 찾는다
  const position = state.exposedPositions[closestHit.instanceId];
  const faceNormal = closestHit.face.normal;
  return {
    x: position.x,
    y: position.y,
    z: position.z,
    // NOTE: 부동소수점 오차(0.9999...)를 없애려고 반올림한다. 블록은 회전하지 않으므로 방향이 그대로 쓰인다
    normal: { x: Math.round(faceNormal.x), y: Math.round(faceNormal.y), z: Math.round(faceNormal.z) },
  };
}

/**
 * 블록 데이터가 바뀐 뒤 화면을 다시 그릴 준비를 한다. (mesh 를 새로 만든다)
 * PERF: 지금은 전체를 다시 만든다. 블록이 약 8천 개라 충분히 빠르다. 청크를 쓰는 Part 6 에서 바뀐 청크만 다시 만들도록 개선한다.
 */
function rebuildTerrainMesh() {
  buildTerrainMesh(state.terrainBlocks);
}

/**
 * 조준한 블록을 부순다.
 *
 * @param {{x:number, y:number, z:number}} target - 부술 블록 좌표
 */
function breakBlock(target) {
  state.terrainBlocks.delete(getBlockKey(target.x, target.y, target.z));
  rebuildTerrainMesh();
}

/**
 * 해당 칸이 플레이어 몸과 겹치는지 확인한다. 겹치는 곳에 블록을 놓으면 플레이어가 블록 속에 갇힌다.
 * 플레이어 몸은 이동 충돌(doesPlayerBoxCollide)과 같은 상자로 본다: 가로·세로 폭 2 * PLAYER_HALF_WIDTH, 높이 PLAYER_HEIGHT.
 * 발 높이 = 카메라 높이 - 눈높이.
 *
 * @returns {boolean} 겹치면 true
 */
function isCellOverlappingPlayer(x, y, z) {
  // [NEW] 칸(중심 x, 한 변 1)과 플레이어 상자가 겹치려면, 중심 사이 거리가 (칸 반폭 0.5 + 플레이어 반폭) 보다 작아야 한다
  // [NEW] COLLISION_EPSILON 을 빼서, 이동 충돌과 똑같이 "딱 붙어 선 것"은 겹침으로 보지 않는다
  const reachX = 0.5 + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const reachZ = 0.5 + CONFIG.PLAYER_HALF_WIDTH - CONFIG.COLLISION_EPSILON;
  const overlapsX = Math.abs(camera.position.x - x) < reachX;
  const overlapsZ = Math.abs(camera.position.z - z) < reachZ;
  if (!overlapsX || !overlapsZ) return false;

  const feetY = camera.position.y - CONFIG.EYE_HEIGHT;
  const headY = feetY + CONFIG.PLAYER_HEIGHT;
  // [NEW] 블록이 차지하는 높이 범위(y - 0.5 ~ y + 0.5)가 발~머리 범위와 겹치는가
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

  state.terrainBlocks.set(getBlockKey(newX, newY, newZ), CONFIG.PLACED_BLOCK_TYPE);
  rebuildTerrainMesh();
}

/**
 * 마우스 버튼을 눌렀을 때 왼쪽이면 블록을 부수고 오른쪽이면 블록을 놓는다.
 * 포인터 락이 걸려 있을 때만 동작한다. (게임을 시작하려고 누른 첫 클릭은 무시된다)
 *
 * @param {MouseEvent} event - event.button: 0 왼쪽, 1 가운데, 2 오른쪽
 */
function handleMouseDown(event) {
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
function handleContextMenu(event) {
  event.preventDefault();
}

// ===== 8. 마우스로 시야 돌리기 =====
/**
 * 저장된 yawRad / pitchRad 값을 카메라에 적용한다.
 */
function updateCameraRotation() {
  camera.rotation.y = state.yawRad;
  camera.rotation.x = state.pitchRad;
}

/**
 * 마우스가 움직일 때 시야 각도를 바꾼다.
 * 포인터 락이 걸려 있을 때만 동작한다.
 *
 * @param {MouseEvent} event - movementX/Y 는 직전 이벤트 이후 마우스가 움직인 픽셀 수
 */
function handleMouseMove(event) {
  // 락이 풀린 상태(게임 시작 전)에는 시야를 돌리지 않는다 (early return)
  if (document.pointerLockElement !== gameCanvas) return;

  // 마우스를 오른쪽으로 움직이면 오른쪽을 봐야 하는데, 카메라 y 회전은 반시계가 +이므로 빼 준다
  state.yawRad -= event.movementX * CONFIG.MOUSE_SENSITIVITY;
  // 마우스를 위로 올리면(movementY 음수) 위를 봐야 하므로 마찬가지로 뺀다
  state.pitchRad -= event.movementY * CONFIG.MOUSE_SENSITIVITY;

  // 위아래는 한계 안으로 자른다 (고개를 뒤로 꺾지 못하게)
  state.pitchRad = Math.max(-CONFIG.MAX_PITCH_RAD, Math.min(CONFIG.MAX_PITCH_RAD, state.pitchRad));
  updateCameraRotation();
}

/**
 * 화면을 클릭하면 마우스를 게임에 고정(포인터 락)해 게임을 시작한다.
 */
function handleStartClick() {
  // 마우스 커서를 숨기고 무한히 움직일 수 있게 하는 브라우저 기능
  const result = gameCanvas.requestPointerLock();
  // NOTE: 최신 브라우저는 Promise 를 돌려준다. 실패해도 게임이 멈추지 않게 경고만 남긴다
  if (result && typeof result.catch === 'function') {
    result.catch((error) => {
      console.warn('마우스 고정에 실패했습니다. 다시 클릭해 보세요:', error);
    });
  }
}

/**
 * 포인터 락이 걸리거나 풀릴 때 시작 안내 화면을 보이거나 숨긴다.
 * Esc 를 눌러 락이 풀리면 안내 화면이 다시 나온다.
 */
function handlePointerLockChange() {
  const isLocked = document.pointerLockElement === gameCanvas;
  // toggle 의 두 번째 값이 true 면 클래스를 붙이고 false 면 뗀다
  startScreen.classList.toggle('is-hidden', isLocked);
  // 조준점은 반대로, 게임 중에만 보인다
  crosshair.classList.toggle('is-hidden', !isLocked);
  // 락이 풀리면 키 입력을 비워 Esc 이후에도 이동 키가 눌린 채 남지 않게 한다
  if (!isLocked) state.pressedKeys.clear();
}

/**
 * 포인터 락 자체가 실패했을 때 개발자용 로그를 남긴다.
 */
function handlePointerLockError() {
  console.warn('포인터 락 오류: 브라우저가 마우스 고정을 거부했습니다.');
}

// [NEW] ===== 9. 키보드 입력과 플레이어 물리 =====
// 키 상태를 기록하고, 매 프레임 그 상태로 이동과 물리를 계산한다.
/**
 * [NEW] 포인터 락 중에 누른 키를 저장해 다음 프레임의 플레이어 이동에 사용한다.
 *
 * @param {KeyboardEvent} event - 브라우저가 전달한 키 입력 정보
 */
function handleKeyDown(event) {
  // [NEW] 포인터 락 중에만 게임 조작 키를 받아들인다
  if (document.pointerLockElement !== gameCanvas) return;
  // [NEW] event.code 는 키보드 배열과 관계없이 물리 키를 식별한다
  state.pressedKeys.add(event.code);
  // [NEW] 스페이스바가 페이지를 스크롤하지 않게 막는다
  if (event.code === 'Space') event.preventDefault();
}

/**
 * 키를 놓았을 때 저장한 입력 상태를 해제한다.
 *
 * @param {KeyboardEvent} event - 브라우저가 전달한 키 입력 정보
 */
function handleKeyUp(event) {
  // 해제된 키만 지워 다른 누른 키의 상태는 유지한다
  state.pressedKeys.delete(event.code);
}

/**
 * 창이 포커스를 잃으면 모든 키 상태를 비워 키가 고착되지 않게 한다.
 */
function handleWindowBlur() {
  // blur 중에는 keyup 이벤트가 오지 않을 수 있으므로 전체를 초기화한다
  state.pressedKeys.clear();
}

/**
 * [NEW] 잠긴 동안의 수평 이동 방향과 점프 입력을 계산한다.
 *
 * @returns {{moveX:number, moveZ:number, isJumpPressed:boolean}} 정규화된 입력 방향과 점프 상태
 */
function getPlayerMovementInput() {
  // [NEW] 포인터 락이 없으면 WASD와 점프 입력을 모두 무시한다
  if (document.pointerLockElement !== gameCanvas) {
    return { moveX: 0, moveZ: 0, isJumpPressed: false };
  }
  // [NEW] 앞뒤와 좌우 입력을 각각 -1, 0, 1 로 나타낸다
  const forwardInput = Number(state.pressedKeys.has('KeyW')) - Number(state.pressedKeys.has('KeyS'));
  const strafeInput = Number(state.pressedKeys.has('KeyD')) - Number(state.pressedKeys.has('KeyA'));

  // [NEW] yaw 만 사용해 수평면의 전방·우측 방향을 구한다 (pitch 는 이동에 반영하지 않는다)
  const forwardX = -Math.sin(state.yawRad);
  const forwardZ = -Math.cos(state.yawRad);
  const rightX = Math.cos(state.yawRad);
  const rightZ = -Math.sin(state.yawRad);

  // [NEW] 두 입력 방향을 합쳐 대각선 이동 벡터를 만든다
  let moveX = forwardX * forwardInput + rightX * strafeInput;
  let moveZ = forwardZ * forwardInput + rightZ * strafeInput;
  // [NEW] 대각선도 같은 속도가 되도록 길이 1 로 맞춘다
  const moveLength = Math.hypot(moveX, moveZ);
  if (moveLength > 0) {
    // [NEW] 1 보다 긴 벡터만 줄여 한 방향 이동 속도는 그대로 둔다
    moveX /= moveLength;
    moveZ /= moveLength;
  }

  // [NEW] 점프 입력도 포인터 락이 있을 때만 읽는다
  const isJumpPressed = state.pressedKeys.has('Space');
  // [NEW] 두 수평 축을 따로 처리할 수 있도록 입력 값을 돌려준다
  return { moveX, moveZ, isJumpPressed };
}

/**
 * [NEW] 한 축만 이동해 충돌하면 그 축의 이동만 되돌린다.
 */
function movePlayerAlongAxis(axis, movement, feetY) {
  // [NEW] 입력이 없는 축은 건드리지 않아 불필요한 충돌 검사를 피한다
  if (movement === 0) return;
  // [NEW] 현재 축 위치를 저장해 충돌 시 해당 축만 되돌린다
  const previousPosition = camera.position[axis];
  // [NEW] 한 축만 이동하므로 다른 축 방향으로 벽을 따라 미끄러질 수 있다
  camera.position[axis] += movement;
  // [NEW] 몸 상자가 블록과 겹치면 방금 이동한 축만 원래대로 복구한다
  if (doesPlayerBoxCollide(camera.position.x, feetY, camera.position.z)) {
    camera.position[axis] = previousPosition;
  }
}

/**
 * [NEW] 중력과 점프를 적용하고 수직 충돌을 처리한다.
 */
function updatePlayerVertical(dtSeconds, isJumpPressed) {
  // [NEW] 점프는 포인터 락 중 지면에 있을 때만 시작한다
  if (isJumpPressed && state.isOnGround) state.velocityY = CONFIG.JUMP_POWER;
  // [NEW] 중력은 포인터 락 여부와 관계없이 항상 적용한다
  state.velocityY -= CONFIG.GRAVITY * dtSeconds;
  // [NEW] 최대 낙하 속도를 제한해 한 프레임에 바닥을 통과하지 않게 한다
  state.velocityY = Math.max(state.velocityY, -CONFIG.MAX_FALL_SPEED);

  // [NEW] 카메라 높이에서 눈높이를 빼 발 위치를 구한다
  const previousFeetY = camera.position.y - CONFIG.EYE_HEIGHT;
  // [NEW] 세로 속도와 프레임 시간을 곱해 다음 위치를 시험한다
  const nextFeetY = previousFeetY + state.velocityY * dtSeconds;
  // [NEW] 다음 위치에서 충돌하지 않으면 계산한 발 높이를 적용한다
  if (!doesPlayerBoxCollide(camera.position.x, nextFeetY, camera.position.z)) {
    camera.position.y = nextFeetY + CONFIG.EYE_HEIGHT;
    state.isOnGround = false;
    return;
  }

  // [NEW] 충돌했으므로 수직 이동은 취소하고 방향에 따라 착지나 머리 충돌을 처리한다
  if (state.velocityY < 0) {
    // [NEW] 낙하 중이면 블록 윗면에 발을 정확히 맞춘다
    const landingFeetY = getLandingFeetY(camera.position.x, nextFeetY, camera.position.z, previousFeetY);
    if (landingFeetY !== null) camera.position.y = landingFeetY + CONFIG.EYE_HEIGHT;
    state.isOnGround = true;
  } else {
    // [NEW] 상승 중 머리가 블록에 닿으면 위쪽 이동을 멈춘다
    state.isOnGround = false;
  }
  // [NEW] 착지와 머리 충돌 모두 다음 프레임의 세로 속도를 초기화한다
  state.velocityY = 0;
}

/**
 * [NEW] 수평 이동과 세로 물리를 한 프레임만큼 갱신한다.
 */
function updatePlayer(dtSeconds) {
  // [NEW] 입력은 락 상태에 따라 0 또는 현재 키 방향이 된다
  const movementInput = getPlayerMovementInput();
  // [NEW] 매 프레임 현재 발 높이를 계산해 수평 충돌 상자에 사용한다
  const feetY = camera.position.y - CONFIG.EYE_HEIGHT;
  // [NEW] X축부터 검사해 충돌하면 X만 되돌린다
  movePlayerAlongAxis('x', movementInput.moveX * CONFIG.PLAYER_SPEED * dtSeconds, feetY);
  // [NEW] Z축을 별도로 검사해 벽을 따라 이동할 수 있게 한다
  movePlayerAlongAxis('z', movementInput.moveZ * CONFIG.PLAYER_SPEED * dtSeconds, feetY);
  // [NEW] 중력과 점프는 입력 잠금과 관계없이 매 프레임 적용한다
  updatePlayerVertical(dtSeconds, movementInput.isJumpPressed);
  // [NEW] 세계 아래로 떨어지면 공통 시작 위치로 되돌린다
  if (camera.position.y - CONFIG.EYE_HEIGHT < CONFIG.FALL_RESET_Y) resetPlayerPosition();
}

// ===== 10. 창 크기 바뀔 때 =====
/**
 * 창 크기에 맞춰 카메라 비율과 그림 크기를 다시 맞춘다.
 */
function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  // NOTE: aspect 를 바꾼 뒤에는 반드시 호출해야 화면이 찌그러지지 않는다
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ===== 11. 메인 루프 (입력 → 갱신 → 그리기) =====
/**
 * 매 프레임 실행되는 게임 루프.
 * [NEW] 입력 상태를 갱신하고 플레이어 물리를 적용한 뒤 화면을 그린다.
 */
function runGameLoop() {
  // 브라우저에게 다음 프레임에 이 함수를 다시 불러 달라고 예약한다
  requestAnimationFrame(runGameLoop);
  // performance.now() 의 단조 시각으로 프레임 사이의 시간을 잰다
  const currentFrameTimeMs = performance.now();
  // 첫 프레임은 0 초로 시작하고 이후에는 밀리초를 초로 바꾼다
  const rawDeltaSeconds =
    state.previousFrameTimeMs === null ? 0 : (currentFrameTimeMs - state.previousFrameTimeMs) / 1000;
  // 다음 프레임에서 사용할 기준 시각을 저장한다
  state.previousFrameTimeMs = currentFrameTimeMs;
  // 긴 멈춤 뒤 순간이동하지 않도록 프레임 시간을 제한한다
  const dtSeconds = Math.min(rawDeltaSeconds, CONFIG.MAX_FRAME_SECONDS);
  // [NEW] WASD와 수직 물리를 적용한 뒤 그리기 단계로 넘어간다
  updatePlayer(dtSeconds);
  renderer.render(scene, camera);
}

// ===== 12. 시작 =====
/**
 * 게임을 처음 준비하고 이벤트를 연결한 뒤 루프를 시작한다.
 */
function initGame() {
  // 지형 생성: 데이터(Map)를 먼저 만들고, 그 데이터로 화면용 물체를 만든다
  // 블록 데이터는 state 에 둔다. 부수고 놓을 때마다 이 Map 이 바뀐다
  state.terrainBlocks = createTerrainBlocks();
  buildTerrainMesh(state.terrainBlocks);
  createLights();
  placeCameraOnTerrain();
  updateCameraRotation();

  // 안내 화면을 클릭하면 시작 (안내 화면이 캔버스를 덮고 있으므로 여기에 연결)
  startScreen.addEventListener('click', handleStartClick);
  document.addEventListener('mousemove', handleMouseMove);
  // 키 입력은 이벤트에서 기록하고 매 프레임 이동에 반영한다
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handleKeyUp);
  // 블록 부수기·놓기, 그리고 우클릭 메뉴 막기
  document.addEventListener('mousedown', handleMouseDown);
  document.addEventListener('contextmenu', handleContextMenu);
  document.addEventListener('pointerlockchange', handlePointerLockChange);
  document.addEventListener('pointerlockerror', handlePointerLockError);
  window.addEventListener('resize', handleResize);
  // 창 밖으로 포커스가 빠질 때 키가 고착되지 않게 초기화한다
  window.addEventListener('blur', handleWindowBlur);

  runGameLoop();
}

initGame();
