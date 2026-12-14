/**
 * main.js
 * 역할: 프로그램의 시작점. 화면 준비, 노이즈 지형 생성, 마우스 시야 회전, 메인 루프를 담당한다.
 * 사용처: index.html 에서 <script src="main.js"> 로 불러온다.
 * 의존: Three.js(r128)가 이 파일보다 먼저 불러와져 있어야 한다 (THREE 변수 사용).
 */

// ===== 1. 설정 (값은 여기서만 바꾼다) =====
// 숫자를 코드 곳곳에 적지 않고 이름을 붙여 한곳에 모은다
const CONFIG = {
  SKY_COLOR: 0x87ceeb,        // 하늘색 (밝은 파랑)
  TERRAIN_SIZE: 64,           // [NEW] 지형 한 변의 블록 수. 클수록 넓지만 느려짐
  MAX_TERRAIN_HEIGHT: 24,     // [NEW] 지형 최대 높이(블록 수). 가장 높은 산꼭대기
  NOISE_SEED: 1234,           // [NEW] 같은 숫자면 항상 같은 지형이 나온다. 바꾸면 다른 지형
  NOISE_SCALE: 0.04,          // [NEW] 작을수록 완만하고 넓은 언덕, 클수록 잘고 가파른 지형
  NOISE_DETAIL_SCALE: 0.1,    // [NEW] 큰 언덕 위에 얹는 작은 울퉁불퉁함의 크기
  NOISE_DETAIL_WEIGHT: 0.3,   // [NEW] 작은 울퉁불퉁함의 비중 (0이면 매끈, 1이면 큰 언덕과 같은 세기)
  BLOCK_LIGHTNESS_LOW: 0.25,  // [NEW] 가장 낮은 블록의 밝기 (0~1). 높이 차이가 눈에 보이게 하려는 값
  BLOCK_LIGHTNESS_HIGH: 0.5,  // [NEW] 가장 높은 블록의 밝기 (0~1)
  BLOCK_HUE: 0.33,            // [NEW] 블록 색조 (0.33 = 초록)
  BLOCK_SATURATION: 0.5,      // [NEW] 블록 채도 (0~1)
  AMBIENT_LIGHT_INTENSITY: 0.6, // [NEW] 모든 면을 고르게 비추는 빛의 세기
  SUN_LIGHT_INTENSITY: 0.8,   // [NEW] 한 방향에서 오는 햇빛의 세기. 면마다 밝기가 달라 입체감이 생긴다
  CAMERA_FOV_DEG: 75,         // 시야각(도). 클수록 넓게 보임
  CAMERA_NEAR: 0.1,           // 이보다 가까운 것은 그리지 않음
  CAMERA_FAR: 500,            // 이보다 먼 것은 그리지 않음 (지형 대각선보다 길게)
  EYE_HEIGHT: 1.6,            // 땅에서 눈(카메라)까지 높이 (블록 단위)
  MOUSE_SENSITIVITY: 0.002,   // 마우스 1픽셀당 회전량(라디안). 크면 시야가 빨리 돈다
  MAX_PITCH_RAD: Math.PI / 2 - 0.01, // 위아래 회전 한계. 90도에 닿으면 화면이 뒤집히므로 살짝 못 미치게
};

// ===== 2. 화면 요소 찾기 =====
// 이름은 index.html 의 id 와 철자가 같아야 한다 (다르면 null 오류)
const gameCanvas = document.getElementById('game-canvas');
const startScreen = document.getElementById('start-screen');

