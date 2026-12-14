/**
 * storage.js
 * 역할: 변경된 블록 정보를 브라우저 localStorage에 저장하고 복원한다.
 * 사용처: chunk-manager.js와 main.js가 저장 흐름을 호출한다.
 * 의존: CONFIG와 state만 사용하고 청크 관리 모듈은 순환 import하지 않는다.
 */

import { CONFIG } from './config.js';
import { state } from './game-state.js';

// ===== 저장 타이머 =====
// [NEW] 연속 변경을 묶어서 한 번만 저장하도록 마지막 타이머 하나만 보관한다.
let saveTimerId = null;

// ===== 내부 보호 함수 =====
/**
 * console.warn 호출이 가끔 발생하는 예외로도 저장 API의 안전성을 깨지 않게 보호한다.
 *
 * @param {string} message - 개발자가 확인할 경고 메시지
 * @param {unknown} [error] - 함께 표시할 선택적 오류 정보
 * @returns {void}
 */
function warnSafely(message, error) {
  // [NEW] 경고를 남기는 과정 자체도 게임 흐름을 멈추지 않게 한다.
  try {
    if (typeof error === 'undefined') {
      console.warn(message);
      return;
    }
    console.warn(message, error);
  } catch (ignoredError) {
    // NOTE: 콘솔이 없는 환경에서도 저장 함수는 정상적으로 계속될 수 있다.
  }
}

/**
 * 저장 항목의 좌표 키와 블록 종류가 현재 저장 형식 규칙에 맞는지 확인한다.
 *
 * @param {unknown} item - JSON 배열에서 읽은 항목
 * @returns {boolean} 유효한 v1 항목이면 true
 */
function isValidSavedItem(item) {
  // [NEW] 배열 길이와 두 값을 각각 검사해 예외 데이터가 Map에 들어가지 않게 한다.
  if (!Array.isArray(item) || item.length !== 2) return false;

  const key = item[0];
  const blockType = item[1];
  if (typeof key !== 'string') return false;
  if (!/^-?\d+,-?\d+,-?\d+$/.test(key)) return false;

  // [NEW] 자연 블록 제거는 null로만 허용하고 종류는 CONFIG 목록에 있는 것만 받는다.
  if (blockType === null) return true;
  if (typeof blockType !== 'string') return false;
  return Object.keys(CONFIG.BLOCK_TEXTURES).includes(blockType);
}

/**
 * 대기 중인 저장 타이머가 있으면 취소하고 참조를 비운다.
 *
 * @returns {void}
 */
function cancelSaveTimer() {
  // [NEW] 타이머 취소 실패가 저장 API의 나머지 동작을 막지 않도록 try-catch로 보호한다.
  if (saveTimerId === null) return;
  try {
    clearTimeout(saveTimerId);
  } catch (error) {
    warnSafely('저장 타이머를 취소하지 못했습니다:', error);
  } finally {
    saveTimerId = null;
  }
}

// ===== 저장소 동작 =====
/**
 * v1 저장 데이터를 읽어 현재 세션의 변경 블록 Map에 복원한다.
 *
 * @returns {{loadedCount: number, skippedCount: number}} 유효 항목 수와 건너뛴 항목 수
 *
 * 주의: 잘못된 저장소 데이터가 있어도 게임을 멈추지 않고 빈 상태로 시작한다.
 */
export function loadModifiedBlocks() {
  // [NEW] 이전 호출 흔적이 남지 않게 새 읽기 전에 반드시 현재 Map을 비운다.
  try {
    state.modifiedBlocks.clear();
  } catch (error) {
    warnSafely('이전 변경 블록 목록을 초기화하지 못했습니다:', error);
    return { loadedCount: 0, skippedCount: 0 };
  }

  try {
    // NOTE: 저장 형식을 바꾸면 기존 저장이 깨진다 (v1). 이 함수는 v1 형식만 읽는다.
    const savedText = localStorage.getItem(CONFIG.STORAGE_KEY);
    if (savedText === null) return { loadedCount: 0, skippedCount: 0 };

    const savedItems = JSON.parse(savedText);
    if (!Array.isArray(savedItems)) {
      warnSafely('변경 블록 저장 데이터가 배열이 아니어서 무시했습니다.');
      return { loadedCount: 0, skippedCount: 0 };
    }

    let loadedCount = 0;
    let skippedCount = 0;
    for (const item of savedItems) {
      if (!isValidSavedItem(item)) {
        skippedCount += 1;
        continue;
      }

      // [NEW] 중복 키는 이긴 항목이 나중에 덮어쓰도록 읽은 순서대로 Map에 넣는다.
      state.modifiedBlocks.set(item[0], item[1]);
      loadedCount += 1;
    }

    if (skippedCount > 0) {
      warnSafely(`변경 블록 저장 항목 ${skippedCount}개를 형식이 맞지 않아 건너뛰었습니다.`);
    }

    return { loadedCount, skippedCount };
  } catch (error) {
    // [NEW] 저장소 접근 불가와 JSON 파싱 실패는 새 세계처럼 빈 상태로 처리한다.
    warnSafely('변경 블록 저장 데이터를 읽지 못해 무시했습니다:', error);
    return { loadedCount: 0, skippedCount: 0 };
  }
}

/**
 * 마지막 변경 후 일정 시간 뒤 저장되도록 디바운스 타이머를 예약한다.
 *
 * @returns {void}
 */
export function scheduleSave() {
  // [NEW] 이미 예약된 저장을 바꾸고 마지막 변경 시각을 기준으로 다시 기다린다.
  cancelSaveTimer();
  try {
    saveTimerId = setTimeout(() => {
      saveTimerId = null;
      saveNow();
    }, CONFIG.SAVE_DELAY_MS);
  } catch (error) {
    saveTimerId = null;
    warnSafely('변경 블록 저장 예약에 실패했습니다:', error);
  }
}

/**
 * 대기 중인 저장을 취소하고 변경 블록 Map을 즉시 localStorage에 반영한다.
 *
 * @returns {void}
 *
 * 주의: 저장소 용량 부족 등 저장 실패는 콘솔 경고만 남기고 예외를 밖으로 던지지 않는다.
 */
export function saveNow() {
  // [NEW] 즉시 저장은 예약이 남아 중복 실행되지 않도록 먼저 대기 타이머를 취소한다.
  cancelSaveTimer();

  try {
    if (state.modifiedBlocks.size === 0) {
      // [NEW] 변경 사항이 없으면 잘못된 이전 값을 남기지 않고 저장 키를 완전히 제거한다.
      localStorage.removeItem(CONFIG.STORAGE_KEY);
      return;
    }

    const savedItems = [...state.modifiedBlocks];
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(savedItems));
  } catch (error) {
    warnSafely('변경 블록을 저장하지 못했습니다:', error);
  }
}

/**
 * 대기 중인 저장을 취소하고 저장된 변경 블록 데이터를 삭제한다.
 *
 * @returns {void}
 *
 * 주의: 저장소 삭제 실패가 세계 초기화와 나머지 입력 흐름을 막지 않는다.
 */
export function clearSavedBlocks() {
  // [NEW] 초기화 직후 예약된 자동 저장이 다시 저장 키를 만들지 않게 먼저 타이머를 끊는다.
  cancelSaveTimer();

  try {
    localStorage.removeItem(CONFIG.STORAGE_KEY);
  } catch (error) {
    warnSafely('변경 블록 저장 데이터를 삭제하지 못했습니다:', error);
  }
}
