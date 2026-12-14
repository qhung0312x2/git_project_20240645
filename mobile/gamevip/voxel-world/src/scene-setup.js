/**
 * scene-setup.js
 * 역할: Three.js 무대(scene), 카메라, 렌더러, 조명을 만들고 창 크기 변화를 처리한다.
 * 사용처: terrain.js, player.js, block-interaction.js, main.js
 * 의존: Three.js(r128) 전역 THREE, config.js, game-state.js
 */

import { CONFIG } from './config.js';
import { gameCanvas } from './game-state.js';

// ===== Three.js 기본 준비 =====
// scene: 모든 물체를 담는 무대
export const scene = new THREE.Scene();
// 배경색을 하늘색으로 하면 "파란 하늘"이 된다
scene.background = new THREE.Color(CONFIG.SKY_COLOR);

// camera: 플레이어의 눈
export const camera = new THREE.PerspectiveCamera(
  CONFIG.CAMERA_FOV_DEG,
  window.innerWidth / window.innerHeight, // 가로세로 비율
  CONFIG.CAMERA_NEAR,
  CONFIG.CAMERA_FAR
);
camera.position.set(0, CONFIG.EYE_HEIGHT, 0); // 임시 위치. 지형이 만들어진 뒤 placeCameraOnTerrain 이 다시 맞춘다
// NOTE: 'YXZ' 순서여야 좌우(yaw)를 돌린 뒤 위아래(pitch)가 자연스럽다. 바꾸면 시야가 기울어진다
camera.rotation.order = 'YXZ';

// renderer: scene 을 canvas 에 그려 주는 도구
export const renderer = new THREE.WebGLRenderer({ canvas: gameCanvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

/**
 * 조명을 scene 에 넣는다. MeshLambertMaterial 은 빛이 없으면 새까맣게 보인다.
 */
export function createLights() {
  // 환경광: 모든 면을 똑같이 밝힌다 (그림자 쪽도 완전히 검지 않게)
  scene.add(new THREE.AmbientLight(0xffffff, CONFIG.AMBIENT_LIGHT_INTENSITY));
  // 햇빛: 한 방향에서 비춘다. 면마다 밝기가 달라져 입체감이 생긴다
  const sunLight = new THREE.DirectionalLight(0xffffff, CONFIG.SUN_LIGHT_INTENSITY);
  sunLight.position.set(1, 2, 0.5);
  scene.add(sunLight);
}

/**
 * 창 크기에 맞춰 카메라 비율과 그림 크기를 다시 맞춘다.
 */
export function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  // NOTE: aspect 를 바꾼 뒤에는 반드시 호출해야 화면이 찌그러지지 않는다
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
