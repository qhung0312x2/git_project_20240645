/**
 * game-state.js
 * 역할: 화면 요소(DOM)와 바뀌는 게임 상태(state)를 보관한다.
 * 사용처: player.js, terrain.js, block-interaction.js, main.js
 * 의존: index.html 의 id 와 철자가 같아야 한다
 */

// ===== 화면 요소 찾기 =====
// 이름은 index.html 의 id 와 철자가 같아야 한다 (다르면 null 오류)
export const gameCanvas = document.getElementById('game-canvas');
export const startScreen = document.getElementById('start-screen');
export const crosshair = document.getElementById('crosshair'); // 화면 가운데 조준점

// ===== 상태 =====
// 바뀌는 값은 state 한곳에 모은다
export const state = {
  yawRad: 0,   // 좌우 회전 각도(라디안)
  pitchRad: 0, // 위아래 회전 각도(라디안)
  pressedKeys: new Set(), // 현재 누르고 있는 키의 event.code
  previousFrameTimeMs: null, // 프레임 간격을 계산하기 위한 이전 시각
  velocityY: 0, // 중력과 점프에 사용하는 세로 속도
  isOnGround: false, // 바닥에 닿아 다음 점프가 가능한지 나타낸다
  terrainBlocks: new Map(),  // 지금 존재하는 모든 블록. 키 "x,y,z" → 블록 종류
  terrainMesh: null,         // 화면에 그려지는 InstancedMesh (블록이 바뀌면 새로 만든다)
  exposedPositions: [],      // terrainMesh 의 n번째 칸이 어느 블록인지 알려 주는 좌표 목록
};
