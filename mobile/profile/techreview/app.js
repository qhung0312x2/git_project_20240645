// TechReview — site tĩnh, dữ liệu lưu localStorage. DOM dựng bằng textContent (không innerHTML).
const KEY = 'techreview:v1';
const CATS = ['Điện thoại', 'Laptop', 'Tai nghe', 'Đồng hồ thông minh', 'Phụ kiện', 'Khác'];
const SEED = [
  { name: 'Điện thoại mẫu', category: 'Điện thoại' },
  { name: 'Laptop mẫu', category: 'Laptop' },
  { name: 'Tai nghe mẫu', category: 'Tai nghe' },
].map((p, i) => ({ id: 'seed' + i, ...p, reviews: [] }));

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(d)) return d;
  } catch { /* dữ liệu hỏng → dùng mẫu */ }
  return structuredClone(SEED);
}
let products = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(products)); } catch { /* đầy/chặn */ } };
const avg = (p) => (p.reviews.length ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length : 0);
const stars = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

for (const sel of [$('productCat')]) CATS.forEach((c) => sel.append(el('option', { value: c, textContent: c })));
$('cat').append(el('option', { value: '', textContent: 'Tất cả danh mục' }));
CATS.forEach((c) => $('cat').append(el('option', { value: c, textContent: c })));

function render() {
  const q = $('q').value.trim().toLowerCase();
  const cat = $('cat').value;
  const sort = $('sort').value;
  const rows = products
    .filter((p) => (!cat || p.category === cat) && p.name.toLowerCase().includes(q))
    .sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name, 'vi')
        : sort === 'count' ? b.reviews.length - a.reviews.length
          : avg(b) - avg(a));
  const list = $('list');
  list.replaceChildren();
  if (!rows.length) list.append(el('p', { className: 'empty', textContent: 'Không có sản phẩm phù hợp.' }));
  for (const p of rows) {
    const a = avg(p);
    const card = el('button', { className: 'card', type: 'button' },
      el('h3', { textContent: p.name }),
      el('span', { className: 'tag', textContent: p.category }),
      el('div', { className: 'meta', textContent: p.reviews.length ? `${a.toFixed(1)}/5 · ${p.reviews.length} đánh giá` : 'Chưa có đánh giá' }),
      el('div', { className: 'stars', textContent: p.reviews.length ? stars(a) : '☆☆☆☆☆' }));
    card.addEventListener('click', () => openProduct(p.id));
    list.append(card);
  }
}

let currentId = null;
function renderDialog() {
  const p = products.find((x) => x.id === currentId);
  if (!p) return;
  $('dlgTitle').textContent = p.name;
  $('dlgMeta').textContent = `${p.category} · ` + (p.reviews.length ? `${avg(p).toFixed(1)}/5 (${p.reviews.length} đánh giá)` : 'Chưa có đánh giá');
  const box = $('reviews');
  box.replaceChildren();
  for (const r of [...p.reviews].reverse()) {
    const del = el('button', { className: 'ghost', type: 'button', textContent: 'Xóa' });
    del.addEventListener('click', () => {
      p.reviews = p.reviews.filter((x) => x.id !== r.id);
      save(); renderDialog(); render();
    });
    box.append(el('article', { className: 'review' },
      el('h4', { textContent: r.title }),
      el('div', { className: 'stars', textContent: stars(r.rating) }),
      el('p', { textContent: r.body }),
      el('div', { className: 'meta' }, `${r.author} · ${new Date(r.at).toLocaleDateString('vi-VN')} `, del)));
  }
}
function openProduct(id) {
  currentId = id;
  renderDialog();
  $('dlg').showModal();
}

$('q').addEventListener('input', render);
$('cat').addEventListener('change', render);
$('sort').addEventListener('change', render);
$('dlgClose').addEventListener('click', () => $('dlg').close());
$('dlg').addEventListener('click', (e) => { if (e.target === $('dlg')) $('dlg').close(); });

$('productForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const name = String(f.get('name')).trim();
  if (!name) return;
  products.push({ id: newId(), name, category: String(f.get('category')), reviews: [] });
  save(); e.target.reset(); render();
});

$('reviewForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const p = products.find((x) => x.id === currentId);
  if (!p) return;
  const f = new FormData(e.target);
  p.reviews.push({
    id: newId(),
    author: String(f.get('author')).trim(),
    rating: Math.min(5, Math.max(1, Number(f.get('rating')) || 5)),
    title: String(f.get('title')).trim(),
    body: String(f.get('body')).trim(),
    at: Date.now(),
  });
  save(); e.target.reset(); renderDialog(); render();
});

render();
