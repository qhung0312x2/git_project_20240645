/**
 * particles.js
 * 역할: 블록을 부술 때 같은 색의 작은 파편이 튀었다가 약 1초 뒤 사라지게 한다.
 * 사용처: block-interaction.js(spawnBreakParticles), main.js(updateParticles)
 * 의존: Three.js(r128) 전역 THREE, config.js, game-state.js, scene-setup.js(scene)
 */

import { CONFIG } from './config.js';
import { state } from './game-state.js';
import { scene } from './scene-setup.js';

// [NEW] 파편이 처음 생기는 위치가 블록 중심에서 이만큼(±) 흩어진다. 한 점에서 겹쳐 나오면 어색해서다
const SPAWN_SPREAD = 0.4;
// [NEW] 색을 알 수 없는 블록 종류에 쓰는 회색
const UNKNOWN_COLOR = 0x808080;

// [NEW] 파편은 전부 같은 크기이므로 지오메트리를 하나만 만들어 모두가 공유한다 (파편마다 만들면 메모리·시간 낭비)
const particleGeometry = new THREE.BoxGeometry(CONFIG.PARTICLE_SIZE, CONFIG.PARTICLE_SIZE, CONFIG.PARTICLE_SIZE);
// [NEW] 종류별 재질 캐시. 같은 종류를 또 부술 때 재질을 새로 만들지 않는다
const materialCache = new Map();

/**
 * 블록 종류에 맞는 파편 재질을 돌려준다. 처음 요청이면 만들어서 캐시에 넣는다.
 *
 * @param {string} blockType - 블록 종류 (예: 'wood')
 * @returns {THREE.MeshLambertMaterial}
 */
function getParticleMaterial(blockType) {
  if (!materialCache.has(blockType)) {
    // [NEW] 블록 옆면의 대표색을 쓴다. 모르는 종류면 회색
    const textureInfo = CONFIG.BLOCK_TEXTURES[blockType];
    const color = textureInfo && textureInfo.side ? textureInfo.side.fallbackColor : UNKNOWN_COLOR;
    materialCache.set(blockType, new THREE.MeshLambertMaterial({ color }));
  }
  return materialCache.get(blockType);
}

/**
 * 파편 하나를 scene 과 state.particles 에서 빼낸다.
 * NOTE: 지오메트리·재질은 모든 파편이 공유하므로 여기서 dispose 하면 남은 파편이 사라진다. 절대 dispose 하지 않는다
 *
 * @param {{mesh: THREE.Mesh}} particle
 */
function removeFromScene(particle) {
  scene.remove(particle.mesh);
}

/**
 * 블록이 부서진 자리에서 파편을 튀긴다.
 *
 * @param {number} x - 부서진 블록 중심 x
 * @param {number} y - 부서진 블록 중심 y
 * @param {number} z - 부서진 블록 중심 z
 * @param {string} blockType - 부서진 블록 종류 (파편 색을 정한다)
 */
export function spawnBreakParticles(x, y, z, blockType) {
  // [NEW] 새 파편이 들어갈 자리를 만든다. 가장 오래된 것(배열 앞쪽)부터 지워 동시에 존재하는 수가 상한을 넘지 않게 한다
  while (state.particles.length > 0 && state.particles.length + CONFIG.PARTICLES_PER_BREAK > CONFIG.MAX_PARTICLES) {
    removeFromScene(state.particles.shift());
  }

  const material = getParticleMaterial(blockType);
  for (let i = 0; i < CONFIG.PARTICLES_PER_BREAK; i++) {
    const mesh = new THREE.Mesh(particleGeometry, material);
    // [NEW] 블록 중심 근처 무작위 위치 (Math.random() - 0.5 는 -0.5~0.5 이므로 2 를 곱해 -1~1 로 늘린다)
    mesh.position.set(
      x + (Math.random() - 0.5) * 2 * SPAWN_SPREAD,
      y + (Math.random() - 0.5) * 2 * SPAWN_SPREAD,
      z + (Math.random() - 0.5) * 2 * SPAWN_SPREAD
    );

    // [NEW] 수평은 무작위 각도 + 무작위 세기, 위쪽은 0 ~ 최대값 사이로 튀게 한다
    const angle = Math.random() * Math.PI * 2;
    const speed = CONFIG.PARTICLE_SPEED_MIN + Math.random() * (CONFIG.PARTICLE_SPEED_MAX - CONFIG.PARTICLE_SPEED_MIN);
    const velocity = new THREE.Vector3(
      Math.cos(angle) * speed,
      Math.random() * CONFIG.PARTICLE_UP_SPEED,
      Math.sin(angle) * speed
    );

    scene.add(mesh);
    state.particles.push({ mesh, velocity, ageSec: 0 });
  }
}

/**
 * 매 프레임 파편을 움직이고, 수명이 다한 것을 지운다.
 *
 * @param {number} dtSeconds - 지난 프레임 이후 흐른 시간(초)
 */
export function updateParticles(dtSeconds) {
  // [NEW] 뒤에서부터 돌아야 splice 로 지워도 아직 안 본 항목의 번호가 밀리지 않는다
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const particle = state.particles[i];
    // 중력: 아래로 가속. 속도를 먼저 바꾼 뒤 위치에 더한다
    particle.velocity.y -= CONFIG.PARTICLE_GRAVITY * dtSeconds;
    particle.mesh.position.addScaledVector(particle.velocity, dtSeconds);
    particle.ageSec += dtSeconds;

    if (particle.ageSec >= CONFIG.PARTICLE_LIFETIME_SEC) {
      removeFromScene(particle);
      state.particles.splice(i, 1);
    }
  }
}
