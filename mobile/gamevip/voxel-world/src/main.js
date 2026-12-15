/**
 * main.js
 * 역할: 프로그램의 시작점. 시야 회전과 포인터 락, 메인 루프, 초기 준비를 담당한다.
 * 사용처: index.html 에서 <script type="module" src="src/main.js"> 로 불러온다.
 * 의존: Three.js(r128)가 먼저 불러와져 있어야 하고, Live Server 처럼 서버로 열어야 모듈이 동작한다
 */

import { CONFIG } from './config.js';
import { state, gameCanvas, startScreen, crosshair, inventoryBar, healthBar } from './game-state.js';
import { scene, camera, renderer, createLights, handleResize } from './scene-setup.js';
// [NEW] 지형은 이제 청크 단위로 만든다. terrain.js 의 createTerrainBlocks / buildTerrainMesh import 삭제
import { updateChunksAround } from './chunk-manager.js';
import {
  placeCameraOnTerrain,
  updatePlayer,
  handleKeyDown,
  handleKeyUp,
  handleWindowBlur,
} from './player.js';
import { handleMouseDown, handleContextMenu } from './block-interaction.js';
// [NEW] 인벤토리 칸 만들기와 숫자키 선택
import { initInventory, handleInventoryKeyDown } from './inventory.js';
// [NEW] 저장 불러오기·즉시 저장, 파편 갱신, R 키 두 번 눌러 세계 초기화
import { loadModifiedBlocks, saveNow } from './storage.js';
import { updateParticles } from './particles.js';
import { handleResetKeyDown } from './world-reset.js';
// [NEW] Part 9~10: 좀비, 체력·피해, 게임 오버 후 재시작 키
import { initZombies, updateZombies } from './zombie.js';
import { updateCombat, updateHealthBar } from './health.js';
import { handleRestartKeyDown } from './game-over.js';

// ===== 마우스로 시야 돌리기 =====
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
  // [NEW] 인벤토리 막대도 조준점처럼 게임 중에만 보인다
  inventoryBar.classList.toggle('is-hidden', !isLocked);
  // [NEW] 체력바도 게임 중에만 보인다
  healthBar.classList.toggle('is-hidden', !isLocked);
  // 락이 풀리면 키 입력을 비워 Esc 이후에도 이동 키가 눌린 채 남지 않게 한다
  if (!isLocked) state.pressedKeys.clear();
}

/**
 * 포인터 락 자체가 실패했을 때 개발자용 로그를 남긴다.
 */
function handlePointerLockError() {
  console.warn('포인터 락 오류: 브라우저가 마우스 고정을 거부했습니다.');
}

// ===== 메인 루프 (입력 → 갱신 → 그리기) =====
/**
 * 매 프레임 실행되는 게임 루프.
 * 입력 상태를 갱신하고 플레이어 물리를 적용한 뒤 화면을 그린다.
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
  // [NEW] 플레이어 이동 전에 현재 위치 주변 청크를 만들고 먼 청크를 정리한다 (블록 좌표 = 카메라 좌표 반올림)
  // PERF: 한 프레임에 만드는 청크 수를 제한해 새 청크가 많이 필요해도 프레임이 길게 멈추지 않게 한다
  updateChunksAround(
    Math.round(camera.position.x),
    Math.round(camera.position.z),
    CONFIG.MAX_CHUNKS_BUILT_PER_FRAME,
  );
  // [NEW] 게임 오버 중에는 플레이어·좀비·피해 판정을 멈추고, 파편과 그리기만 계속한다
  if (!state.isGameOver) {
    // WASD와 수직 물리를 적용한 뒤 그리기 단계로 넘어간다
    updatePlayer(dtSeconds);
    updateZombies(dtSeconds);
    updateCombat(dtSeconds);
  }
  // [NEW] 파편을 움직이고 수명이 다한 것을 치운다
  updateParticles(dtSeconds);
  renderer.render(scene, camera);
}

// ===== 시작 =====
/**
 * 게임을 처음 준비하고 이벤트를 연결한 뒤 루프를 시작한다.
 */
function initGame() {
  // [NEW] 저장된 변경을 청크를 만들기 전에 읽어야 createChunk 가 그 변경을 지형에 적용한다
  loadModifiedBlocks();
  // [NEW] 시작 지점(0, 0) 주변 청크를 한 번에 전부 만든다 (Infinity = 프레임당 상한 없음)
  // NOTE: 카메라를 놓기 전에 만들어야 첫 프레임부터 발밑에 땅이 있다
  updateChunksAround(0, 0, Infinity);
  createLights();
  placeCameraOnTerrain();
  // [NEW] 플레이어 위치가 정해진 뒤에 좀비를 만들어야 그 주변에 생긴다
  initZombies();
  // [NEW] 체력바를 현재 체력(시작값)에 맞춘다
  updateHealthBar();
  updateCameraRotation();
  // [NEW] 인벤토리 칸을 만들고 첫 칸(잔디)을 선택 표시한다
  initInventory();

  // 안내 화면을 클릭하면 시작 (안내 화면이 캔버스를 덮고 있으므로 여기에 연결)
  startScreen.addEventListener('click', handleStartClick);
  document.addEventListener('mousemove', handleMouseMove);
  // 키 입력은 이벤트에서 기록하고 매 프레임 이동에 반영한다
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handleKeyUp);
  // [NEW] 숫자키 1~4 로 놓을 블록 종류 고르기
  document.addEventListener('keydown', handleInventoryKeyDown);
  // [NEW] R 키를 2초 안에 두 번 누르면 세계 초기화
  document.addEventListener('keydown', handleResetKeyDown);
  // [NEW] 게임 오버 뒤 Enter 로 재시작 (포인터 락 없이도 동작)
  document.addEventListener('keydown', handleRestartKeyDown);
  // [NEW] 탭을 닫거나 숨기기 직전에 대기 중인 저장을 바로 실행해 마지막 변경을 놓치지 않는다
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveNow();
  });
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
