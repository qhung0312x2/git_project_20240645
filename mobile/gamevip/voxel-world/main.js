/**
 * main.js
 * 역할: 프로그램의 시작점. 화면 준비, 마우스 시야 회전, 메인 루프를 담당한다.
 * 사용처: index.html 에서 <script src="main.js"> 로 불러온다.
 * 의존: Three.js(r128)가 이 파일보다 먼저 불러와져 있어야 한다 (THREE 변수 사용).
 */

// ===== 1. 설정 (값은 여기서만 바꾼다) =====
// [NEW] 숫자를 코드 곳곳에 적지 않고 이름을 붙여 한곳에 모은다
const CONFIG = {
  SKY_COLOR: 0x87ceeb,        // [NEW] 하늘색 (밝은 파랑)
  GROUND_COLOR: 0x4caf50,     // [NEW] 평지 색 (초록)
  GROUND_SIZE: 1000,          // [NEW] 평지 한 변의 길이(블록 단위). 지평선이 끊겨 보이지 않을 만큼 크게
  CAMERA_FOV_DEG: 75,         // [NEW] 시야각(도). 클수록 넓게 보임
  CAMERA_NEAR: 0.1,           // [NEW] 이보다 가까운 것은 그리지 않음
  CAMERA_FAR: 2000,           // [NEW] 이보다 먼 것은 그리지 않음 (평지 대각선보다 길게)
  EYE_HEIGHT: 1.6,            // [NEW] 땅에서 눈(카메라)까지 높이 (블록 단위)
  MOUSE_SENSITIVITY: 0.002,   // [NEW] 마우스 1픽셀당 회전량(라디안). 크면 시야가 빨리 돈다
  MAX_PITCH_RAD: Math.PI / 2 - 0.01, // [NEW] 위아래 회전 한계. 90도에 닿으면 화면이 뒤집히므로 살짝 못 미치게
};

// ===== 2. 화면 요소 찾기 =====
// [NEW] 이름은 index.html 의 id 와 철자가 같아야 한다 (다르면 null 오류)
const gameCanvas = document.getElementById('game-canvas');
const startScreen = document.getElementById('start-screen');

// ===== 3. 상태 =====
// [NEW] 바뀌는 값은 state 한곳에 모은다
const state = {
  yawRad: 0,   // [NEW] 좌우 회전 각도(라디안)
  pitchRad: 0, // [NEW] 위아래 회전 각도(라디안)
};

// ===== 4. Three.js 기본 준비 =====
// [NEW] scene: 모든 물체를 담는 무대
const scene = new THREE.Scene();
// [NEW] 배경색을 하늘색으로 하면 "파란 하늘"이 된다
scene.background = new THREE.Color(CONFIG.SKY_COLOR);

// [NEW] camera: 플레이어의 눈
const camera = new THREE.PerspectiveCamera(
  CONFIG.CAMERA_FOV_DEG,
  window.innerWidth / window.innerHeight, // [NEW] 가로세로 비율
  CONFIG.CAMERA_NEAR,
  CONFIG.CAMERA_FAR
);
camera.position.set(0, CONFIG.EYE_HEIGHT, 0); // [NEW] 땅 위 눈높이에 둔다
// NOTE: 'YXZ' 순서여야 좌우(yaw)를 돌린 뒤 위아래(pitch)가 자연스럽다. 바꾸면 시야가 기울어진다
camera.rotation.order = 'YXZ';

// [NEW] renderer: scene 을 canvas 에 그려 주는 도구
const renderer = new THREE.WebGLRenderer({ canvas: gameCanvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

// ===== 5. 초록 평지 만들기 =====
/**
 * 초록색 평지를 만들어 scene 에 넣는다.
 * Part 2 에서 블록 지형으로 바뀔 예정이다.
 */
function createGround() {
  // [NEW] 납작한 사각형 모양(Geometry)과 색(Material)을 합쳐 물체(Mesh)를 만든다
  const geometry = new THREE.PlaneGeometry(CONFIG.GROUND_SIZE, CONFIG.GROUND_SIZE);
  // [NEW] MeshBasicMaterial 은 빛이 필요 없어서 조명 없이도 색이 보인다
  const material = new THREE.MeshBasicMaterial({ color: CONFIG.GROUND_COLOR });
  const ground = new THREE.Mesh(geometry, material);
  // [NEW] PlaneGeometry 는 처음에 서 있으므로 -90도 눕혀서 바닥으로 만든다
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
}

// ===== 6. 마우스로 시야 돌리기 =====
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
  // [NEW] 락이 풀린 상태(게임 시작 전)에는 시야를 돌리지 않는다 (early return)
  if (document.pointerLockElement !== gameCanvas) return;

  // [NEW] 마우스를 오른쪽으로 움직이면 오른쪽을 봐야 하는데, 카메라 y 회전은 반시계가 +이므로 빼 준다
  state.yawRad -= event.movementX * CONFIG.MOUSE_SENSITIVITY;
  // [NEW] 마우스를 위로 올리면(movementY 음수) 위를 봐야 하므로 마찬가지로 뺀다
  state.pitchRad -= event.movementY * CONFIG.MOUSE_SENSITIVITY;

  // [NEW] 위아래는 한계 안으로 자른다 (고개를 뒤로 꺾지 못하게)
  state.pitchRad = Math.max(-CONFIG.MAX_PITCH_RAD, Math.min(CONFIG.MAX_PITCH_RAD, state.pitchRad));
  updateCameraRotation();
}

/**
 * 화면을 클릭하면 마우스를 게임에 고정(포인터 락)해 게임을 시작한다.
 */
function handleStartClick() {
  // [NEW] 마우스 커서를 숨기고 무한히 움직일 수 있게 하는 브라우저 기능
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
  // [NEW] toggle 의 두 번째 값이 true 면 클래스를 붙이고 false 면 뗀다
  startScreen.classList.toggle('is-hidden', isLocked);
}

/**
 * 포인터 락 자체가 실패했을 때 개발자용 로그를 남긴다.
 */
function handlePointerLockError() {
  console.warn('포인터 락 오류: 브라우저가 마우스 고정을 거부했습니다.');
}

// ===== 7. 창 크기 바뀔 때 =====
/**
 * 창 크기에 맞춰 카메라 비율과 그림 크기를 다시 맞춘다.
 */
function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  // NOTE: aspect 를 바꾼 뒤에는 반드시 호출해야 화면이 찌그러지지 않는다
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ===== 8. 메인 루프 (입력 → 갱신 → 그리기) =====
/**
 * 매 프레임 실행되는 게임 루프.
 * Part 1 은 시야 회전이 마우스 이벤트에서 바로 처리되므로 그리기만 한다.
 */
function runGameLoop() {
  // [NEW] 브라우저에게 다음 프레임에 이 함수를 다시 불러 달라고 예약한다
  requestAnimationFrame(runGameLoop);
  renderer.render(scene, camera);
}

// ===== 9. 시작 =====
/**
 * 게임을 처음 준비하고 이벤트를 연결한 뒤 루프를 시작한다.
 */
function initGame() {
  createGround();
  updateCameraRotation();

  // [NEW] 안내 화면을 클릭하면 시작 (안내 화면이 캔버스를 덮고 있으므로 여기에 연결)
  startScreen.addEventListener('click', handleStartClick);
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('pointerlockchange', handlePointerLockChange);
  document.addEventListener('pointerlockerror', handlePointerLockError);
  window.addEventListener('resize', handleResize);

  runGameLoop();
}

initGame();
