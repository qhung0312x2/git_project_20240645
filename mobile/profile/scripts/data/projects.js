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
  iot: 'IoT',
  tool: { vi: 'Công cụ', ko: '도구' },
};

const GITHUB = 'https://github.com/qhung0312x2';

/*
 * TODO(nháp): các dự án dưới đây (trừ Bus app và 3 dự án cuối) mới chỉ có tóm tắt,
 * công nghệ suy ra từ tên. Cần bổ sung: year, tech chính xác, problem/solution/results, link repo.
 * problem/solution/results/year là tùy chọn: thiếu thì modal tự ẩn mục đó.
 */
export const projects = [
  {
    id: 'gyeonggi-bus',
    title: 'Gyeonggi Bus Arrival',
    category: 'web',
    year: 2026,
    hue: 200,
    tech: ['JavaScript', 'Fetch API', 'AbortController', 'localStorage', 'Public Data API'],
    summary: {
      vi: 'Bảng thông tin xe buýt Gyeonggi-do: xem xe sắp tới ở các trạm hay dùng, dữ liệu thật từ API công cộng.',
      ko: '경기도 버스 도착 안내판: 자주 찾는 정류장의 도착 정보를 공공데이터 API로 보여줍니다.',
    },
    problem: {
      vi: 'Muốn xem nhanh xe sắp tới ở vài trạm quen mà không phải tìm lại trạm mỗi lần; API công cộng lại có lúc lỗi hoặc trả XML thay vì JSON.',
      ko: '자주 가는 정류장의 도착 정보를 매번 검색하지 않고 바로 보고 싶었고, 공공 API는 가끔 오류가 나거나 JSON 대신 XML을 반환했습니다.',
    },
    solution: {
      vi: 'Lưu danh sách trạm yêu thích vào localStorage, gọi API Gyeonggi-do qua data.go.kr, đọc được cả JSON lẫn XML. Đổi trạm thì hủy yêu cầu cũ bằng AbortController. Khi API lỗi, có thể chuyển sang dữ liệu mẫu.',
      ko: '즐겨찾는 정류장을 localStorage에 저장하고, data.go.kr의 경기도 API를 호출해 JSON과 XML을 모두 처리합니다. 정류장을 바꾸면 AbortController로 이전 요청을 취소하고, API 오류 시 샘플 데이터로 전환할 수 있습니다.',
    },
    results: {
      vi: ['Hai chế độ: dữ liệu mẫu và thời gian thực', 'So sánh giờ xe tới với thời gian đi bộ ra trạm', 'Giao diện sáng/tối'],
      ko: ['샘플 / 실시간 데이터 두 가지 모드', '버스 도착 시간과 정류장까지 도보 시간 비교', '라이트/다크 테마'],
    },
    links: { demo: 'https://gyeonggi-bus.vercel.app/', repo: `${GITHUB}/git_project_20240645/tree/main/mobile/14rd` },
  },
  {
    id: 'travel',
    title: '여행',
    category: 'web',
    hue: 150,
    tech: ['HTML', 'CSS', 'JavaScript', 'Node.js', 'Open API'],
    summary: {
      vi: 'Trang du lịch Gyeonggi-do: xem địa điểm tham quan và nhà hàng du lịch từ Open API công cộng.',
      ko: '경기도 관광지와 관광식당을 공공 Open API로 보여주는 여행 웹페이지.',
    },
    links: { demo: 'https://gyeonggi-travel.vercel.app/', repo: `${GITHUB}/git_project_20240645/tree/main/mobile/14rd` },
  },
  {
    id: 'techreview',
    title: 'TechReview',
    category: 'web',
    year: 2026,
    hue: 20,
    tech: ['HTML', 'CSS', 'JavaScript', 'localStorage'],
    summary: {
      vi: 'Trang web chia sẻ và đánh giá sản phẩm công nghệ.',
      ko: 'IT 제품 리뷰를 공유하는 웹사이트.',
    },
    problem: {
      vi: 'Muốn một nơi gọn để ghi lại và so sánh đánh giá sản phẩm công nghệ mà không cần máy chủ hay tài khoản.',
      ko: '서버나 계정 없이 IT 제품 리뷰를 간단히 기록하고 비교할 수 있는 공간이 필요했습니다.',
    },
    solution: {
      vi: 'Site tĩnh JavaScript thuần: thêm sản phẩm, viết đánh giá 1–5 sao, tính điểm trung bình, tìm kiếm, lọc danh mục và sắp xếp. Dữ liệu lưu trong localStorage; nội dung người dùng nhập được hiển thị bằng textContent để tránh chèn mã.',
      ko: '순수 JavaScript 정적 사이트: 제품 추가, 1~5점 리뷰 작성, 평균 점수 계산, 검색·카테고리 필터·정렬. 데이터는 localStorage에 저장하고, 사용자 입력은 textContent로 표시해 코드 삽입을 막습니다.',
    },
    results: {
      vi: ['Không framework, không bước build', 'Chạy offline, không cần máy chủ', 'Giao diện sáng/tối theo hệ thống'],
      ko: ['프레임워크·빌드 과정 없음', '서버 없이 오프라인 동작', '시스템 설정에 따른 라이트/다크 테마'],
    },
    links: { demo: 'techreview/', repo: `${GITHUB}/git_project_20240645/tree/main/mobile/profile/techreview` },
  },
  {
    id: 'topik',
    title: 'Topik AI Coach',
    category: 'web',
    year: 2026,
    hue: 320,
    tech: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Supabase', 'Gemini API'],
    summary: {
      vi: 'Hệ thống web luyện thi TOPIK có trợ lý học tập AI Coach (TOPIK Mind): luyện đề, chấm bài viết, từ điển và sổ từ vựng.',
      ko: 'AI 학습 도우미(TOPIK Mind)가 있는 TOPIK 시험 대비 웹 시스템: 문제 풀이, 쓰기 채점, 사전, 어휘 노트.',
    },
    problem: {
      vi: 'Đang ôn TOPIK II nhưng tài liệu nằm rải rác (đề, từ vựng, ngữ pháp, bài viết) và không có ai chấm, góp ý ngay khi luyện.',
      ko: 'TOPIK II를 준비하면서 문제, 어휘, 문법, 쓰기 자료가 흩어져 있고 연습 중에 바로 채점·피드백을 받기 어려웠습니다.',
    },
    solution: {
      vi: 'Web app Next.js (App Router, TypeScript, Tailwind) với Supabase cho đăng nhập, PostgreSQL và RLS để dữ liệu gắn với từng tài khoản. Gemini API cung cấp AI Coach, sinh đề luyện, chấm bài viết và tra từ điển; sổ từ ôn theo SRS. Có lộ trình theo cấp mục tiêu, thi thử, bảng xếp hạng và thư viện từ vựng, ngữ pháp theo cấp TOPIK 1-6.',
      ko: 'Next.js(App Router, TypeScript, Tailwind) 웹 앱으로, Supabase의 로그인·PostgreSQL·RLS로 계정별 데이터를 분리합니다. Gemini API로 AI 코치, 연습 문제 생성, 쓰기 채점, 사전 검색을 제공하고 어휘 노트는 SRS로 복습합니다. 목표 급수별 학습 로드맵, 모의고사, 순위표, TOPIK 1~6급 어휘·문법 라이브러리도 있습니다.',
    },
    results: {
      vi: ['Thư viện 3.280 từ vựng và 214 mẫu ngữ pháp theo cấp TOPIK 1-6', 'Chấm bài viết, sinh đề luyện và tra từ bằng AI', 'Đăng nhập và dữ liệu riêng từng tài khoản (Supabase Auth + RLS)'],
      ko: ['TOPIK 1~6급 어휘 3,280개와 문법 214개 라이브러리', 'AI 쓰기 채점, 문제 생성, 단어 검색', '로그인과 계정별 데이터 분리(Supabase Auth + RLS)'],
    },
    links: { demo: 'https://topik-ai-coach.vercel.app', repo: `${GITHUB}/Topik-AI-Coach` },
  },
  {
    id: 'gts-sleep',
    title: 'GTS Sleep',
    category: 'mobile',
    hue: 235,
    tech: ['Android'],
    summary: {
      vi: 'Ứng dụng Android hỗ trợ theo dõi và cải thiện giấc ngủ.',
      ko: '수면 관리를 돕는 Android 앱.',
    },
    links: { repo: GITHUB },
  },
  {
    id: 'cinemay',
    title: 'cineMay',
    category: 'web',
    hue: 50,
    tech: ['HTML', 'CSS', 'JavaScript', 'localStorage'],
    summary: {
      vi: 'Website khám phá, tìm kiếm và xem thử phim.',
      ko: '영화를 탐색하고 검색하며 미리 볼 수 있는 웹사이트.',
    },
    links: { demo: 'https://cinemay-xi.vercel.app/phim/', repo: `${GITHUB}/git_project_20240645/tree/main/mobile/11rd` },
  },
  {
    id: 'smart-awning',
    title: 'Smart Awning',
    category: 'iot',
    hue: 100,
    tech: ['Arduino', 'C++'],
    summary: {
      vi: 'Mái che thông minh điều khiển bằng Arduino, tự đóng/mở theo cảm biến.',
      ko: '센서에 따라 자동으로 펴지고 접히는 Arduino 스마트 차양.',
    },
    links: { repo: GITHUB },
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
];
