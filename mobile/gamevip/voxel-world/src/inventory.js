/**
 * inventory.js
 * 역할: 화면 아래 인벤토리 칸을 만들고, 숫자키로 놓을 블록 종류를 고른다.
 * 사용처: main.js
 * 의존: config.js, game-state.js (index.html 의 #inventory-bar)
 */

import { CONFIG } from './config.js';
import { state, gameCanvas, inventoryBar } from './game-state.js';

// [NEW] 숫자키 코드 앞부분. 칸 i(0부터)는 'Digit' + (i + 1) 키에 대응한다
const DIGIT_KEY_PREFIX = 'Digit';

/**
 * 인벤토리 칸을 만들어 막대에 넣고 첫 선택을 표시한다.
 */
export function initInventory() {
  // 칸 순서는 CONFIG 의 배열 순서를 그대로 따른다
  CONFIG.INVENTORY_BLOCK_TYPES.forEach((blockType, index) => {
    const slot = document.createElement('div');
    slot.className = 'inventory-slot';
    // 어느 종류의 칸인지 표시해 두면 선택 표시를 바꿀 때 찾을 수 있다
    slot.dataset.blockType = blockType;
    // 칸 그림은 그 블록의 옆면 텍스처를 쓴다 (CSS 의 background-size: cover 로 채워진다)
    slot.style.backgroundImage = `url(${CONFIG.BLOCK_TEXTURES[blockType].side.file})`;

    // 사용자는 1부터 세므로 번호는 index + 1 이다
    const number = document.createElement('span');
    number.className = 'inventory-slot-number';
    number.textContent = String(index + 1);

    slot.appendChild(number);
    inventoryBar.appendChild(slot);
  });

  // 시작 시 현재 선택(기본 grass)을 화면에 표시한다
  selectBlockType(state.selectedBlockType);
}

/**
 * 놓을 블록 종류를 바꾸고 해당 칸에만 선택 표시를 붙인다.
 *
 * @param {string} blockType - CONFIG.INVENTORY_BLOCK_TYPES 에 있는 종류
 */
export function selectBlockType(blockType) {
  // 목록에 없는 종류는 상태를 망가뜨리지 않도록 무시하고 알린다
  if (!CONFIG.INVENTORY_BLOCK_TYPES.includes(blockType)) {
    console.warn('알 수 없는 블록 종류입니다:', blockType);
    return;
  }
  state.selectedBlockType = blockType;
  // 모든 칸을 훑으며 선택된 종류의 칸에만 클래스를 붙이고 나머지는 뗀다
  for (const slot of inventoryBar.children) {
    slot.classList.toggle('is-selected', slot.dataset.blockType === blockType);
  }
}

/**
 * 숫자키(1~칸 수)를 누르면 해당 칸의 블록 종류를 고른다.
 * 포인터 락이 걸려 있을 때만 동작한다.
 *
 * @param {KeyboardEvent} event - event.code 는 'Digit1' 같은 물리 키 이름
 */
export function handleInventoryKeyDown(event) {
  // 게임 시작 전·일시정지 중에는 숫자키를 무시한다
  if (document.pointerLockElement !== gameCanvas) return;

  const index = CONFIG.INVENTORY_BLOCK_TYPES.findIndex(
    (blockType, slotIndex) => event.code === `${DIGIT_KEY_PREFIX}${slotIndex + 1}`,
  );
  // 칸 수를 넘는 숫자(예: Digit5)나 다른 키는 찾지 못해 -1 이 된다
  if (index === -1) return;
  selectBlockType(CONFIG.INVENTORY_BLOCK_TYPES[index]);
}
