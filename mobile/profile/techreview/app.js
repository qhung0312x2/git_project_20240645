// TechReview — site tĩnh, dữ liệu lưu localStorage. DOM dựng bằng textContent (không innerHTML).
import { UPLOAD_ENDPOINT } from './config.js';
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
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(products)); return true; } catch { return false; }
};
const FULL = 'Bộ nhớ trình duyệt đã đầy nên chưa lưu được ảnh. Hãy xóa bớt ảnh cũ hoặc chọn ảnh nhỏ hơn.';

// Thu nhỏ ảnh (cạnh dài tối đa 900px, JPEG 0.8) trước khi lưu để tiết kiệm localStorage.
async function toDataUrl(file, max = 900) {
  if (!file || !file.type.startsWith('image/')) return null;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}
// Có máy chủ (UPLOAD_ENDPOINT) thì gửi ảnh lên và lưu URL; lỗi hoặc không cấu hình thì lưu ảnh trong trình duyệt.
async function prepare(file) {
  const data = await toDataUrl(file);
  if (!data || !UPLOAD_ENDPOINT) return data;
  try {
    const blob = await (await fetch(data)).blob();
    const r = await fetch(UPLOAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob });
    const j = await r.json().catch(() => ({}));
    if (r.ok && typeof j.url === 'string' && j.url.startsWith('https://')) return j.url;
    alert(`${j.error || 'Máy chủ từ chối ảnh.'} Ảnh sẽ được lưu tạm trong trình duyệt này.`);
  } catch {
    alert('Không kết nối được máy chủ ảnh. Ảnh sẽ được lưu tạm trong trình duyệt này.');
  }
  return data;
}
function zoom(src) {
  $('zoomImg').src = src;
  $('zoomDlg').showModal();
}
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
    const mono = el('span', { className: 'mono' });
    if (p.image) mono.append(el('img', { src: p.image, alt: '', loading: 'lazy' }));
    else mono.textContent = p.name.trim().charAt(0).toUpperCase();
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
  $('dlgImgBox').hidden = !p.image;
  if (p.image) { $('dlgImg').src = p.image; $('dlgImg').alt = p.name; }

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
    if (r.photos && r.photos.length) {
      const t = el('div', { className: 'thumbs' });
      for (const src of r.photos) {
        const b = el('button', { type: 'button', 'aria-label': 'Xem ảnh lớn' }, el('img', { src, alt: `Ảnh thực tế của ${r.author}`, loading: 'lazy' }));
        b.addEventListener('click', () => zoom(src));
        t.append(b);
      }
      node.append(t);
    }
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
$('dlgImg').addEventListener('click', () => zoom($('dlgImg').src));
$('zoomDlg').addEventListener('click', () => $('zoomDlg').close());
$('dlgPhoto').addEventListener('change', async (e) => {
  const p = products.find((x) => x.id === currentId);
  const data = await prepare(e.target.files[0]);
  e.target.value = '';
  if (!p || !data) return;
  const old = p.image;
  p.image = data;
  if (!save()) { p.image = old; alert(FULL); return; }
  renderDialog(); render();
});
$('addBtn').addEventListener('click', () => $('addDlg').showModal());
for (const d of [$('dlg'), $('addDlg')]) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });

$('productForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const f = new FormData(form);
  const name = String(f.get('name')).trim();
  if (!name) return;
  const item = {
    id: newId(), name, category: String(f.get('category')),
    brand: String(f.get('brand')).trim(), price: String(f.get('price')).trim(), desc: String(f.get('desc')).trim(),
    image: await prepare(f.get('photo')) || '',
    reviews: [],
  };
  products.push(item);
  if (!save()) { products.pop(); alert(FULL); return; }
  form.reset(); $('addDlg').close(); render();
});

$('reviewForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const p = products.find((x) => x.id === currentId);
  if (!p) return;
  const f = new FormData(form);
  const files = f.getAll('photos').filter((x) => x && x.size).slice(0, 3);
  const photos = (await Promise.all(files.map((x) => prepare(x)))).filter(Boolean);
  $('formMsg').textContent = files.length > 3 ? 'Chỉ lấy 3 ảnh đầu tiên.' : '';
  const review = {
    id: newId(),
    author: String(f.get('author')).trim(),
    rating: Math.min(5, Math.max(1, Number(f.get('rating')) || 5)),
    title: String(f.get('title')).trim(),
    body: String(f.get('body')).trim(),
    pros: String(f.get('pros')).trim(),
    cons: String(f.get('cons')).trim(),
    recommend: f.get('recommend') === 'on',
    photos,
    at: Date.now(),
  };
  p.reviews.push(review);
  if (!save()) { p.reviews.pop(); alert(FULL); return; }
  form.reset(); renderDialog(); render();
});

render();
