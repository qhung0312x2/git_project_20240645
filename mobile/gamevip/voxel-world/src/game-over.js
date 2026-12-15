/**
 * game-over.js
 * 역할: GAME OVER 화면을 보이고 숨기며, Enter 키로 다시 시작한다.
 * 사용처: main.js(handleRestartKeyDown)
 * 의존: config.js, game-state.js, health.js, player.js, zombie.js
 */

import { CONFIG } from './config.js';
import { state, gameOverScreen } from './game-state.js';
import { resetHealth, setOnPlayerDied } from './health.js';
import { resetPlayerPosition } from './player.js';
import { resetZombies } from './zombie.js';

/**
 * GAME OVER 화면을 보이고 눌려 있던 키를 비운다.
 *
 * @returns {void}
 */
export function showGameOver() {
  gameOverScreen.classList.remove('is-hidden');
  // 키를 누른 채 죽으면 keyup 을 놓쳐 재시작 뒤에도 계속 걷는 문제가 생기므로 비운다
  state.pressedKeys.clear();
}

/**
 * GAME OVER 화면을 숨긴다.
 *
 * @returns {void}
 */
export function hideGameOver() {
  gameOverScreen.classList.add('is-hidden');
}

/**
 * 체력·위치·좀비를 처음 상태로 되돌리고 게임을 다시 시작한다.
 * 설치·파괴한 블록(modifiedBlocks)은 그대로 둔다.
 *
 * @returns {void}
 */
export function restartGame() {
  hideGameOver();
  resetHealth();
  resetPlayerPosition();
  resetZombies();
  state.isGameOver = false;
}

/**
 * Enter 키를 누르면 게임 오버 상태에서만 다시 시작한다. (포인터 락 없이도 동작)
 *
 * @param {KeyboardEvent} event - keydown 이벤트
 * @returns {void}
 */
export function handleRestartKeyDown(event) {
  if (!state.isGameOver) return;
  if (event.code !== CONFIG.RESTART_KEY_CODE) return;
  // 키를 꾹 눌러 반복 입력될 때 여러 번 재시작하지 않는다
  if (event.repeat) return;
  restartGame();
}

// NOTE: health.js 와의 순환 import 를 피하려고, 불러오는 순간 사망 알림 함수를 health.js 에 등록한다.
//       main.js 가 이 파일을 import 하므로 게임 시작 전에 반드시 등록된다.
setOnPlayerDied(showGameOver);
