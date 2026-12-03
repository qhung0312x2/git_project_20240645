/**
 * projects.js — Danh sách dự án. Thêm dự án mới = thêm 1 object vào mảng.
 *
 * Trường bắt buộc: id, title, category, tech, summary
 * `image` (tùy chọn): { src, webp?, width, height, alt } → tự render <picture> lazy-load.
 *   Nếu không có ảnh, card hiển thị ảnh bìa gradient theo `hue` (0 KB).
 * Chuỗi song ngữ viết dạng { vi: '...', ko: '...' }; `results` là { vi: [...], ko: [...] }.
 */
export const CATEGORIES = {
  web: 'Web App',
  game: { vi: 'Game', ko: '게임' },
  mobile: { vi: 'Mobile', ko: '모바일' },
  tool: { vi: 'Công cụ', ko: '도구' },
};

export const projects = [
  {
    id: 'bus-tracker',
    title: 'Bus Tracker',
    category: 'mobile',
    year: 2025,
    hue: 200,
    tech: ['JavaScript', 'Open API', 'Geolocation'],
    summary: {
      vi: 'Ứng dụng web tra cứu giờ xe buýt theo thời gian thực từ API công cộng.',
      ko: '공공 API로 실시간 버스 도착 정보를 조회하는 웹 앱.',
    },
    problem: {
      vi: 'Người dùng phải mở nhiều ứng dụng khác nhau để biết xe buýt khi nào tới trạm gần nhất.',
      ko: '가장 가까운 정류장에 버스가 언제 오는지 알려면 여러 앱을 열어야 했습니다.',
    },
    solution: {
      vi: 'Gọi API mở của thành phố, kết hợp Geolocation để tìm trạm gần nhất và hiển thị thời gian chờ theo dạng danh sách gọn nhẹ, tối ưu cho điện thoại.',
      ko: '도시 공공 API와 Geolocation을 결합해 가장 가까운 정류장을 찾고, 대기 시간을 모바일에 최적화된 간결한 목록으로 보여줍니다.',
    },
    results: {
      vi: ['Tải trang < 1 giây trên 4G', 'Hoạt động tốt trên màn hình 360px', 'Tự làm mới dữ liệu mỗi 30 giây'],
      ko: ['4G에서 1초 이내 로딩', '360px 화면에서도 잘 동작', '30초마다 자동 새로고침'],
    },
    links: { demo: '#', repo: 'https://github.com/qhung0312x2' },
  },
  {
    id: 'calculator',
    title: 'Calculator Pro',
    category: 'tool',
    year: 2025,
    hue: 30,
    tech: ['HTML', 'CSS Grid', 'JavaScript'],
    summary: {
      vi: 'Máy tính bỏ túi hỗ trợ bàn phím, lịch sử phép tính và giao diện sáng/tối.',
      ko: '키보드 입력, 계산 기록, 라이트/다크 모드를 지원하는 계산기.',
    },
    problem: {
      vi: 'Các máy tính web phổ biến không hỗ trợ tốt thao tác bàn phím và lỗi làm tròn số thực.',
      ko: '흔한 웹 계산기는 키보드 조작이 불편하고 실수 반올림 오류가 있었습니다.',
    },
    solution: {
      vi: 'Tự viết bộ phân tích biểu thức, xử lý số thực bằng làm tròn theo độ chính xác, ánh xạ đầy đủ phím tắt.',
      ko: '수식 파서를 직접 작성하고, 정밀도 기반 반올림으로 실수를 처리하며, 단축키를 모두 지원합니다.',
    },
    results: {
      vi: ['Xử lý đúng 0.1 + 0.2 = 0.3', '100% thao tác được bằng bàn phím'],
      ko: ['0.1 + 0.2 = 0.3 정확히 계산', '100% 키보드로 조작 가능'],
    },
    links: { demo: '#', repo: 'https://github.com/qhung0312x2' },
  },
  {
    id: 'neon-dodge',
    title: 'Neon Dodge',
    category: 'game',
    year: 2026,
    hue: 280,
    tech: ['Canvas', 'Web Audio', 'JavaScript'],
    summary: {
      vi: 'Game né thiên thạch với cơ chế lướt (dash) bất tử ngắn, chơi được cả trên điện thoại.',
      ko: '짧은 무적 대시가 있는 운석 피하기 게임, 휴대폰에서도 플레이 가능.',
    },
    problem: {
      vi: 'Muốn một game phản xạ ngắn, chơi ngay trong 1 giây mà vẫn mượt 60 FPS trên điện thoại tầm trung.',
      ko: '1초 만에 시작할 수 있고 중급 휴대폰에서도 60 FPS로 부드러운 반응 게임을 원했습니다.',
    },
    solution: {
      vi: 'Game loop fixed-timestep, canvas scale theo devicePixelRatio, âm thanh tổng hợp thay cho file mp3, điều khiển bằng kéo/chạm.',
      ko: '고정 타임스텝 게임 루프, devicePixelRatio에 맞춘 캔버스, mp3 대신 합성 사운드, 드래그/터치 조작.',
    },
    results: {
      vi: ['60 FPS ổn định trên Android tầm trung', 'Tổng dung lượng < 15 KB'],
      ko: ['중급 Android에서 안정적인 60 FPS', '전체 용량 15 KB 미만'],
    },
    links: { demo: 'games/dodger/', repo: 'https://github.com/qhung0312x2' },
  },
  {
    id: 'snake',
    title: 'Neon Snake',
    category: 'game',
    year: 2026,
    hue: 140,
    tech: ['Canvas', 'JavaScript'],
    summary: {
      vi: 'Phiên bản rắn săn mồi với hàng đợi hướng đi, mồi vàng giới hạn thời gian và điều khiển vuốt.',
      ko: '방향 입력 큐, 시간 제한 황금 먹이, 스와이프 조작을 갖춘 스네이크 게임.',
    },
    problem: {
      vi: 'Game rắn cổ điển hay bị "tự cắn" khi bấm hai phím quá nhanh trong cùng một nhịp.',
      ko: '고전 스네이크는 한 틱 안에 키를 두 번 빠르게 누르면 자기 몸을 무는 문제가 있었습니다.',
    },
    solution: {
      vi: 'Dùng hàng đợi hướng (input buffer) tối đa 2 lệnh và chặn quay đầu 180°.',
      ko: '최대 2개 명령의 입력 버퍼를 사용하고 180° 역방향 전환을 막았습니다.',
    },
    results: {
      vi: ['Điều khiển chính xác kể cả khi bấm nhanh', 'Hỗ trợ vuốt trên mobile'],
      ko: ['빠르게 눌러도 정확한 조작', '모바일 스와이프 지원'],
    },
    links: { demo: 'games/snake/', repo: 'https://github.com/qhung0312x2' },
  },
  {
    id: 'portfolio',
    title: 'Portfolio + Arcade',
    category: 'web',
    year: 2026,
    hue: 250,
    tech: ['HTML', 'CSS', 'ES Modules', 'iframe sandbox'],
    summary: {
      vi: 'Chính website này: profile cá nhân tích hợp khu mini-game cô lập bằng iframe.',
      ko: '바로 이 웹사이트: iframe으로 격리된 미니게임 공간을 갖춘 개인 포트폴리오.',
    },
    problem: {
      vi: 'Kết hợp game (vòng lặp liên tục, bắt phím) với trang profile mà không làm giật trang hay xung đột phím.',
      ko: '게임(연속 루프, 키 입력)을 프로필 페이지와 합치면서 버벅임이나 키 충돌이 없어야 했습니다.',
    },
    solution: {
      vi: 'Mỗi game là một trang độc lập chạy trong iframe, giao tiếp với trang chính qua postMessage có kiểm tra origin.',
      ko: '각 게임은 iframe 안의 독립 페이지로 실행되며, origin을 검사하는 postMessage로 메인 페이지와 통신합니다.',
    },
    results: {
      vi: ['Lighthouse Performance 95+', 'Không framework, không bước build', 'Song ngữ Việt – Hàn'],
      ko: ['Lighthouse Performance 95+', '프레임워크·빌드 과정 없음', '베트남어 – 한국어 이중 언어'],
    },
    links: { demo: '#top', repo: 'https://github.com/qhung0312x2' },
  },
  {
    id: 'todo',
    title: 'Focus Todo',
    category: 'web',
    year: 2024,
    hue: 340,
    tech: ['JavaScript', 'localStorage', 'Drag & Drop'],
    summary: {
      vi: 'Danh sách việc cần làm kèm hẹn giờ Pomodoro, kéo thả sắp xếp và lưu offline.',
      ko: '뽀모도로 타이머, 드래그 정렬, 오프라인 저장을 지원하는 할 일 목록.',
    },
    problem: {
      vi: 'Cần một công cụ quản lý việc thật đơn giản, không cần tài khoản.',
      ko: '계정 없이 쓸 수 있는 아주 간단한 할 일 관리 도구가 필요했습니다.',
    },
    solution: {
      vi: 'Lưu toàn bộ dữ liệu vào localStorage, hỗ trợ kéo thả bằng Pointer Events cho cả chuột và cảm ứng.',
      ko: '모든 데이터를 localStorage에 저장하고, Pointer Events로 마우스와 터치 드래그를 모두 지원합니다.',
    },
    results: {
      vi: ['Dùng offline hoàn toàn', 'Không cần đăng nhập'],
      ko: ['완전한 오프라인 사용', '로그인 불필요'],
    },
    links: { demo: '#', repo: 'https://github.com/qhung0312x2' },
  },
];
