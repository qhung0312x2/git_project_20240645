/**
 * block-textures.js
 * 역할: 블록 종류별 텍스처 재질(윗면·옆면·아랫면)을 만들어 돌려준다. 이미지 로딩에 실패하면 기본 색으로 보인다.
 * 사용처: terrain.js
 * 의존: Three.js(r128) 전역 THREE, config.js
 */

import { CONFIG } from './config.js';

// 같은 종류의 재질은 한 번만 만든다 (mesh 를 새로 만들 때마다 이미지를 다시 읽지 않는다)
const materialsByBlockType = new Map();
const textureLoader = new THREE.TextureLoader();

/**
 * 이미지 한 장을 읽어 재질에 입힌다. 읽는 동안과 실패했을 때는 기본 색이 그대로 보인다.
 *
 * @param {THREE.MeshLambertMaterial} material - 이미지를 입힐 재질 (기본 색이 이미 칠해져 있어야 한다)
 * @param {string} file - 이미지 경로 (index.html 기준)
 */
function loadTextureInto(material, file) {
  textureLoader.load(
    file,
    (texture) => {
      // PERF: 확대·축소할 때 보간하면 16x16 그림이 흐려진다. Nearest 는 픽셀을 또렷하게 유지한다
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      // NOTE: minFilter 가 Nearest 이므로 mipmap 은 쓰이지 않는다. 만들지 않아 메모리를 아낀다
      texture.generateMipmaps = false;
      material.map = texture;
      // 기본 색이 남아 있으면 이미지 색에 곱해져 변하므로 흰색으로 돌린다
      material.color.set(0xffffff);
      // NOTE: 재질에 map 이 새로 생기면 셰이더를 다시 만들어야 한다
      material.needsUpdate = true;
    },
    undefined,
    (error) => {
      // 실패해도 게임은 멈추지 않는다. 기본 색으로 계속 보인다
      console.warn(`텍스처를 읽지 못해 기본 색을 사용합니다 (${file}):`, error);
    }
  );
}

/**
 * 기본 색을 칠한 재질을 만들고 이미지를 읽기 시작한다.
 */
function createFaceMaterial(face) {
  const material = new THREE.MeshLambertMaterial({ color: face.fallbackColor });
  loadTextureInto(material, face.file);
  return material;
}

/**
 * 블록 종류에 맞는 여섯 면 재질 배열을 돌려준다.
 * 순서는 BoxGeometry 의 면 순서와 같다: +x, -x, +y(윗면), -y(아랫면), +z, -z.
 *
 * @param {string} blockType - 'grass' 같은 블록 종류 키
 * @returns {THREE.MeshLambertMaterial[]} 길이 6 의 재질 배열
 */
export function getBlockMaterials(blockType) {
  if (materialsByBlockType.has(blockType)) return materialsByBlockType.get(blockType);

  const textures = CONFIG.BLOCK_TEXTURES[blockType];
  // 옆면 네 개는 같은 재질을 같이 쓴다
  const sideMaterial = createFaceMaterial(textures.side);
  const materials = [
    sideMaterial, // +x
    sideMaterial, // -x
    createFaceMaterial(textures.top), // +y 윗면
    createFaceMaterial(textures.bottom), // -y 아랫면
    sideMaterial, // +z
    sideMaterial, // -z
  ];
  materialsByBlockType.set(blockType, materials);
  return materials;
}
