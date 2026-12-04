// TechReview — site tĩnh, dữ liệu lưu localStorage. DOM dựng bằng textContent (không innerHTML).
const KEY = 'techreview:v1';
const CATS = ['Điện thoại', 'Laptop', 'Tai nghe', 'Đồng hồ thông minh', 'Phụ kiện', 'Khác'];
const SEED = [
  { name: 'Điện thoại mẫu', category: 'Điện thoại', desc: 'Sản phẩm mẫu để thử giao diện. Hãy viết đánh giá đầu tiên.' },
  { name: 'Laptop mẫu', category: 'Laptop', desc: 'Sản phẩm mẫu để thử giao diện. Hãy viết đánh giá đầu tiên.' },
  { name: 'Tai nghe mẫu', category: 'Tai nghe', desc: 'Sản phẩm mẫu để thử giao diện. Hãy viết đánh giá đầu tiên.' },
].map((p, i) => ({ id: 'seed' + i, brand: '', price: '', ...p, reviews: [] }));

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
const lastAt = (p) => p.reviews.reduce((m, r) => Math.max(m, r.at || 0), 0);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hue = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 6);

// Thang đo 5 đoạn: mỗi đoạn tô theo phần dư của điểm trung bình.
function gauge(score) {
  const g = el('div', { className: 'gauge', role: 'img', 'aria-label': `Điểm ${score.toFixed(1)} trên 5` });
  for (let i = 0; i < 5; i++) {
    const s = el('span');
    s.style.setProperty('--f', Math.min(1, Math.max(0, score - i)));
    g.append(s);
  }
  return g;
}

CATS.forEach((c) => $('productCat').append(el('option', { value: c, textContent: c })));
$('cat').append(el('option', { value: '', textContent: 'Tất cả danh mục' }));
CATS.forEach((c) => $('cat').append(el('option', { value: c, textContent: c })));

function renderStats() {
  const all = products.flatMap((p) => p.reviews);
  const mean = all.length ? (all.reduce((s, r) => s + r.rating, 0) / all.length).toFixed(1) : '–';
  const box = $('stats');
  box.replaceChildren();
  for (const [label, val] of [['sản phẩm', products.length], ['đánh giá', all.length], ['điểm trung bình', mean]]) {
    box.append(el('div', {}, el('dt', { textContent: label }), el('dd', { textContent: String(val) })));
  }
}

function render() {
  renderStats();
  const q = $('q').value.trim().toLowerCase();
  const cat = $('cat').value;
  const sort = $('sort').value;
  const rows = products
    .filter((p) => (!cat || p.category === cat) && `${p.name} ${p.brand || ''}`.toLowerCase().includes(q))
    .sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name, 'vi')
        : sort === 'count' ? b.reviews.length - a.reviews.length
          : sort === 'recent' ? lastAt(b) - lastAt(a)
            : avg(b) - avg(a));
  const list = $('list');
  list.replaceChildren();
  if (!rows.length) list.append(el('li', { className: 'empty', textContent: 'Không có sản phẩm phù hợp. Thử đổi bộ lọc hoặc thêm sản phẩm mới.' }));
  for (const p of rows) {
    const a = avg(p);
    const mono = el('span', { className: 'mono', textContent: p.name.trim().charAt(0).toUpperCase() });
    mono.style.setProperty('--h', hue(p.name));
    const score = el('span', { className: 'score' },
      el('b', { textContent: p.reviews.length ? a.toFixed(1) : '–' }), gauge(a));
    const btn = el('button', { className: 'row', type: 'button' }, mono,
      el('span', {},
        el('span', { className: 'name', textContent: p.name }),
        el('span', { className: 'meta' },
          el('span', { className: 'badge', textContent: p.category }),
          [p.brand, p.price].filter(Boolean).join(' · ') || (p.reviews.length ? `${p.reviews.length} đánh giá` : 'Chưa có đánh giá'))),
      score);
    btn.addEventListener('click', () => openProduct(p.id));
    list.append(el('li', {}, btn));
  }
}

let currentId = null;
function renderDialog() {
  const p = products.find((x) => x.id === currentId);
  if (!p) return;
  $('dlgTitle').textContent = p.name;
  $('dlgSub').textContent = [p.category, p.brand, p.price].filter(Boolean).join(' · ');
  $('dlgDesc').textContent = p.desc || '';
  $('dlgDesc').hidden = !p.desc;

  const sum = $('summary');
  sum.replaceChildren();
  const a = avg(p);
  const rec = p.reviews.filter((r) => r.recommend).length;
  sum.append(el('div', { className: 'big' }, a ? a.toFixed(1) : '–',
    el('small', { textContent: p.reviews.length ? `${p.reviews.length} đánh giá · ${Math.round((rec / p.reviews.length) * 100)}% khuyên dùng` : 'Chưa có đánh giá' })));
  const dist = el('div', { className: 'dist' });
  for (let s = 5; s >= 1; s--) {
    const n = p.reviews.filter((r) => r.rating === s).length;
    const fill = el('i');
    fill.style.width = p.reviews.length ? `${(n / p.reviews.length) * 100}%` : '0';
    dist.append(el('div', {}, el('span', { textContent: String(s) }), el('div', { className: 'bar2' }, fill), el('span', { textContent: String(n) })));
  }
  sum.append(dist);

  const box = $('reviews');
  box.replaceChildren();
  if (!p.reviews.length) box.append(el('p', { className: 'meta', textContent: 'Chưa có đánh giá nào. Hãy là người đầu tiên viết ở bên dưới.' }));
  for (const r of [...p.reviews].reverse()) {
    const del = el('button', { className: 'ghost', type: 'button', textContent: 'Xóa' });
    del.addEventListener('click', () => {
      p.reviews = p.reviews.filter((x) => x.id !== r.id);
      save(); renderDialog(); render();
    });
    const node = el('article', { className: 'review' },
      el('h4', { textContent: `${r.rating}/5 · ${r.title}` }),
      el('p', { textContent: r.body }));
    const pros = lines(r.pros), cons = lines(r.cons);
    if (pros.length || cons.length) {
      const col = (cls, head, items) => el('div', {}, el('strong', { className: cls, textContent: head }),
        el('ul', { className: cls }, ...items.map((t) => el('li', { textContent: t }))));
      node.append(el('div', { className: 'pc' }, col('p', 'Ưu điểm', pros), col('c', 'Nhược điểm', cons)));
    }
    node.append(el('div', { className: 'meta' },
      el('span', { className: r.recommend ? 'rec' : 'rec no', textContent: r.recommend ? 'Khuyên dùng' : 'Không khuyên dùng' }),
      ` · ${r.author} · ${new Date(r.at).toLocaleDateString('vi-VN')} `, del));
    box.append(node);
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
$('addClose').addEventListener('click', () => $('addDlg').close());
$('addBtn').addEventListener('click', () => $('addDlg').showModal());
for (const d of [$('dlg'), $('addDlg')]) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });

$('productForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const name = String(f.get('name')).trim();
  if (!name) return;
  products.push({
    id: newId(), name, category: String(f.get('category')),
    brand: String(f.get('brand')).trim(), price: String(f.get('price')).trim(), desc: String(f.get('desc')).trim(),
    reviews: [],
  });
  save(); e.target.reset(); $('addDlg').close(); render();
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
    pros: String(f.get('pros')).trim(),
    cons: String(f.get('cons')).trim(),
    recommend: f.get('recommend') === 'on',
    at: Date.now(),
  });
  save(); e.target.reset(); renderDialog(); render();
});

render();
