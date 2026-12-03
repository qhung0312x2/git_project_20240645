/**
 * projects.js — Danh sách dự án: lọc theo danh mục, tìm kiếm, modal chi tiết.
 */
import { h, icon, debounce } from '../core/dom.js';
import { t, tr, onLangChange } from '../core/i18n.js';
import { projects, CATEGORIES } from '../data/projects.js';
import { observeReveal, lockScroll } from './ui.js';
import { withViewTransition } from './motion.js';
import { sfx } from '../../shared/audio.js';

/** Bỏ dấu tiếng Việt để tìm "do an" vẫn ra "đồ án" */
const normalize = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

/** Gộp mọi bản dịch của một giá trị song ngữ → tìm bằng tiếng Việt hay tiếng Hàn đều ra */
const allLangs = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : [v]);

// Tạo sẵn chuỗi tìm kiếm cho từng dự án (làm 1 lần, không lặp lại khi gõ)
const searchIndex = new Map(
  projects.map((p) => [p.id, normalize(
    [p.title, ...allLangs(p.summary), ...allLangs(CATEGORIES[p.category]), ...p.tech].join(' ')
  )])
);

let openProject = null;

const filterState = { category: 'all', query: '' };

function renderCover(project) {
  const cover = h('div', { class: 'project-cover', style: { '--hue': project.hue ?? 250 } });
  if (project.image) {
    const { src, webp, width, height, alt = '' } = project.image;
    // <picture>: trình duyệt tự chọn WebP nếu hỗ trợ; width/height giữ chỗ → không CLS
    cover.append(
      h('picture', {},
        webp && h('source', { srcset: webp, type: 'image/webp' }),
        h('img', { src, width, height, alt, loading: 'lazy', decoding: 'async' })
      )
    );
  } else {
    cover.append(h('span', { class: 'cover-label', 'aria-hidden': 'true' }, `</${project.title}>`));
  }
  return cover;
}

function renderCard(project, animated = false) {
  // Khi lọc: card hiện ngay + có view-transition-name để trượt mượt tới vị trí mới
  const props = animated
    ? { class: 'project-card spotlight reveal is-visible', style: { 'view-transition-name': `pc-${project.id}` } }
    : { class: 'project-card spotlight reveal' };
  return h('article', { ...props, 'aria-labelledby': `p-${project.id}` },
    renderCover(project),
    h('div', { class: 'project-body' },
      h('div', { class: 'project-meta' },
        h('span', { class: 'tag' }, tr(CATEGORIES[project.category]) ?? project.category),
        h('span', {}, project.year)
      ),
      h('h3', { id: `p-${project.id}` }, project.title),
      h('p', {}, tr(project.summary)),
      h('ul', { class: 'tech-list', 'aria-label': t('a11y.tech') }, project.tech.map((tech) => h('li', {}, tech))),
      h('button', {
        class: 'btn btn-ghost btn-sm', type: 'button',
        dataset: { projectId: project.id },
        'aria-haspopup': 'dialog',
      }, t('projects.details'))
    )
  );
}

function renderFilters(root) {
  const counts = projects.reduce((acc, p) => ({ ...acc, [p.category]: (acc[p.category] ?? 0) + 1 }), {});
  const options = [['all', `${t('projects.all')} (${projects.length})`],
    ...Object.keys(counts).map((key) => [key, `${tr(CATEGORIES[key]) ?? key} (${counts[key]})`])];

  root.replaceChildren(
    ...options.map(([value, label]) =>
      h('button', {
        class: 'chip', type: 'button',
        dataset: { filter: value },
        'aria-pressed': String(value === filterState.category),
      }, label)
    )
  );
}

let firstRender = true;

