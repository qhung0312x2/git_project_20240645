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
];
