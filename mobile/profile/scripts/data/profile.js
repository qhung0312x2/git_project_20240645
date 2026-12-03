/**
 * profile.js — Dữ liệu cá nhân. Sửa file này để cập nhật nội dung, không cần đụng tới HTML.
 * level: 1–5 · icon: tên symbol SVG trong index.html (i-<tên>), không dùng emoji
 */
export const skills = [
  {
    group: 'Frontend',
    icon: 'palette',
    items: [
      { name: 'HTML5 / Semantic', level: 5 },
      { name: 'CSS3 / Responsive', level: 5 },
      { name: 'JavaScript (ES2023)', level: 4 },
      { name: 'TypeScript', level: 3 },
      { name: 'React', level: 3 },
    ],
  },
  {
    group: 'Game & Đồ họa',
    icon: 'gamepad',
    items: [
      { name: 'HTML5 Canvas', level: 4 },
      { name: 'Game loop / Physics', level: 3 },
      { name: 'Web Audio API', level: 3 },
    ],
  },
  {
    group: 'Công cụ & Khác',
    icon: 'wrench',
    items: [
      { name: 'Git / GitHub', level: 4 },
      { name: 'Figma', level: 3 },
      { name: 'Node.js', level: 3 },
      { name: 'Firebase', level: 2 },
    ],
  },
];

export const timeline = [
  {
    period: '2024 — nay',
    title: 'Sinh viên Công nghệ Thông tin',
    org: 'Trường Đại học XYZ',
    desc: 'Tập trung vào phát triển web, lập trình di động và tương tác người–máy.',
  },
  {
    period: '2025',
    title: 'Frontend Intern',
    org: 'Công ty ABC',
    desc: 'Xây dựng component UI, tối ưu Lighthouse từ 62 lên 95 điểm cho trang landing.',
  },
  {
    period: '2023',
    title: 'Bắt đầu tự học lập trình',
    org: 'Tự học',
    desc: 'Làm website đầu tiên, rồi nghiện luôn việc làm game nhỏ bằng JavaScript.',
  },
];
