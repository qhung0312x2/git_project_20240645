/**
 * about.js — Render kỹ năng & timeline từ dữ liệu.
 */
import { h, icon } from '../core/dom.js';
import { skills, timeline } from '../data/profile.js';

const LEVEL_LABEL = ['', 'Cơ bản', 'Biết dùng', 'Khá', 'Tốt', 'Thành thạo'];

export function initAbout() {
  const skillsRoot = document.getElementById('skills-list');
  const timelineRoot = document.getElementById('timeline');

  skillsRoot.replaceChildren(
    ...skills.map((group) =>
      h('div', { class: 'skill-group spotlight' },
        h('h3', {}, h('span', { class: 'skill-icon' }, icon(group.icon)), group.group),
        h('ul', {},
          group.items.map((skill) =>
            h('li', {},
              skill.name,
              h('span', { class: 'skill-level', role: 'img', 'aria-label': `Mức độ: ${LEVEL_LABEL[skill.level]}` },
                Array.from({ length: 5 }, (_, i) => h('i', { class: i < skill.level ? 'on' : '' }))
              )
            )
          )
        )
      )
    )
  );

  timelineRoot.replaceChildren(
    ...timeline.map((item) =>
      h('li', { class: 'reveal' },
        h('span', { class: 'period' }, item.period),
        h('h4', {}, item.title),
        h('p', { class: 'org' }, item.org),
        h('p', {}, item.desc)
      )
    )
  );
}
