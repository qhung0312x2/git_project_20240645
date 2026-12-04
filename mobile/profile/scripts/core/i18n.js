/**
 * i18n.js — Đa ngôn ngữ Việt / Hàn, không cần thư viện.
 *
 * - Chuỗi tĩnh trong HTML: gắn data-i18n="key" (nội dung) hoặc
 *   data-i18n-attr="aria-label:key; placeholder:key2" (thuộc tính).
 * - Chuỗi trong JS: t('key', { n: 3 }) → thay {n}.
 * - Dữ liệu song ngữ trong scripts/data/*: { vi: '...', ko: '...' } → tr(value).
 * - **chữ đậm** trong bản dịch được dựng thành <strong> bằng DOM (không dùng innerHTML).
 */
import { store } from '../state.js';
import { h } from './dom.js';

export const LANGS = ['vi', 'ko'];

const dict = {
  vi: {
    'meta.title': 'Ninh Quang Hung (닝광흥) — Sinh viên Kỹ thuật Phần mềm & Developer',
    'meta.desc': 'Portfolio của Ninh Quang Hung (닝광흥), sinh viên Kỹ thuật Phần mềm tại Jangan University: dự án Spring Boot, Android, Arduino và mini-game chơi ngay trên trình duyệt.',

    'a11y.skip': 'Bỏ qua tới nội dung chính',
    'a11y.mainNav': 'Điều hướng chính',
    'a11y.home': 'Về đầu trang',
    'a11y.menuOpen': 'Mở menu',
    'a11y.menuClose': 'Đóng menu',
    'a11y.toLight': 'Chuyển sang giao diện sáng',
    'a11y.toDark': 'Chuyển sang giao diện tối',
    'a11y.soundOn': 'Bật âm thanh',
    'a11y.soundOff': 'Tắt âm thanh',
    'a11y.lang': 'Đổi ngôn ngữ sang tiếng Hàn',
    'a11y.stats': 'Thống kê nhanh',
    'a11y.skills': 'Kỹ năng',
    'a11y.filter': 'Lọc theo danh mục',
    'a11y.tech': 'Công nghệ',
    'a11y.close': 'Đóng',
    'a11y.closeGame': 'Đóng game',
    'a11y.gameFrame': 'Khung chơi game',
    'a11y.toTop': 'Lên đầu trang',
    'a11y.level': 'Mức độ: {level}',

    'nav.about': 'Giới thiệu',
    'nav.projects': 'Dự án',
    'nav.arcade': 'Arcade',
    'nav.contact': 'Liên hệ',

    'hero.badge': 'Sẵn sàng nhận dự án mới',
    'hero.hello': 'Xin chào, mình là',
    'hero.lead': 'Sinh viên Kỹ thuật Phần mềm tại Hàn Quốc, xây dựng **web full-stack với Spring Boot, ứng dụng Android và dự án Arduino** — và cả mini-game chạy mượt ngay trên trình duyệt.',
    'hero.ctaProjects': 'Xem dự án',
    'hero.ctaPlay': 'Chơi game ngay',
    'hero.stat1': 'năm học Kỹ thuật Phần mềm',
    'hero.stat2': 'dự án đã làm',
    'hero.stat3': 'mini-game chơi được',

    'about.kicker': '01 — Giới thiệu',
    'about.title': 'Về mình',
    'about.p1': 'Mình là **Ninh Quang Hung** (닝광흥), sinh viên năm 3 ngành **Kỹ thuật Phần mềm** tại 장안대학교 (Jangan University), Hàn Quốc, dự kiến tốt nghiệp tháng 3/2027.',
    'about.p2': 'Mình làm web full-stack với **Java Spring Boot, MyBatis và Oracle Database**, phát triển ứng dụng **Android bằng Java và Kotlin**, và thích biến ý tưởng thành sản phẩm chạy thật — từ bảng tin web, ứng dụng quản lý giấc ngủ đến mái hiên tự động bằng Arduino.',
    'about.p3': 'Ngoài giờ học, mình chế tạo mạch điện tử với Arduino và đủ loại cảm biến, giải Rubik 3x3 & 4x4, và đang luyện tiếng Hàn TOPIK II. Mục tiêu tiếp theo: chuyển tiếp lên đại học 4 năm tại Hàn Quốc.',
    'about.journey': 'Hành trình',
    'now.title': 'Đang học & Mục tiêu',
    'now.kind.learning': 'Đang học',
    'now.kind.milestone': 'Mốc sắp tới',
    'now.kind.goal': 'Mục tiêu',
    'now.daysLeft': 'Còn {n} ngày',
    'now.done': 'Đã hoàn thành',
    'about.levels': ['', 'Cơ bản', 'Biết dùng', 'Khá', 'Tốt', 'Thành thạo'],

    'projects.kicker': '02 — Dự án',
    'projects.title': 'Dự án & Case Study',
    'projects.search': 'Tìm dự án',
    'projects.searchPh': 'Tìm theo tên, công nghệ…',
    'projects.all': 'Tất cả',
    'projects.count': 'Hiển thị {shown}/{total} dự án',
    'projects.empty': 'Không tìm thấy dự án phù hợp. Thử từ khóa khác nhé!',
    'projects.details': 'Xem chi tiết',
    'projects.problem': 'Bài toán',
    'projects.solution': 'Giải pháp',
    'projects.stack': 'Tech stack',
    'projects.results': 'Kết quả',
    'projects.demo': 'Xem demo',
    'projects.source': 'Mã nguồn',

    'arcade.kicker': '03 — Arcade',
    'arcade.title': 'Mini-Game',
    'arcade.desc': 'Mỗi game chạy trong một khung cô lập riêng — đóng lại là dừng hẳn, không làm nặng trang.',
    'arcade.best': 'Kỷ lục: ',
    'arcade.play': 'Chơi',
    'arcade.newTab': 'Tab riêng',
    'arcade.frameTitle': 'Trò chơi {title}',

    'lb.title': 'Bảng xếp hạng',
    'lb.total': 'Tổng điểm: ',
    'lb.empty': 'Chưa có điểm nào — chơi một game để lên bảng!',
    'lb.badges': 'Huy hiệu',
    'lb.unlocked': '(đã mở khóa)',
    'lb.locked': '(chưa mở khóa)',
    'lb.badge.first': 'Tân binh',
    'lb.badge.first.desc': 'Ghi điểm ở ít nhất 1 game',
    'lb.badge.all': 'Đủ bộ',
    'lb.badge.all.desc': 'Ghi điểm ở cả {n} game',
    'lb.badge.high': 'Cao thủ',
    'lb.badge.high.desc': 'Tổng điểm đạt {total}',

    'contact.kicker': '04 — Liên hệ',
    'contact.title': 'Cùng làm gì đó nhé?',
    'contact.desc': 'Có dự án, cơ hội thực tập hay chỉ muốn chào hỏi? Gửi tin nhắn, mình phản hồi trong 24–48 giờ.',
    'contact.name': 'Họ tên',
    'contact.email': 'Email',
    'contact.message': 'Tin nhắn',
    'contact.submit': 'Gửi tin nhắn',
    'contact.sending': 'Đang gửi…',
    'contact.err.nameEmpty': 'Vui lòng nhập họ tên.',
    'contact.err.nameShort': 'Họ tên cần ít nhất 2 ký tự.',
    'contact.err.nameLong': 'Họ tên tối đa 60 ký tự.',
    'contact.err.emailEmpty': 'Vui lòng nhập email.',
    'contact.err.emailBad': 'Email chưa đúng định dạng (vd: ten@gmail.com).',
    'contact.err.msgEmpty': 'Vui lòng nhập nội dung.',
    'contact.err.msgShort': 'Nội dung cần ít nhất 10 ký tự (còn thiếu {n}).',
    'contact.err.msgLong': 'Nội dung tối đa 1000 ký tự.',
    'contact.checkFields': 'Vui lòng kiểm tra lại các ô được đánh dấu.',
    'contact.thanks': 'Cảm ơn bạn! Tin nhắn đã được gửi.',
    'contact.demoOk': '✓ (Demo) Tin nhắn hợp lệ! Cấu hình contactEndpoint trong scripts/config.js để gửi thật.',
    'contact.sentOk': '✓ Cảm ơn bạn! Mình sẽ phản hồi sớm nhất có thể.',
    'contact.failed': 'Gửi thất bại ({reason}). Bạn có thể email trực tiếp: {email}',
    'contact.timeout': 'quá thời gian',
    'contact.network': 'lỗi mạng',

    'footer.text': 'Làm bằng HTML, CSS & JavaScript thuần.',
    'footer.top': 'Lên đầu trang ↑',
  },

  ko: {
    'meta.title': '닝광흥 (Ninh Quang Hung) — 소프트웨어공학 전공 학생 & 개발자',
    'meta.desc': '장안대학교 소프트웨어공학 전공 닝광흥(Ninh Quang Hung)의 포트폴리오: Spring Boot, Android, Arduino 프로젝트와 브라우저에서 바로 즐기는 미니게임.',

    'a11y.skip': '본문으로 바로가기',
    'a11y.mainNav': '주 메뉴',
    'a11y.home': '맨 위로',
    'a11y.menuOpen': '메뉴 열기',
    'a11y.menuClose': '메뉴 닫기',
    'a11y.toLight': '라이트 모드로 전환',
    'a11y.toDark': '다크 모드로 전환',
    'a11y.soundOn': '소리 켜기',
    'a11y.soundOff': '소리 끄기',
    'a11y.lang': '베트남어로 언어 변경',
    'a11y.stats': '간단 통계',
    'a11y.skills': '기술',
    'a11y.filter': '카테고리별 필터',
    'a11y.tech': '사용 기술',
    'a11y.close': '닫기',
    'a11y.closeGame': '게임 닫기',
    'a11y.gameFrame': '게임 화면',
    'a11y.toTop': '맨 위로',
    'a11y.level': '숙련도: {level}',

    'nav.about': '소개',
    'nav.projects': '프로젝트',
    'nav.arcade': '아케이드',
    'nav.contact': '연락처',

    'hero.badge': '새 프로젝트 환영합니다',
    'hero.hello': '안녕하세요, 저는',
    'hero.lead': '한국에서 소프트웨어공학을 전공하며 **Spring Boot 풀스택 웹, Android 앱, Arduino 프로젝트**를 만들고 있습니다 — 브라우저에서 부드럽게 돌아가는 미니게임도요.',
    'hero.ctaProjects': '프로젝트 보기',
    'hero.ctaPlay': '게임 바로 하기',
    'hero.stat1': '년 소프트웨어공학 공부',
    'hero.stat2': '개 프로젝트 완성',
    'hero.stat3': '개 플레이 가능한 미니게임',

    'about.kicker': '01 — 소개',
    'about.title': '저에 대해',
    'about.p1': '저는 **닝광흥**(Ninh Quang Hung)입니다. 장안대학교 **소프트웨어공학과** 3학년이며, 2027년 3월 졸업 예정입니다.',
    'about.p2': '**Java Spring Boot, MyBatis, Oracle Database**로 풀스택 웹을 만들고, **Java와 Kotlin으로 Android 앱**을 개발합니다. 게시판 웹, 수면 관리 앱, Arduino 자동 차양까지 아이디어를 실제로 동작하는 제품으로 만드는 것을 좋아합니다.',
    'about.p3': '수업 외에는 Arduino와 다양한 센서로 전자 회로를 만들고, 3x3·4x4 루빅스 큐브를 풀며, TOPIK II를 준비하고 있습니다. 다음 목표는 한국의 4년제 대학교 편입입니다.',
    'about.journey': '걸어온 길',
    'now.title': '학습 중 & 목표',
    'now.kind.learning': '학습 중',
    'now.kind.milestone': '다가오는 일정',
    'now.kind.goal': '목표',
    'now.daysLeft': '{n}일 남음',
    'now.done': '완료',
    'about.levels': ['', '기초', '사용 가능', '중급', '능숙', '숙련'],

    'projects.kicker': '02 — 프로젝트',
    'projects.title': '프로젝트 & 케이스 스터디',
    'projects.search': '프로젝트 검색',
    'projects.searchPh': '이름, 기술로 검색…',
    'projects.all': '전체',
    'projects.count': '{total}개 중 {shown}개 프로젝트',
    'projects.empty': '조건에 맞는 프로젝트가 없습니다. 다른 키워드로 검색해 보세요!',
    'projects.details': '자세히 보기',
    'projects.problem': '문제',
    'projects.solution': '해결 방법',
    'projects.stack': '기술 스택',
    'projects.results': '결과',
    'projects.demo': '데모 보기',
    'projects.source': '소스 코드',

    'arcade.kicker': '03 — 아케이드',
    'arcade.title': '미니게임',
    'arcade.desc': '각 게임은 독립된 화면에서 실행됩니다 — 닫으면 완전히 멈추고 페이지를 무겁게 하지 않습니다.',
    'arcade.best': '최고 기록: ',
    'arcade.play': '플레이',
    'arcade.newTab': '새 탭',
    'arcade.frameTitle': '{title} 게임',

    'lb.title': '랭킹',
    'lb.total': '총점: ',
    'lb.empty': '아직 점수가 없어요 — 게임을 플레이해 보세요!',
    'lb.badges': '배지',
    'lb.unlocked': '(획득)',
    'lb.locked': '(미획득)',
    'lb.badge.first': '신입',
    'lb.badge.first.desc': '최소 1개 게임에서 점수 기록',
    'lb.badge.all': '올 클리어',
    'lb.badge.all.desc': '{n}개 게임 모두 점수 기록',
    'lb.badge.high': '고수',
    'lb.badge.high.desc': '총점 {total} 달성',

    'contact.kicker': '04 — 연락처',
    'contact.title': '함께 무언가 만들어 볼까요?',
    'contact.desc': '프로젝트, 인턴십 기회 또는 간단한 인사도 좋아요. 메시지를 보내주시면 24–48시간 안에 답장드릴게요.',
    'contact.name': '이름',
    'contact.email': '이메일',
    'contact.message': '메시지',
    'contact.submit': '메시지 보내기',
    'contact.sending': '보내는 중…',
    'contact.err.nameEmpty': '이름을 입력해 주세요.',
    'contact.err.nameShort': '이름은 2자 이상이어야 합니다.',
    'contact.err.nameLong': '이름은 최대 60자입니다.',
    'contact.err.emailEmpty': '이메일을 입력해 주세요.',
    'contact.err.emailBad': '이메일 형식이 올바르지 않습니다 (예: name@gmail.com).',
    'contact.err.msgEmpty': '내용을 입력해 주세요.',
    'contact.err.msgShort': '내용은 10자 이상이어야 합니다 ({n}자 더 필요).',
    'contact.err.msgLong': '내용은 최대 1000자입니다.',
    'contact.checkFields': '표시된 항목을 다시 확인해 주세요.',
    'contact.thanks': '감사합니다! 메시지가 전송되었습니다.',
    'contact.demoOk': '✓ (데모) 메시지가 유효합니다! 실제로 보내려면 scripts/config.js의 contactEndpoint를 설정하세요.',
    'contact.sentOk': '✓ 감사합니다! 최대한 빨리 답장드릴게요.',
    'contact.failed': '전송 실패 ({reason}). 이메일로 직접 연락해 주세요: {email}',
    'contact.timeout': '시간 초과',
    'contact.network': '네트워크 오류',

    'footer.text': '순수 HTML, CSS & JavaScript로 만들었습니다.',
    'footer.top': '맨 위로 ↑',
  },
};

export const getLang = () => store.get('lang');

/** Lấy bản dịch theo key, thay {biến}. Thiếu key ở tiếng Hàn → dùng tiếng Việt. */
export function t(key, vars) {
  const lang = getLang();
  let value = dict[lang]?.[key] ?? dict.vi[key] ?? key;
  if (typeof value === 'string' && vars) {
    value = value.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
  }
  return value;
}

/** Dữ liệu song ngữ { vi, ko } → chuỗi theo ngôn ngữ hiện tại; chuỗi thường giữ nguyên */
export function tr(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value[getLang()] ?? value.vi;
  return value;
}

/** "a **b** c" → [text, <strong>b</strong>, text] — dựng bằng DOM, an toàn */
export function rich(text) {
  return String(text).split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? h('strong', {}, part) : part));
}

/** Áp bản dịch cho mọi phần tử có data-i18n / data-i18n-attr */
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.replaceChildren(...rich(t(el.dataset.i18n)));
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    }
  });
}

/** Gọi fn mỗi khi đổi ngôn ngữ */
export function onLangChange(fn) {
  return store.subscribe((state, changed) => {
    if (changed.includes('lang')) fn(state.lang);
  });
}
