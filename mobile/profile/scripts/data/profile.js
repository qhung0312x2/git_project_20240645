/**
 * profile.js — Dữ liệu cá nhân. Sửa file này để cập nhật nội dung, không cần đụng tới HTML.
 * level: 1–5 · icon: tên symbol SVG trong index.html (i-<tên>), không dùng emoji
 * Chuỗi song ngữ viết dạng { vi: '...', ko: '...' }; chuỗi giống nhau ở 2 ngôn ngữ thì để chuỗi thường.
 */
export const skills = [
  {
    group: 'Web & Backend',
    icon: 'server',
    items: [
      { name: 'Java / Spring Boot', level: 4 },
      { name: 'Spring MVC · MyBatis', level: 4 },
      { name: 'Oracle Database', level: 3 },
      { name: 'Thymeleaf · JSP', level: 3 },
      { name: 'HTML · CSS · JavaScript', level: 4 },
      { name: 'React · Bootstrap', level: 2 },
    ],
  },
  {
    group: 'Mobile',
    icon: 'phone',
    items: [
      { name: 'Android (Java)', level: 4 },
      { name: 'Kotlin · Jetpack Compose', level: 3 },
      { name: 'Firebase · Firestore', level: 3 },
    ],
  },
  {
    group: { vi: 'Phần cứng & Hệ thống', ko: '하드웨어 & 시스템' },
    icon: 'cpu',
    items: [
      { name: { vi: 'Arduino · Cảm biến', ko: 'Arduino · 센서' }, level: 4 },
      { name: 'Linux shell', level: 3 },
      { name: { vi: 'Mạng Cisco', ko: 'Cisco 네트워크' }, level: 2 },
      { name: { vi: 'Bảo mật thông tin', ko: '정보 보안' }, level: 2 },
    ],
  },
  {
    group: { vi: 'Công cụ', ko: '도구' },
    icon: 'wrench',
    items: [
      { name: 'Git / GitHub', level: 3 },
      { name: 'Claude Code · Cursor · Copilot', level: 4 },
      { name: 'Android Studio · Eclipse · VS Code', level: 4 },
      { name: 'Supabase · Google Cloud', level: 2 },
    ],
  },
];

export const timeline = [
  {
    period: { vi: '09/2027 (mục tiêu)', ko: '2027.09 (목표)' },
    title: { vi: 'Chuyển tiếp lên đại học 4 năm', ko: '4년제 대학교 편입' },
    org: { vi: 'Hàn Quốc', ko: '한국' },
    desc: {
      vi: 'Sau khi tốt nghiệp tháng 3/2027, nộp hồ sơ chuyển tiếp (편입) để học tiếp chương trình cử nhân.',
      ko: '2027년 3월 졸업 후 학사 과정을 이어가기 위해 4년제 대학교 편입을 준비하고 있습니다.',
    },
  },
  {
    period: '2026',
    title: { vi: 'Dự án Spring Boot, Android & Arduino', ko: 'Spring Boot, Android & Arduino 프로젝트' },
    org: { vi: 'Dự án cá nhân & trên lớp', ko: '개인 및 수업 프로젝트' },
    desc: {
      vi: 'Bảng tin web SBoot-BBS (Spring Boot, MyBatis, Oracle), ứng dụng quản lý giấc ngủ GTS (Kotlin, Firebase), mái hiên tự động bằng Arduino và trang portfolio này.',
      ko: '게시판 웹 SBoot-BBS(Spring Boot, MyBatis, Oracle), 수면 관리 앱 GTS(Kotlin, Firebase), Arduino 자동 차양, 그리고 이 포트폴리오 사이트.',
    },
  },
  {
    period: '2025',
    title: { vi: 'Bắt đầu với full-stack & Android', ko: '풀스택 & Android 시작' },
    org: { vi: 'Tự học & trên lớp', ko: '독학 및 수업' },
    desc: {
      vi: 'Làm quen Java Spring, Oracle Database và Android Studio; hoàn thành game Tic Tac Toe Android hỗ trợ bàn cờ 3x3, 9x9 và chế độ đấu với máy.',
      ko: 'Java Spring, Oracle Database, Android Studio를 익히고 3x3·9x9 보드와 AI 대전을 지원하는 Android 틱택토 게임을 완성했습니다.',
    },
  },
  {
    period: '2024 — 03/2027',
    title: { vi: 'Sinh viên Kỹ thuật Phần mềm (hệ 3 năm)', ko: '소프트웨어공학과 재학 (3년제)' },
    org: { vi: '장안대학교 · Jangan University, Hàn Quốc', ko: '장안대학교 (Jangan University)' },
    desc: {
      vi: 'Học lập trình Java, web, Android, cơ sở dữ liệu, mạng và bảo mật thông tin. Hiện đang ở học kỳ cuối năm 3.',
      ko: 'Java, 웹, Android, 데이터베이스, 네트워크, 정보 보안을 배우고 있으며 현재 3학년 마지막 학기입니다.',
    },
  },
];
