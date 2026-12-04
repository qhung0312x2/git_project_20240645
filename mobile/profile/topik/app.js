// TOPIK Web App — thẻ ghi nhớ + trắc nghiệm. DOM dựng bằng textContent.
import { WORDS } from './words.js';

const KEY = 'topik:v1';
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const shuffle = (a) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

let state = { known: [], best: 0 };
try {
  const d = JSON.parse(localStorage.getItem(KEY));
  if (d && Array.isArray(d.known)) state = { known: d.known.filter((i) => i < WORDS.length), best: Number(d.best) || 0 };
} catch { /* dữ liệu hỏng → bắt đầu lại */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bị chặn */ } };

function stats() {
  $('stats').textContent = `Đã thuộc ${state.known.length}/${WORDS.length} từ · Điểm trắc nghiệm cao nhất: ${state.best}/10`;
}

// ---- Thẻ ghi nhớ ----
let deck = [];
let pos = 0;
let flipped = false;
function startCards() {
  deck = shuffle(WORDS.map((_, i) => i).filter((i) => !state.known.includes(i)));
  pos = 0; flipped = false; renderCard();
}
function renderCard() {
  const v = $('view');
  v.replaceChildren();
  if (!deck.length || pos >= deck.length) {
    v.append(el('p', { textContent: deck.length ? 'Hết lượt. Bạn muốn ôn lại không?' : 'Bạn đã thuộc tất cả các từ. Giỏi lắm!' }));
    const again = el('button', { type: 'button', textContent: 'Ôn lại từ đầu' });
    again.addEventListener('click', () => { state.known = []; save(); stats(); startCards(); });
    v.append(again);
    return;
  }
  const [ko, rom, vi] = WORDS[deck[pos]];
  const card = el('button', { className: 'flash', type: 'button', 'aria-label': 'Lật thẻ' },
    el('span', { className: 'ko', lang: 'ko', textContent: flipped ? vi : ko }),
    el('span', { className: 'sub', textContent: flipped ? `${ko} · ${rom}` : 'Chạm để xem nghĩa' }));
  card.addEventListener('click', () => { flipped = !flipped; renderCard(); });
  const know = el('button', { type: 'button', textContent: 'Đã thuộc' });
  const again = el('button', { className: 'ghost', type: 'button', textContent: 'Chưa thuộc' });
  know.addEventListener('click', () => {
    const id = deck[pos];
    if (!state.known.includes(id)) state.known.push(id);
    save(); stats(); pos++; flipped = false; renderCard();
  });
  again.addEventListener('click', () => { pos++; flipped = false; renderCard(); });
  v.append(el('p', { className: 'meta', textContent: `Thẻ ${pos + 1}/${deck.length}` }), card, el('div', { className: 'row' }, know, again));
}

// ---- Trắc nghiệm ----
let quiz = [];
let qi = 0;
let score = 0;
function startQuiz() {
  quiz = shuffle(WORDS.map((_, i) => i)).slice(0, 10);
  qi = 0; score = 0; renderQ();
}
function renderQ() {
  const v = $('view');
  v.replaceChildren();
  if (qi >= quiz.length) {
    if (score > state.best) { state.best = score; save(); stats(); }
    const again = el('button', { type: 'button', textContent: 'Làm lại' });
    again.addEventListener('click', startQuiz);
    v.append(el('h2', { textContent: `Kết quả: ${score}/${quiz.length}` }), again);
    return;
  }
  const answer = quiz[qi];
  const wrong = shuffle(WORDS.map((_, i) => i).filter((i) => i !== answer)).slice(0, 3);
  const opts = shuffle([answer, ...wrong]);
  v.append(el('p', { className: 'meta', textContent: `Câu ${qi + 1}/${quiz.length} · Điểm ${score}` }),
    el('div', { className: 'q', lang: 'ko', textContent: WORDS[answer][0] }));
  const box = el('div', { className: 'opts' });
  let done = false;
  for (const id of opts) {
    const b = el('button', { type: 'button', textContent: WORDS[id][2] });
    b.addEventListener('click', () => {
      if (done) return;
      done = true;
      const ok = id === answer;
      if (ok) score++;
      b.classList.add(ok ? 'ok' : 'bad');
      [...box.children].forEach((c, k) => { if (opts[k] === answer) c.classList.add('ok'); });
      const next = el('button', { type: 'button', textContent: qi + 1 < quiz.length ? 'Câu tiếp' : 'Xem kết quả' });
      next.addEventListener('click', () => { qi++; renderQ(); });
      v.append(el('div', { className: 'row' }, next));
      next.focus();
    });
    box.append(b);
  }
  v.append(box);
}

function mode(m) {
  $('tabCards').setAttribute('aria-pressed', String(m === 'cards'));
  $('tabQuiz').setAttribute('aria-pressed', String(m === 'quiz'));
  m === 'cards' ? startCards() : startQuiz();
}
$('tabCards').addEventListener('click', () => mode('cards'));
$('tabQuiz').addEventListener('click', () => mode('quiz'));
stats();
mode('cards');