// ===== 3. 상태 =====
// 바뀌는 값은 state 한곳에 모은다
const state = {
  yawRad: 0,   // 좌우 회전 각도(라디안)
  pitchRad: 0, // 위아래 회전 각도(라디안)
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
// [NEW] 노이즈: 서로 이웃한 위치끼리는 값이 비슷하게 변하는 "부드러운 난수".
// [NEW] 그냥 난수를 쓰면 땅이 가시밭처럼 들쭉날쭉하지만, 노이즈를 쓰면 완만한 언덕이 된다.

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
    // [NEW] mulberry32 알고리즘: 숫자를 섞는 짧은 공식. 외울 필요는 없다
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

  // [NEW] 0~255 숫자를 섞어 놓은 표. 위치마다 "어느 방향 기울기를 쓸지" 정하는 데 쓴다
  const shuffled = [];
  for (let i = 0; i < 256; i++) shuffled.push(i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(getRandom() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  // [NEW] 표를 두 번 이어 붙여 두면 인덱스가 256을 넘어도 안전하다
  const permutation = new Uint8Array(512);
  for (let i = 0; i < 512; i++) permutation[i] = shuffled[i & 255];

  // [NEW] 기울기 방향 8가지 (상하좌우 + 대각선)
  const gradients = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

  // [NEW] 2차원 좌표를 삼각형 격자로 바꾸는 상수 (심플렉스 노이즈 공식에서 정해진 값)
  const SKEW = 0.5 * (Math.sqrt(3) - 1);
  const UNSKEW = (3 - Math.sqrt(3)) / 6;

  /**
   * 격자 꼭짓점 하나가 현재 위치에 주는 영향을 계산한다. 꼭짓점에서 멀수록 영향이 0에 가까워진다.
   */
  function getCornerContribution(gradientIndex, offsetX, offsetZ) {
    const falloff = 0.5 - offsetX * offsetX - offsetZ * offsetZ;
    if (falloff < 0) return 0; // [NEW] 너무 멀면 영향 없음
    const gradient = gradients[gradientIndex];
    const falloffSquared = falloff * falloff;
    return falloffSquared * falloffSquared * (gradient[0] * offsetX + gradient[1] * offsetZ);
  }

  return function getNoise(x, z) {
    // [NEW] 1) 현재 위치가 속한 삼각형 격자 칸을 찾는다
    const skewAmount = (x + z) * SKEW;
    const cellX = Math.floor(x + skewAmount);
    const cellZ = Math.floor(z + skewAmount);
    const unskewAmount = (cellX + cellZ) * UNSKEW;

    // [NEW] 2) 칸의 첫 꼭짓점에서 현재 위치까지의 거리
    const offsetX0 = x - (cellX - unskewAmount);
    const offsetZ0 = z - (cellZ - unskewAmount);

    // [NEW] 3) 칸 안에서 위쪽/아래쪽 삼각형 중 어디인지에 따라 두 번째 꼭짓점이 달라진다
    const stepX = offsetX0 > offsetZ0 ? 1 : 0;
    const stepZ = offsetX0 > offsetZ0 ? 0 : 1;

    // [NEW] 4) 나머지 두 꼭짓점에서 현재 위치까지의 거리
    const offsetX1 = offsetX0 - stepX + UNSKEW;
    const offsetZ1 = offsetZ0 - stepZ + UNSKEW;
    const offsetX2 = offsetX0 - 1 + 2 * UNSKEW;
    const offsetZ2 = offsetZ0 - 1 + 2 * UNSKEW;

    // [NEW] 5) 꼭짓점마다 기울기 방향을 표에서 골라 영향을 합친다
    const tableX = cellX & 255;
    const tableZ = cellZ & 255;
    const gradientIndex0 = permutation[tableX + permutation[tableZ]] % 8;
    const gradientIndex1 = permutation[tableX + stepX + permutation[tableZ + stepZ]] % 8;
    const gradientIndex2 = permutation[tableX + 1 + permutation[tableZ + 1]] % 8;

    const total =
      getCornerContribution(gradientIndex0, offsetX0, offsetZ0) +
      getCornerContribution(gradientIndex1, offsetX1, offsetZ1) +
      getCornerContribution(gradientIndex2, offsetX2, offsetZ2);

    // [NEW] 70 은 결과가 대략 -1 ~ 1 이 되도록 맞추는 값
    return 70 * total;
  };
}

// [NEW] 프로그램 시작 때 한 번만 만든다. 시드가 같으므로 새로고침해도 같은 지형이다
const getNoise = createSimplexNoise2D(CONFIG.NOISE_SEED);

// ===== 6. 블록 지형 만들기 =====
// [NEW] 좌표 약속: 블록 (x, y, z) 의 "중심"이 정수 좌표이고, 한 변 길이는 1이다.
// [NEW] 그래서 블록 윗면의 높이는 y + 0.5 이다.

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
  // [NEW] 큰 언덕 + 작은 울퉁불퉁함을 더한다. 둘 다 -1 ~ 1 이다
  const bigHills = getNoise(x * CONFIG.NOISE_SCALE, z * CONFIG.NOISE_SCALE);
  const smallBumps = getNoise(x * CONFIG.NOISE_DETAIL_SCALE, z * CONFIG.NOISE_DETAIL_SCALE);
  const combined = bigHills + smallBumps * CONFIG.NOISE_DETAIL_WEIGHT;

  // [NEW] 합친 값의 범위(-1.3 ~ 1.3)를 0 ~ 1 로 바꾼다
  const maxCombined = 1 + CONFIG.NOISE_DETAIL_WEIGHT;
  const normalized = (combined / maxCombined + 1) / 2;
  // [NEW] 0 ~ 1 을 1 ~ MAX_TERRAIN_HEIGHT 블록으로 바꾼다 (최소 1: 구멍이 뚫리지 않게)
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
  // [NEW] 지형 중심이 (0, 0) 이 되도록 시작 좌표를 반만큼 뒤로 민다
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
  // [NEW] 위/아래/좌/우/앞/뒤 이웃 여섯 곳
  const neighborOffsets = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const [dx, dy, dz] of neighborOffsets) {
    const neighborY = y + dy;
    // [NEW] 맨 아래(y = 0)의 바닥면은 아무도 볼 수 없으므로 "막혀 있다"고 친다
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
  // [NEW] 1) 드러난 블록의 좌표만 모은다
  const exposedPositions = [];
  for (const key of blocks.keys()) {
    const [x, y, z] = key.split(',').map(Number);
    if (isBlockExposed(blocks, x, y, z)) exposedPositions.push({ x, y, z });
  }

  // [NEW] 2) 한 변이 1인 정육면체 모양 + 빛에 반응하는 재질. 색은 블록마다 따로 준다
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshLambertMaterial();
  const terrainMesh = new THREE.InstancedMesh(geometry, material, exposedPositions.length);

  // [NEW] 3) 블록마다 위치와 색을 정해 넣는다
  const placeholder = new THREE.Object3D(); // [NEW] 위치 계산용 빈 물체
  const blockColor = new THREE.Color();
  exposedPositions.forEach(({ x, y, z }, index) => {
    placeholder.position.set(x, y, z);
    placeholder.updateMatrix();
    terrainMesh.setMatrixAt(index, placeholder.matrix);

    // [NEW] 높을수록 밝게 칠해서 산과 계곡이 한눈에 구분되게 한다
    const heightRatio = y / (CONFIG.MAX_TERRAIN_HEIGHT - 1);
    const lightness =
      CONFIG.BLOCK_LIGHTNESS_LOW + (CONFIG.BLOCK_LIGHTNESS_HIGH - CONFIG.BLOCK_LIGHTNESS_LOW) * heightRatio;
    blockColor.setHSL(CONFIG.BLOCK_HUE, CONFIG.BLOCK_SATURATION, lightness);
    terrainMesh.setColorAt(index, blockColor);
  });
  scene.add(terrainMesh);
}

/**
 * 조명을 scene 에 넣는다. MeshLambertMaterial 은 빛이 없으면 새까맣게 보인다.
 */
function createLights() {
  // [NEW] 환경광: 모든 면을 똑같이 밝힌다 (그림자 쪽도 완전히 검지 않게)
  scene.add(new THREE.AmbientLight(0xffffff, CONFIG.AMBIENT_LIGHT_INTENSITY));
  // [NEW] 햇빛: 한 방향에서 비춘다. 면마다 밝기가 달라져 입체감이 생긴다
  const sunLight = new THREE.DirectionalLight(0xffffff, CONFIG.SUN_LIGHT_INTENSITY);
  sunLight.position.set(1, 2, 0.5);
  scene.add(sunLight);
}

/**
 * 카메라를 지형 가운데(0, 0) 위, 땅 위 눈높이에 놓는다.
 * 아직 중력이 없으므로(Part 4) 땅속에 들어가지 않게 높이를 직접 맞춘다.
 */
function placeCameraOnTerrain() {
  const topBlockY = getTerrainHeight(0, 0) - 1;
  // [NEW] 맨 위 블록의 윗면 = 중심 y + 0.5. 거기에 눈높이를 더한다
  camera.position.set(0, topBlockY + 0.5 + CONFIG.EYE_HEIGHT, 0);
}

// ===== 7. 마우스로 시야 돌리기 =====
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
}