function applyFilters() {
  const grid = document.getElementById('project-grid');
  const empty = document.getElementById('project-empty');
  const count = document.getElementById('project-count');
  const q = normalize(filterState.query.trim());

  const visible = projects.filter((p) =>
    (filterState.category === 'all' || p.category === filterState.category) &&
    (!q || searchIndex.get(p.id).includes(q))
  );

  const render = (animated) => {
    grid.replaceChildren(...visible.map((p) => renderCard(p, animated)));
    empty.hidden = visible.length > 0;
    count.textContent = t('projects.count', { shown: visible.length, total: projects.length });
  };

  if (firstRender) {
    firstRender = false;
    render(false);
    observeReveal(grid);
    return;
  }

  // Đặt tên cho card cũ để trình duyệt nội suy vị trí cũ → mới (FLIP tự động)
  grid.querySelectorAll('.project-card').forEach((card) => {
    const id = card.querySelector('[data-project-id]')?.dataset.projectId;
    if (id) card.style.setProperty('view-transition-name', `pc-${id}`);
  });
  const vt = withViewTransition(() => render(true));
  const cleanup = () => grid.querySelectorAll('.project-card').forEach((c) => c.style.removeProperty('view-transition-name'));
  if (vt) vt.finished.finally(cleanup);
  else cleanup();
}

function renderModalBody(project) {
  const body = document.getElementById('project-modal-body');
  const { demo, repo } = project.links ?? {};
  const results = tr(project.results);

  body.replaceChildren(
    renderCover(project),
    h('div', { class: 'modal-content' },
      h('div', { class: 'project-meta' },
        h('span', { class: 'tag' }, tr(CATEGORIES[project.category])), h('span', {}, project.year)),
      h('h2', { id: 'pm-title' }, project.title),
      h('p', {}, tr(project.summary)),
      // Dự án nháp có thể chưa có problem/solution → bỏ hẳn mục, không để tiêu đề trống
      project.problem && [h('h3', {}, t('projects.problem')), h('p', {}, tr(project.problem))],
      project.solution && [h('h3', {}, t('projects.solution')), h('p', {}, tr(project.solution))],
      h('h3', {}, t('projects.stack')),
      h('ul', { class: 'tech-list' }, project.tech.map((tech) => h('li', {}, tech))),
      results?.length ? [h('h3', {}, t('projects.results')), h('ul', {}, results.map((r) => h('li', {}, r)))] : null,
      h('div', { class: 'modal-links' },
        demo && h('a', { class: 'btn btn-primary', href: demo, ...(demo.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' }) }, t('projects.demo')),
        repo && h('a', { class: 'btn btn-ghost', href: repo, target: '_blank', rel: 'noopener noreferrer' }, icon('github'), t('projects.source'))
      )
    )
  );
}

function openModal(project, trigger) {
  const dialog = document.getElementById('project-modal');
  renderModalBody(project);
  openProject = project;

  dialog.showModal(); // showModal: tự bẫy focus, Esc để đóng, phần nền "inert"
  lockScroll(true);
  dialog.addEventListener('close', () => {
    openProject = null;
    lockScroll(false);
    trigger?.focus(); // trả focus về nút đã mở → thân thiện bàn phím
  }, { once: true });
}

export function initProjects() {
  const filtersRoot = document.getElementById('project-filters');
  const grid = document.getElementById('project-grid');
  const search = document.getElementById('project-search');
  const dialog = document.getElementById('project-modal');

  renderFilters(filtersRoot);
  applyFilters();

  // Đổi ngôn ngữ: dịch lại chip lọc, card và modal đang mở (giữ nguyên bộ lọc/tìm kiếm)
  onLangChange(() => {
    renderFilters(filtersRoot);
    applyFilters();
    if (openProject) renderModalBody(openProject);
  });

  // Event delegation: 1 listener cho mọi chip/nút, không gắn lại khi render lại
  filtersRoot.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    filterState.category = chip.dataset.filter;
    filtersRoot.querySelectorAll('[data-filter]').forEach((c) =>
      c.setAttribute('aria-pressed', String(c === chip)));
    sfx.click();
    applyFilters();
  });

  search.addEventListener('input', debounce(() => {
    filterState.query = search.value;
    applyFilters();
  }, 120));

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-project-id]');
    if (!btn) return;
    const project = projects.find((p) => p.id === btn.dataset.projectId);
    if (project) openModal(project, btn);
  });

  // Đóng modal: nút X hoặc click vào nền mờ
  dialog.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
  });
  // Link "#top" trong modal: đóng modal trước khi cuộn
  dialog.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (a) dialog.close();
  });
}
