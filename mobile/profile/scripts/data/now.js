/**
 * now.js — "Đang học & Mục tiêu": hiện tại và tương lai của chủ trang.
 * Sửa file này khi có thay đổi, không cần đụng tới HTML hay module.
 *
 * Mỗi mục: { kind, icon, title, status?, date?, dateLabel?, desc }
 *   kind: 'learning' | 'milestone' | 'goal' → quyết định nhãn nhỏ phía trên (xem i18n `now.kind.*`)
 *   date (tùy chọn, 'YYYY-MM-DD'): có thì card tự tính "còn N ngày" so với hôm nay
 *   dateLabel (tùy chọn): chuỗi ngày hiển thị cho người đọc, vd '03/2027'
 *   icon: tên symbol SVG trong index.html (i-<tên>)
 * Chuỗi song ngữ viết dạng { vi: '...', ko: '...' }.
 */
export const now = [
  {
    kind: 'learning',
    icon: 'book',
    title: 'TOPIK II',
    status: { vi: 'Đang luyện', ko: '준비 중' },
    desc: {
      vi: 'Luyện tiếng Hàn để đạt chứng chỉ TOPIK cấp cao phục vụ chuyển tiếp đại học.',
      ko: '대학교 편입을 위해 TOPIK 고급 자격 취득을 준비하고 있습니다.',
    },
  },
  {
    kind: 'milestone',
    icon: 'flag',
    title: { vi: 'Tốt nghiệp', ko: '졸업' },
    date: '2027-03-31',
    dateLabel: '03/2027',
    desc: {
      vi: 'Hoàn thành chương trình Kỹ thuật Phần mềm tại Jangan University.',
      ko: '장안대학교 소프트웨어공학과 과정을 마칩니다.',
    },
  },
  {
    kind: 'goal',
    icon: 'target',
    title: { vi: 'Chuyển tiếp đại học 4 năm', ko: '4년제 대학교 편입' },
    status: { vi: 'Mục tiêu tiếp theo', ko: '다음 목표' },
    desc: {
      vi: 'Chuyển tiếp lên đại học 4 năm tại Hàn Quốc để học sâu hơn về phần mềm.',
      ko: '한국의 4년제 대학교로 편입해 소프트웨어를 더 깊이 공부하고 싶습니다.',
    },
  },
];
