/**
 * simplex-noise.js
 * 역할: 시드로 고정되는 2차원 심플렉스 노이즈 함수를 만든다. (산과 계곡의 재료)
 * 사용처: terrain.js
 * 의존: 없음
 */

// ===== 심플렉스 노이즈 (산과 계곡의 재료) =====
// 노이즈: 서로 이웃한 위치끼리는 값이 비슷하게 변하는 "부드러운 난수".
// 그냥 난수를 쓰면 땅이 가시밭처럼 들쭉날쭉하지만, 노이즈를 쓰면 완만한 언덕이 된다.

/**
 * 시드(seed)가 같으면 항상 같은 순서의 숫자를 돌려주는 난수 생성기를 만든다.
 * (Math.random 은 시드를 정할 수 없어서 지형이 매번 달라지므로 쓰지 않는다)
 *
 * @param {number} seed - 시작 숫자
 * @returns {function(): number} 호출할 때마다 0 이상 1 미만의 숫자를 돌려주는 함수
 */
export function createSeededRandom(seed) {
  let value = seed;
  return function getNextRandom() {
    // mulberry32 알고리즘: 숫자를 섞는 짧은 공식. 외울 필요는 없다
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 2차원 심플렉스 노이즈 함수를 만든다.
 *
 * @param {number} seed - 지형 모양을 정하는 숫자
 * @returns {function(number, number): number} (x, z) 를 넣으면 -1 ~ 1 사이 값을 돌려주는 함수
 */
export function createSimplexNoise2D(seed) {
  const getRandom = createSeededRandom(seed);

  // 0~255 숫자를 섞어 놓은 표. 위치마다 "어느 방향 기울기를 쓸지" 정하는 데 쓴다
  const shuffled = [];
  for (let i = 0; i < 256; i++) shuffled.push(i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(getRandom() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  // 표를 두 번 이어 붙여 두면 인덱스가 256을 넘어도 안전하다
  const permutation = new Uint8Array(512);
  for (let i = 0; i < 512; i++) permutation[i] = shuffled[i & 255];

  // 기울기 방향 8가지 (상하좌우 + 대각선)
  const gradients = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];

  // 2차원 좌표를 삼각형 격자로 바꾸는 상수 (심플렉스 노이즈 공식에서 정해진 값)
  const SKEW = 0.5 * (Math.sqrt(3) - 1);
  const UNSKEW = (3 - Math.sqrt(3)) / 6;

  /**
   * 격자 꼭짓점 하나가 현재 위치에 주는 영향을 계산한다. 꼭짓점에서 멀수록 영향이 0에 가까워진다.
   */
  function getCornerContribution(gradientIndex, offsetX, offsetZ) {
    const falloff = 0.5 - offsetX * offsetX - offsetZ * offsetZ;
    if (falloff < 0) return 0; // 너무 멀면 영향 없음
    const gradient = gradients[gradientIndex];
    const falloffSquared = falloff * falloff;
    return falloffSquared * falloffSquared * (gradient[0] * offsetX + gradient[1] * offsetZ);
  }

  return function getNoise(x, z) {
    // 1) 현재 위치가 속한 삼각형 격자 칸을 찾는다
    const skewAmount = (x + z) * SKEW;
    const cellX = Math.floor(x + skewAmount);
    const cellZ = Math.floor(z + skewAmount);
    const unskewAmount = (cellX + cellZ) * UNSKEW;

    // 2) 칸의 첫 꼭짓점에서 현재 위치까지의 거리
    const offsetX0 = x - (cellX - unskewAmount);
    const offsetZ0 = z - (cellZ - unskewAmount);

    // 3) 칸 안에서 위쪽/아래쪽 삼각형 중 어디인지에 따라 두 번째 꼭짓점이 달라진다
    const stepX = offsetX0 > offsetZ0 ? 1 : 0;
    const stepZ = offsetX0 > offsetZ0 ? 0 : 1;

    // 4) 나머지 두 꼭짓점에서 현재 위치까지의 거리
    const offsetX1 = offsetX0 - stepX + UNSKEW;
    const offsetZ1 = offsetZ0 - stepZ + UNSKEW;
    const offsetX2 = offsetX0 - 1 + 2 * UNSKEW;
    const offsetZ2 = offsetZ0 - 1 + 2 * UNSKEW;

    // 5) 꼭짓점마다 기울기 방향을 표에서 골라 영향을 합친다
    const tableX = cellX & 255;
    const tableZ = cellZ & 255;
    const gradientIndex0 = permutation[tableX + permutation[tableZ]] % 8;
    const gradientIndex1 = permutation[tableX + stepX + permutation[tableZ + stepZ]] % 8;
    const gradientIndex2 = permutation[tableX + 1 + permutation[tableZ + 1]] % 8;

    const total =
      getCornerContribution(gradientIndex0, offsetX0, offsetZ0) +
      getCornerContribution(gradientIndex1, offsetX1, offsetZ1) +
      getCornerContribution(gradientIndex2, offsetX2, offsetZ2);

    // 70 은 결과가 대략 -1 ~ 1 이 되도록 맞추는 값
    return 70 * total;
  };
}
