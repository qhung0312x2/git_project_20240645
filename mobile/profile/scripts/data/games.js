/**
 * games.js — Danh mục mini-game trong khu Arcade.
 *
 * Thêm game mới:
 *   1. Tạo thư mục games/<id>/ với index.html + game.js (copy từ game có sẵn)
 *   2. Thêm 1 object vào mảng dưới đây (id phải trùng với id truyền vào GameShell)
 */
export const games = [
  {
    id: 'dodger',
    title: 'Neon Dodge',
    icon: 'comet',
    hue: 280,
    path: 'games/dodger/',
    description: 'Né thiên thạch, nhặt ngọc năng lượng, lướt xuyên vật cản đúng lúc để sống sót lâu nhất.',
    controls: [['←', '→'], ['A', 'D'], ['Space']],
    controlsHint: 'di chuyển · Space để lướt · Mobile: kéo ngón tay',
  },
  {
    id: 'snake',
    title: 'Neon Snake',
    icon: 'snake',
    hue: 140,
    path: 'games/snake/',
    description: 'Rắn săn mồi phiên bản neon: ăn mồi để dài ra, mồi vàng cho nhiều điểm nhưng biến mất nhanh.',
    controls: [['↑', '↓', '←', '→'], ['W', 'A', 'S', 'D']],
    controlsHint: 'đổi hướng · Mobile: vuốt hoặc D-pad',
  },
];
