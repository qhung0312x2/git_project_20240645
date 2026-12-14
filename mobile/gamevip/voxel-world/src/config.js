/**
 * config.js
 * 역할: 게임 설정 상수를 한곳에 모은다. 값은 여기서만 바꾼다.
 * 사용처: 다른 모든 모듈이 import 한다.
 * 의존: 없음
 */

// ===== 설정 (값은 여기서만 바꾼다) =====
// 숫자를 코드 곳곳에 적지 않고 이름을 붙여 한곳에 모은다
export const CONFIG = {
  SKY_COLOR: 0x87ceeb,        // 하늘색 (밝은 파랑)
  CHUNK_SIZE: 16,             // [NEW] 청크 한 변의 블록 수. 지형을 이 크기의 정사각형 조각으로 나눠 만들고 치운다
  RENDER_DISTANCE: 3,         // [NEW] 플레이어 청크 기준 몇 칸 떨어진 청크까지 그릴지(청크 수). 클수록 멀리 보이지만 느려짐
  UNLOAD_EXTRA_CHUNKS: 1,     // [NEW] 렌더 거리보다 이만큼 더 멀어져야 청크를 치운다. 경계에서 생성/삭제가 깜빡이는 것을 막는 여유
  MAX_CHUNKS_BUILT_PER_FRAME: 2, // [NEW] 한 프레임에 새로 만드는 청크 수 상한. 한꺼번에 만들면 화면이 끊긴다
  MAX_TERRAIN_HEIGHT: 24,     // 지형 최대 높이(블록 수). 가장 높은 산꼭대기
  NOISE_SEED: 1234,           // 같은 숫자면 항상 같은 지형이 나온다. 바꾸면 다른 지형
  NOISE_SCALE: 0.04,          // 작을수록 완만하고 넓은 언덕, 클수록 잘고 가파른 지형
  NOISE_DETAIL_SCALE: 0.1,    // 큰 언덕 위에 얹는 작은 울퉁불퉁함의 크기
  NOISE_DETAIL_WEIGHT: 0.3,   // 작은 울퉁불퉁함의 비중 (0이면 매끈, 1이면 큰 언덕과 같은 세기)
  BLOCK_BRIGHTNESS_LOW: 0.75, // [NEW] 가장 낮은 블록에 곱하는 밝기 (0~1). 높이 차이가 보이되 텍스처 색이 변하지 않을 만큼만 어둡게
  BLOCK_BRIGHTNESS_HIGH: 1.0, // [NEW] 가장 높은 블록에 곱하는 밝기 (1이면 텍스처 원래 색)
  BLOCK_TEXTURES: {           // [NEW] 블록 종류별 면 텍스처. 로딩에 실패하면 fallbackColor 로 칠한다
    grass: {
      top: { file: 'assets/textures/grass-top.png', fallbackColor: 0x5da130 },    // 윗면: 잔디
      side: { file: 'assets/textures/dirt-side.png', fallbackColor: 0x8b5a2b },   // 옆면: 풀이 덮인 흙
      bottom: { file: 'assets/textures/dirt-side.png', fallbackColor: 0x8b5a2b }, // 아랫면: 흙 (새 이미지가 생기면 바꾼다)
    },
    // [NEW] 아래 세 종류는 여섯 면이 같은 그림이라 top/side/bottom 이 같은 파일을 가리킨다
    wood: {
      top: { file: 'assets/textures/wood.png', fallbackColor: 0x9c7a3c },    // 나무 널빤지
      side: { file: 'assets/textures/wood.png', fallbackColor: 0x9c7a3c },
      bottom: { file: 'assets/textures/wood.png', fallbackColor: 0x9c7a3c },
    },
    stone: {
      top: { file: 'assets/textures/stone.png', fallbackColor: 0x808080 },    // 돌
      side: { file: 'assets/textures/stone.png', fallbackColor: 0x808080 },
      bottom: { file: 'assets/textures/stone.png', fallbackColor: 0x808080 },
    },
    brick: {
      top: { file: 'assets/textures/brick.png', fallbackColor: 0xa0442c },    // 벽돌
      side: { file: 'assets/textures/brick.png', fallbackColor: 0xa0442c },
      bottom: { file: 'assets/textures/brick.png', fallbackColor: 0xa0442c },
    },
  },
  INVENTORY_BLOCK_TYPES: ['grass', 'wood', 'stone', 'brick'], // [NEW] 인벤토리 칸 순서. i 번째 칸은 숫자키 i+1 로 고른다
  AMBIENT_LIGHT_INTENSITY: 0.6, // 모든 면을 고르게 비추는 빛의 세기
  SUN_LIGHT_INTENSITY: 0.8,   // 한 방향에서 오는 햇빛의 세기. 면마다 밝기가 달라 입체감이 생긴다
  CAMERA_FOV_DEG: 75,         // 시야각(도). 클수록 넓게 보임
  CAMERA_NEAR: 0.1,           // 이보다 가까운 것은 그리지 않음
  CAMERA_FAR: 500,            // 이보다 먼 것은 그리지 않음 (지형 대각선보다 길게)
  EYE_HEIGHT: 1.6,            // 땅에서 눈(카메라)까지 높이 (블록 단위)
  MOUSE_SENSITIVITY: 0.002,   // 마우스 1픽셀당 회전량(라디안). 크면 시야가 빨리 돈다
  MAX_PITCH_RAD: Math.PI / 2 - 0.01, // 위아래 회전 한계. 90도에 닿으면 화면이 뒤집히므로 살짝 못 미치게
  PLAYER_SPEED: 5,            // 플레이어가 초당 이동하는 블록 수
  MAX_FRAME_SECONDS: 0.05,    // 끊김으로 이동 거리가 커지지 않도록 한 프레임의 최대 시간
  GRAVITY: 20,                // 낙하를 만들고 점프를 멈추게 하는 초당 중력 가속도
  JUMP_POWER: 8,               // 중력 20에서 약 1.6블록 높이까지 오르도록 맞춘 초기 속도
  PLAYER_HALF_WIDTH: 0.3,      // 한 블록보다 좁은 충돌 폭으로 좁은 틈을 지나게 한다
  PLAYER_HEIGHT: 1.8,          // 눈높이보다 약간 높은 머리까지 막아 블록을 통과하지 않게 한다
  MAX_FALL_SPEED: 15,          // 최대 낙하 속도를 제한해 한 프레임에 바닥을 통과하지 않게 한다
  COLLISION_EPSILON: 0.001,    // 경계 오차를 줄여 블록 표면에 정확히 설 수 있게 한다
  SPAWN_HEIGHT_ABOVE_GROUND: 8, // 시작 지점에서 낙하를 볼 수 있도록 지면보다 높게 둔다
  FALL_RESET_Y: -20,           // 이 높이 아래로 떨어지면 플레이어를 시작 위치로 되돌린다
  REACH_DISTANCE: 5,          // 블록을 조준해서 부수거나 놓을 수 있는 최대 거리(블록 단위)
  // [NEW] PLACED_BLOCK_TYPE 삭제: 놓을 블록 종류는 이제 state.selectedBlockType 으로 고른다
  MOUSE_BUTTON_BREAK: 0,      // 블록을 부수는 마우스 버튼 번호 (0 = 왼쪽)
  MOUSE_BUTTON_PLACE: 2,      // 블록을 놓는 마우스 버튼 번호 (2 = 오른쪽)
  STORAGE_KEY: 'voxelWorld:changedBlocks:v1', // [NEW] localStorage 키. 저장 형식을 바꾸면 v2 로 올려 옛 저장과 섞이지 않게 한다
  SAVE_DELAY_MS: 500,         // [NEW] 마지막 변경 후 이만큼 기다렸다 저장한다. 연속 설치·파괴를 한 번에 저장해 부하를 줄인다
  RESET_KEY_CODE: 'KeyR',     // [NEW] 세계 초기화 키의 event.code. 위치 기준이라 키보드 배열이 달라도 같은 키다
  RESET_CONFIRM_WINDOW_MS: 2000, // [NEW] 첫 입력 후 이 시간 안에 한 번 더 눌러야 초기화한다. 실수로 지우는 것을 막는다
  RESET_PROMPT_TEXT: 'Press R again to reset the world', // [NEW] 첫 입력 때 보여 줄 확인 안내 문구
  RESET_DONE_TEXT: 'World reset', // [NEW] 초기화가 끝났음을 알리는 문구
  MESSAGE_DONE_DISPLAY_MS: 1500, // [NEW] 완료 문구를 보이는 시간. 읽을 만큼은 길고 화면을 오래 가리지 않게
  PARTICLES_PER_BREAK: 10,    // [NEW] 블록 하나를 부술 때 튀는 파편 수. 적으면 밋밋하고 많으면 느려진다
  PARTICLE_SIZE: 0.12,        // [NEW] 파편 정육면체 한 변(블록 단위). 블록보다 훨씬 작아야 파편처럼 보인다
  PARTICLE_LIFETIME_SEC: 1,   // [NEW] 파편이 사라지기까지의 시간(초)
  PARTICLE_GRAVITY: 15,       // [NEW] 파편에 작용하는 초당 중력 가속도. 플레이어보다 약해 둥실 떨어지는 느낌을 준다
  PARTICLE_SPEED_MIN: 1.5,    // [NEW] 파편의 최소 수평 속도. 너무 느리면 제자리에 뭉친다
  PARTICLE_SPEED_MAX: 4,      // [NEW] 파편의 최대 수평 속도. 너무 빠르면 멀리 날아가 보기 어렵다
  PARTICLE_UP_SPEED: 3,       // [NEW] 파편이 위로 튀는 최대 속도(0 ~ 이 값 사이 무작위)
  MAX_PARTICLES: 200,         // [NEW] 동시에 존재하는 파편 상한. 연속으로 부술 때 객체가 쌓여 느려지는 것을 막는다
};
