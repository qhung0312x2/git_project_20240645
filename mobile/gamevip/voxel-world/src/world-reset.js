/**
 * world-reset.js
 * 역할: R 키를 2초 안에 두 번 누르면 저장된 변경을 지우고 세계를 처음 상태로 되돌린다.
 * 사용처: main.js 가 keydown 이벤트에 연결한다
 * 의존: config.js, game-state.js, scene-setup.js, chunk-manager.js, storage.js
 */

import { CONFIG } from './config.js';
import { state, gameCanvas, gameMessage } from './game-state.js';
import { camera } from './scene-setup.js';
import { rebuildAllChunks } from './chunk-manager.js';
import { clearSavedBlocks } from './storage.js';

// [NEW] 두 번째 입력이 유효한 마지막 시각(ms). 0 이면 확인 대기 중이 아니다
let confirmDeadlineMs = 0;
// [NEW] 안내 문구를 숨기는 타이머. 새 문구를 보일 때 이전 타이머를 취소해 새 문구가 일찍 사라지지 않게 한다
let hideMessageTimerId = null;

/**
 * 안내 문구를 보이고 일정 시간 뒤 숨긴다.
 *
 * @param {string} text - 보여 줄 문구
 * @param {number} displayMs - 보이는 시간(밀리초)
 * @returns {void}
 */
function showMessage(text, displayMs) {
  // [NEW] 이전 숨기기 타이머가 남아 있으면 새 문구를 지워 버리므로 먼저 취소한다
  if (hideMessageTimerId !== null) clearTimeout(hideMessageTimerId);
  gameMessage.textContent = text;
  gameMessage.classList.remove('is-hidden');
  hideMessageTimerId = setTimeout(() => {
    gameMessage.classList.add('is-hidden');
    hideMessageTimerId = null;
  }, displayMs);
}

/**
 * R 키 입력을 처리한다. 첫 입력은 안내만, 확인 시간 안의 두 번째 입력은 세계를 초기화한다.
 *
 * @param {KeyboardEvent} event - keydown 이벤트
 * @returns {void}
 */
export function handleResetKeyDown(event) {
  // [NEW] 게임 오버 중에는 세계 초기화를 막는다 (재시작은 Enter 로만)
  if (state.isGameOver) return;
  // [NEW] 게임 중(포인터 락)이 아니거나 다른 키, 키 반복 입력이면 무시한다 (꾹 눌러 실수로 초기화되는 것을 막음)
  if (document.pointerLockElement !== gameCanvas) return;
  if (event.code !== CONFIG.RESET_KEY_CODE) return;
  if (event.repeat) return;

  const nowMs = performance.now();
  if (nowMs > confirmDeadlineMs) {
    // [NEW] 첫 입력(또는 확인 시간이 지난 뒤)이면 마감 시각만 기록하고 안내한다
    confirmDeadlineMs = nowMs + CONFIG.RESET_CONFIRM_WINDOW_MS;
    showMessage(CONFIG.RESET_PROMPT_TEXT, CONFIG.RESET_CONFIRM_WINDOW_MS);
    return;
  }

  // [NEW] 확인 시간 안의 두 번째 입력: 저장·메모리의 변경을 모두 지우고 청크를 새로 만든다
  confirmDeadlineMs = 0;
  clearSavedBlocks();
  state.modifiedBlocks.clear();
  rebuildAllChunks(Math.round(camera.position.x), Math.round(camera.position.z));
  showMessage(CONFIG.RESET_DONE_TEXT, CONFIG.MESSAGE_DONE_DISPLAY_MS);
}
