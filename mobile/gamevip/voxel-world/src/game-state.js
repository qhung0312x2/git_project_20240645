/**
 * game-state.js
 * 역할: 화면 요소(DOM)와 바뀌는 게임 상태(state)를 보관한다.
 * 사용처: player.js, chunk-manager.js, block-interaction.js, main.js // [NEW] terrain.js 는 더는 state 를 쓰지 않는다
 * 의존: index.html 의 id 와 철자가 같아야 한다
 */

// ===== 화면 요소 찾기 =====
// 이름은 index.html 의 id 와 철자가 같아야 한다 (다르면 null 오류)
export const gameCanvas = document.getElementById('game-canvas');
export const startScreen = document.getElementById('start-screen');
export const crosshair = document.getElementById('crosshair'); // 화면 가운데 조준점
export const inventoryBar = document.getElementById('inventory-bar'); // [NEW] 화면 아래 인벤토리 칸을 담는 막대
export const gameMessage = document.getElementById('game-message'); // [NEW] 화면 위쪽의 안내 문구(세계 초기화 확인 등)

// ===== 상태 =====
// 바뀌는 값은 state 한곳에 모은다
export const state = {
  yawRad: 0,   // 좌우 회전 각도(라디안)
  pitchRad: 0, // 위아래 회전 각도(라디안)
  pressedKeys: new Set(), // 현재 누르고 있는 키의 event.code
  previousFrameTimeMs: null, // 프레임 간격을 계산하기 위한 이전 시각
  velocityY: 0, // 중력과 점프에 사용하는 세로 속도
  isOnGround: false, // 바닥에 닿아 다음 점프가 가능한지 나타낸다
  selectedBlockType: 'grass', // [NEW] 우클릭으로 놓을 블록 종류. 숫자키로 바뀐다
  terrainBlocks: new Map(),  // [NEW] 지금 로드된 청크의 블록만 담는다(충돌 검사용). 키 "x,y,z" → 블록 종류
  chunks: new Map(),         // [NEW] 로드된 청크. 키 "cx,cz" → { cx, cz, meshes(종류 → InstancedMesh 의 Map, [NEW] Part 7), blockKeys(그 청크 블록 키의 Set) }
  modifiedBlocks: new Map(), // [NEW] 플레이어가 바꾼 블록만. 키 "x,y,z" → 블록 종류, 또는 null(자연 블록을 부숨). 청크가 다시 생겨도 복원하고 Part 8 저장에도 쓴다
  particles: [], // [NEW] 블록을 부술 때 튀는 파편. 항목 { mesh(THREE.Mesh), velocity(THREE.Vector3), ageSec(나이 초) }
};