/**
 * 포인터 락 자체가 실패했을 때 개발자용 로그를 남긴다.
 */
function handlePointerLockError() {
  console.warn('포인터 락 오류: 브라우저가 마우스 고정을 거부했습니다.');
}

// ===== 8. 창 크기 바뀔 때 =====
/**
 * 창 크기에 맞춰 카메라 비율과 그림 크기를 다시 맞춘다.
 */
function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  // NOTE: aspect 를 바꾼 뒤에는 반드시 호출해야 화면이 찌그러지지 않는다
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ===== 9. 메인 루프 (입력 → 갱신 → 그리기) =====
/**
 * 매 프레임 실행되는 게임 루프.
 * Part 1 은 시야 회전이 마우스 이벤트에서 바로 처리되므로 그리기만 한다.
 */
function runGameLoop() {
  // 브라우저에게 다음 프레임에 이 함수를 다시 불러 달라고 예약한다
  requestAnimationFrame(runGameLoop);
  renderer.render(scene, camera);
}

// ===== 10. 시작 =====
/**
 * 게임을 처음 준비하고 이벤트를 연결한 뒤 루프를 시작한다.
 */
function initGame() {
  // [NEW] 지형 생성: 데이터(Map)를 먼저 만들고, 그 데이터로 화면용 물체를 만든다
  const terrainBlocks = createTerrainBlocks();
  buildTerrainMesh(terrainBlocks);
  createLights();
  placeCameraOnTerrain();
  updateCameraRotation();

  // 안내 화면을 클릭하면 시작 (안내 화면이 캔버스를 덮고 있으므로 여기에 연결)
  startScreen.addEventListener('click', handleStartClick);
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('pointerlockchange', handlePointerLockChange);
  document.addEventListener('pointerlockerror', handlePointerLockError);
  window.addEventListener('resize', handleResize);

  runGameLoop();
}

initGame();
