/**
 * games.js — Danh mục mini-game trong khu Arcade.
 *
 * Thêm game mới:
 *   1. Tạo thư mục games/<id>/ với index.html + game.js (copy từ game có sẵn)
 *   2. Thêm 1 object vào mảng dưới đây (id phải trùng với id truyền vào GameShell)
 * Chuỗi song ngữ viết dạng { vi: '...', ko: '...' }.
 */
export const games = [
  {
    id: 'dodger',
    title: 'Neon Dodge',
    icon: 'comet',
    hue: 280,
    path: 'games/dodger/',
    description: {
      vi: 'Né thiên thạch, nhặt ngọc năng lượng, lướt xuyên vật cản đúng lúc để sống sót lâu nhất.',
      ko: '운석을 피하고 에너지 보석을 모으며, 타이밍 맞춰 대시로 장애물을 통과해 최대한 오래 살아남으세요.',
    },
    controls: [['←', '→'], ['A', 'D'], ['Space']],
    controlsHint: {
      vi: 'di chuyển · Space để lướt · Mobile: kéo ngón tay',
      ko: '이동 · Space로 대시 · 모바일: 손가락 드래그',
    },
  },
  {
    id: 'snake',
    title: 'Neon Snake',
    icon: 'snake',
    hue: 140,
    path: 'games/snake/',
    description: {
      vi: 'Rắn săn mồi phiên bản neon: ăn mồi để dài ra, mồi vàng cho nhiều điểm nhưng biến mất nhanh.',
      ko: '네온 스네이크: 먹이를 먹고 길어지세요. 황금 먹이는 점수가 높지만 금방 사라집니다.',
    },
    controls: [['↑', '↓', '←', '→'], ['W', 'A', 'S', 'D']],
    controlsHint: {
      vi: 'đổi hướng · Mobile: vuốt hoặc D-pad',
      ko: '방향 전환 · 모바일: 스와이프 또는 D-pad',
    },
  },
  {
    id: 'breakout',
    title: 'Neon Breakout',
    icon: 'bricks',
    hue: 200,
    path: 'games/breakout/',
    description: {
      vi: 'Phá gạch neon qua từng màn: đỡ bóng bằng thanh trượt, hứng vật phẩm để có thanh dài, thêm bóng hoặc bóng xuyên gạch.',
      ko: '네온 벽돌깨기: 패들로 공을 받아 벽돌을 부수고, 아이템으로 패들 확장·멀티볼·관통볼을 얻으세요.',
    },
    controls: [['←', '→'], ['A', 'D'], ['Space']],
    controlsHint: {
      vi: 'di chuyển · Space để phóng bóng · Mobile: kéo ngón tay',
      ko: '이동 · Space로 공 발사 · 모바일: 손가락 드래그',
    },
  },
  {
    id: 'stack',
    title: 'Neon Stack',
    icon: 'stack',
    hue: 30,
    path: 'games/stack/',
    description: {
      vi: 'Xếp tháp neon một chạm: thả khối đúng lúc, phần thừa bị cắt mất. Thả trùng khít để nối combo PERFECT.',
      ko: '원터치 네온 타워: 타이밍 맞춰 블록을 떨어뜨리세요. 삐져나온 부분은 잘려 나가고, 딱 맞추면 PERFECT 콤보!',
    },
    controls: [['Space'], ['↓']],
    controlsHint: {
      vi: 'thả khối · Mobile: chạm màn hình',
      ko: '블록 놓기 · 모바일: 화면 터치',
    },
  },
];
