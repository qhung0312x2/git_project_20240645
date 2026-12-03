/**
 * about.js — Render kỹ năng & timeline từ dữ liệu (render lại khi đổi ngôn ngữ).
 */
import { h, icon } from '../core/dom.js';
import { t, tr, onLangChange } from '../core/i18n.js';
import { skills, timeline } from '../data/profile.js';
import { observeReveal } from './ui.js';

function render({ visible = false } = {}) {
  const skillsRoot = document.getElementById('skills-list');
  const timelineRoot = document.getElementById('timeline');
  const levels = t('about.levels');

  skillsRoot.replaceChildren(
    ...skills.map((group) =>
      h('div', { class: 'skill-group spotlight' },
        h('h3', {}, h('span', { class: 'skill-icon' }, icon(group.icon)), tr(group.group)),
        h('ul', {},
          group.items.map((skill) =>
            h('li', {},
              tr(skill.name),
              h('span', { class: 'skill-level', role: 'img', 'aria-label': t('a11y.level', { level: levels[skill.level] }) },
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
      // Đổi ngôn ngữ: hiện ngay, không chạy lại hiệu ứng xuất hiện
      h('li', { class: visible ? 'reveal is-visible' : 'reveal' },
        h('span', { class: 'period' }, tr(item.period)),
        h('h4', {}, tr(item.title)),
        h('p', { class: 'org' }, tr(item.org)),
        h('p', {}, tr(item.desc))
      )
    )
  );
}

export function initAbout() {
  render();
  onLangChange(() => {
    render({ visible: true });
    observeReveal(document.getElementById('timeline'));
  });
}
