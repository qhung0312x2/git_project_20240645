/**
 * now.js — Khối "Đang học & Mục tiêu" (dữ liệu ở scripts/data/now.js).
 * Card có `date` tự tính số ngày còn lại; render lại khi đổi ngôn ngữ.
 */
import { h, icon } from '../core/dom.js';
import { t, tr, onLangChange } from '../core/i18n.js';
import { now } from '../data/now.js';

const DAY = 86400000;

/** Số ngày từ hôm nay (00:00 giờ máy) tới `date`; âm nếu đã qua */
function daysUntil(date) {
  const target = new Date(`${date}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / DAY);
}

function countdown(item) {
  const days = item.date ? daysUntil(item.date) : null;
  if (days === null) return null;
  return days >= 0 ? t('now.daysLeft', { n: days.toLocaleString('vi-VN') }) : t('now.done');
}

function renderCard(item, visible) {
  const count = countdown(item);
  const status = count ?? tr(item.status);
  return h('li', { class: `now-card spotlight${visible ? ' reveal is-visible' : ' reveal'}` },
    h('span', { class: 'now-icon' }, icon(item.icon)),
    h('p', { class: 'now-kind' }, t(`now.kind.${item.kind}`)),
    h('h4', {}, tr(item.title)),
    status && h('p', { class: 'now-status' }, status,
      item.dateLabel && !count?.startsWith(t('now.done')) ? h('small', {}, ` · ${item.dateLabel}`) : null),
    h('p', { class: 'now-desc' }, tr(item.desc))
  );
}

function render(visible = false) {
  document.getElementById('now-list')?.replaceChildren(...now.map((item) => renderCard(item, visible)));
}

export function initNow() {
  render();
  onLangChange(() => render(true));
}
