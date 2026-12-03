/**
 * projects.js — Danh sách dự án. Thêm dự án mới = thêm 1 object vào mảng.
 *
 * Trường bắt buộc: id, title, category, tech, summary
 * `image` (tùy chọn): { src, webp?, width, height, alt } → tự render <picture> lazy-load.
 *   Nếu không có ảnh, card hiển thị ảnh bìa gradient theo `hue` (0 KB).
 */
export const CATEGORIES = {
  web: 'Web App',
  game: 'Game',
  mobile: 'Mobile',
  tool: 'Công cụ',
};

export const projects = [
  {
    id: 'bus-tracker',
    title: 'Bus Tracker',
    category: 'mobile',
    year: 2025,
    hue: 200,
    tech: ['JavaScript', 'Open API', 'Geolocation'],
    summary: 'Ứng dụng web tra cứu giờ xe buýt theo thời gian thực từ API công cộng.',
    problem: 'Người dùng phải mở nhiều ứng dụng khác nhau để biết xe buýt khi nào tới trạm gần nhất.',
    solution: 'Gọi API mở của thành phố, kết hợp Geolocation để tìm trạm gần nhất và hiển thị thời gian chờ theo dạng danh sách gọn nhẹ, tối ưu cho điện thoại.',
    results: ['Tải trang < 1 giây trên 4G', 'Hoạt động tốt trên màn hình 360px', 'Tự làm mới dữ liệu mỗi 30 giây'],
    links: { demo: '#', repo: 'https://github.com/username' },
  },
  {
    id: 'calculator',
    title: 'Calculator Pro',
    category: 'tool',
    year: 2025,
    hue: 30,
    tech: ['HTML', 'CSS Grid', 'JavaScript'],
    summary: 'Máy tính bỏ túi hỗ trợ bàn phím, lịch sử phép tính và giao diện sáng/tối.',
    problem: 'Các máy tính web phổ biến không hỗ trợ tốt thao tác bàn phím và lỗi làm tròn số thực.',
    solution: 'Tự viết bộ phân tích biểu thức, xử lý số thực bằng làm tròn theo độ chính xác, ánh xạ đầy đủ phím tắt.',
    results: ['Xử lý đúng 0.1 + 0.2 = 0.3', '100% thao tác được bằng bàn phím'],
    links: { demo: '#', repo: 'https://github.com/username' },
  },
  {
    id: 'neon-dodge',
    title: 'Neon Dodge',
    category: 'game',
    year: 2026,
    hue: 280,
    tech: ['Canvas', 'Web Audio', 'JavaScript'],
    summary: 'Game né thiên thạch với cơ chế lướt (dash) bất tử ngắn, chơi được cả trên điện thoại.',
    problem: 'Muốn một game phản xạ ngắn, chơi ngay trong 1 giây mà vẫn mượt 60 FPS trên điện thoại tầm trung.',
    solution: 'Game loop fixed-timestep, canvas scale theo devicePixelRatio, âm thanh tổng hợp thay cho file mp3, điều khiển bằng kéo/chạm.',
    results: ['60 FPS ổn định trên Android tầm trung', 'Tổng dung lượng < 15 KB'],
    links: { demo: 'games/dodger/', repo: 'https://github.com/username' },
  },
  {
    id: 'snake',
    title: 'Neon Snake',
    category: 'game',
    year: 2026,
    hue: 140,
    tech: ['Canvas', 'JavaScript'],
    summary: 'Phiên bản rắn săn mồi với hàng đợi hướng đi, mồi vàng giới hạn thời gian và điều khiển vuốt.',
    problem: 'Game rắn cổ điển hay bị "tự cắn" khi bấm hai phím quá nhanh trong cùng một nhịp.',
    solution: 'Dùng hàng đợi hướng (input buffer) tối đa 2 lệnh và chặn quay đầu 180°.',
    results: ['Điều khiển chính xác kể cả khi bấm nhanh', 'Hỗ trợ vuốt trên mobile'],
    links: { demo: 'games/snake/', repo: 'https://github.com/username' },
  },
  {
    id: 'portfolio',
    title: 'Portfolio + Arcade',
    category: 'web',
    year: 2026,
    hue: 250,
    tech: ['HTML', 'CSS', 'ES Modules', 'iframe sandbox'],
    summary: 'Chính website này: profile cá nhân tích hợp khu mini-game cô lập bằng iframe.',
    problem: 'Kết hợp game (vòng lặp liên tục, bắt phím) với trang profile mà không làm giật trang hay xung đột phím.',
    solution: 'Mỗi game là một trang độc lập chạy trong iframe, giao tiếp với trang chính qua postMessage có kiểm tra origin.',
    results: ['Lighthouse Performance 95+', 'Không framework, không bước build'],
    links: { demo: '#top', repo: 'https://github.com/username' },
  },
  {
    id: 'todo',
    title: 'Focus Todo',
    category: 'web',
    year: 2024,
    hue: 340,
    tech: ['JavaScript', 'localStorage', 'Drag & Drop'],
    summary: 'Danh sách việc cần làm kèm hẹn giờ Pomodoro, kéo thả sắp xếp và lưu offline.',
    problem: 'Cần một công cụ quản lý việc thật đơn giản, không cần tài khoản.',
    solution: 'Lưu toàn bộ dữ liệu vào localStorage, hỗ trợ kéo thả bằng Pointer Events cho cả chuột và cảm ứng.',
    results: ['Dùng offline hoàn toàn', 'Không cần đăng nhập'],
    links: { demo: '#', repo: 'https://github.com/username' },
  },
];
