# Portfolio + Arcade — Website profile cá nhân có mini-game

Website profile cá nhân viết bằng **HTML + CSS + JavaScript thuần (ES Modules)**. Trang có khu **Arcade** gồm 2 mini-game Canvas chơi được ngay. Không cần framework và không có bước build: copy thư mục lên host là chạy.

> **Vì sao chọn Vanilla JS?** Đây là hướng dễ bắt đầu nhất: không phải cài Node hay bundler, cũng không phải học framework. Bạn hiểu được từng dòng code, và trang tải rất nhanh (tổng JS < 40 KB, chưa nén). Cách chuyển sang React/Next.js nằm ở [cuối tài liệu](#chuyển-sang-react--nextjs--tailwind).

---

## Mục lục
1. [Bước 1 — Cấu trúc thư mục & kiến trúc](#bước-1--cấu-trúc-thư-mục--kiến-trúc)
2. [Bước 2 — Trang Profile](#bước-2--trang-profile)
3. [Bước 3 — Khu Mini-Game](#bước-3--khu-mini-game)
4. [Bước 4 — Hiệu năng, UX, SEO, Responsive](#bước-4--hiệu-năng-ux-seo-responsive)
5. [Bước 5 — Kiểm thử & Deploy](#bước-5--kiểm-thử--deploy)
6. [Lộ trình nâng cấp](#lộ-trình-nâng-cấp)

---

## Chạy thử ngay

ES Modules **không chạy khi mở trực tiếp file** (`file://`) vì trình duyệt chặn CORS. Bạn cần một server tĩnh, chọn **một** trong các cách sau:

```bash
# Cách 1: VS Code → cài extension "Live Server" → chuột phải index.html → Open with Live Server
# Cách 2: Python (có sẵn trên máy)
python -m http.server 5500
# Cách 3: Node
npx serve .
```

Sau đó mở `http://localhost:5500`.

---

## Bước 1 — Cấu trúc thư mục & kiến trúc

```
profile/
├── index.html               # Trang profile (HTML tĩnh: SEO tốt, hiện nội dung ngay)
├── robots.txt
├── .nojekyll                # Báo GitHub Pages không xử lý Jekyll
├── assets/
│   └── favicon.svg          # (thêm og-image.png 1200x630, ảnh dự án .webp ở đây)
├── styles/
│   └── main.css             # Design tokens (biến CSS) + toàn bộ giao diện profile
├── scripts/                 # ── Code của TRANG PROFILE ──
│   ├── main.js              # Điểm khởi động: gọi init từng module
│   ├── state.js             # Store toàn cục (theme, muted, navOpen, activeSection)
│   ├── config.js            # Cấu hình deploy (endpoint form liên hệ…)
│   ├── core/
│   │   ├── store.js         # Pub/sub store tự viết, tự lưu localStorage
│   │   └── dom.js           # h() tạo DOM an toàn, icon(), debounce()
│   ├── data/                # ── DỮ LIỆU (sửa nội dung ở đây, không đụng HTML) ──
│   │   ├── profile.js       # Kỹ năng, timeline
│   │   ├── projects.js      # Danh sách dự án / case study
│   │   └── games.js         # Danh mục game trong Arcade
│   └── modules/
│       ├── preferences.js   # Dark/Light mode + bật/tắt âm thanh
│       ├── ui.js            # Thanh tiến độ cuộn, menu mobile, reveal, khoá cuộn
│       ├── about.js         # Render kỹ năng & timeline
│       ├── projects.js      # Lọc, tìm kiếm, modal chi tiết
│       ├── arcade.js        # HOST: mở game trong iframe, nhận điểm qua postMessage
│       └── contact.js       # Validate & gửi form
├── shared/                  # ── Dùng chung cho CẢ profile và game ──
│   ├── storage.js           # localStorage an toàn (Safari private mode)
│   ├── audio.js             # SFX tổng hợp bằng Web Audio (0 KB file âm thanh)
│   ├── bridge.js            # Giao thức postMessage host ⇄ game
│   └── scores.js            # Repository lưu điểm (đổi sang Firebase/Supabase dễ dàng)
└── games/                   # ── MỖI GAME LÀ MỘT TRANG ĐỘC LẬP ──
    ├── shared/
    │   ├── engine.js        # GameShell: loop, state, input, HUD, fullscreen, mute…
    │   └── game.css
    ├── dodger/              # Neon Dodge
    │   ├── index.html
    │   └── game.js
    └── snake/               # Neon Snake
        ├── index.html
        └── game.js
```

### Quản lý trạng thái toàn cục

| Trạng thái | Nơi lưu | Ghi chú |
|---|---|---|
| Theme sáng/tối | `store.theme` → `localStorage['site:theme']` | Script inline trong `<head>` áp theme **trước khi vẽ** để tránh nháy màu |
| Âm thanh site | `store.muted` → `localStorage['site:muted']` | Là "công tắc tổng": tắt ở site thì game cũng tắt |
| Menu mobile, section đang xem | `store.navOpen`, `store.activeSection` | Không lưu |
| Dữ liệu dự án/kỹ năng/game | `scripts/data/*.js` | Dữ liệu tĩnh, tách khỏi giao diện |
| Âm thanh riêng game | `localStorage['arcade:muted']` | Nút Mute trong game |
| Điểm & bảng xếp hạng | `localStorage['arcade:lb:<id>']` qua `scoreRepo` | Top 5 mỗi game |
| Tên người chơi | `localStorage['arcade:player']` | |

Store ([scripts/core/store.js](scripts/core/store.js)) dùng mô hình **pub/sub**. Module A không gọi trực tiếp module B: A gọi `store.set()`, còn B `subscribe()` để nhận thay đổi. Nhờ vậy bạn thêm hay bỏ một module mà không làm hỏng module khác.

### Nguyên tắc cô lập game — vì sao dùng `<iframe>`?

Có 3 cách đặt game vào trang: (1) cùng trang trong một `<div>`, (2) route riêng, (3) **iframe**. Dự án này chọn **iframe + trang game độc lập** vì:

- **Không xung đột phím**: phím mũi tên và Space trong game chỉ tác động bên trong iframe, nên trang chính không bị cuộn và menu không nhận nhầm phím.
- **Dọn dẹp tuyệt đối**: khi đóng modal, code đặt `iframe.src = 'about:blank'`. Trình duyệt sẽ hủy *toàn bộ* `requestAnimationFrame`, listener và AudioContext của game, nên không có loop chạy ngầm hay rò rỉ bộ nhớ.
- **Lazy load**: code game chỉ được tải khi người dùng bấm "Chơi", nhờ vậy trang chủ vẫn nhẹ.
- **Mỗi game có URL riêng** (`/games/snake/`): chia sẻ link thẳng tới game được, và game có thể mở ở "Tab riêng".
- **Giao tiếp an toàn** qua [shared/bridge.js](shared/bridge.js). Bên gửi luôn chỉ định `targetOrigin = location.origin`. Bên nhận kiểm tra cả `event.origin` lẫn `event.source`, và chỉ chấp nhận tin nhắn có `type` bắt đầu bằng `arcade:`.

```
 Trang chủ (host)                         iframe: games/snake/
 ────────────────                         ────────────────────
 bấm "Chơi" → iframe.src = ...?embed=1 ─▶ GameShell khởi động
            ◀─────── arcade:ready ──────── postToParent(READY)
 nếu site đang mute ─ arcade:set-muted ──▶ tắt tiếng
 rời tab ──────────── arcade:pause ──────▶ tạm dừng
            ◀────── arcade:game-over ───── {score, best, rank}
 cập nhật "Kỷ lục" trên card
 đóng modal → iframe.src = about:blank    (game bị hủy hoàn toàn)
```

---

## Bước 2 — Trang Profile

| Tính năng | File | Điểm kỹ thuật |
|---|---|---|
| Hero + CTA | `index.html`, `main.css` | Nền blob chỉ animate `transform`, chạy trên GPU nên không reflow. Tự tắt khi người dùng bật `prefers-reduced-motion` |
| About & Skills, Timeline | `modules/about.js` + `data/profile.js` | Render từ dữ liệu, mức độ kỹ năng có `aria-label` |
| Projects | `modules/projects.js` + `data/projects.js` | Lọc theo danh mục (chip `aria-pressed`). Tìm kiếm **không dấu** ("do an" vẫn ra "đồ án"), có debounce 120ms. Modal `<dialog>` gốc có sẵn focus trap và phím Esc. Khi đóng modal, focus quay về nút đã mở |
| Dark/Light | `modules/preferences.js` | Lưu `localStorage`. Lần đầu vào trang thì theo theme của hệ điều hành |
| Thanh tiến độ cuộn | `modules/ui.js` | Listener `passive`, gom cập nhật bằng rAF, đổi `scaleX` thay vì `width` |
| Âm thanh | `modules/preferences.js` + `shared/audio.js` | Tiếng click nhẹ, có nút bật/tắt |
| Form liên hệ | `modules/contact.js` | Validate khi blur và khi submit. Lỗi gắn với từng ô qua `aria-describedby`/`aria-invalid`, trạng thái gửi đọc bằng `role="status"`. Có honeypot chống bot và timeout 12s |

**Cập nhật nội dung:** sửa `index.html` (tên, câu giới thiệu, email) và các file trong `scripts/data/`.

**Gửi form thật:** tạo form miễn phí tại [formspree.io](https://formspree.io), rồi dán URL vào `contactEndpoint` trong [scripts/config.js](scripts/config.js). Khi để trống, form chạy ở chế độ demo.

**Thêm ảnh cho dự án** (tùy chọn, card tự render `<picture>` lazy-load):
```js
image: { src: 'assets/projects/bus.jpg', webp: 'assets/projects/bus.webp', width: 800, height: 450, alt: 'Ảnh chụp Bus Tracker' }
```

---

## Bước 3 — Khu Mini-Game

### GameShell — khung game dùng chung ([games/shared/engine.js](games/shared/engine.js))

GameShell lo hết phần "khung", nên mỗi game chỉ cần viết logic riêng:

- **Máy trạng thái**: `start → running ⇄ paused → over → running`. Overlay Start, Pause và Game Over được tạo tự động.
- **Fixed timestep** (logic chạy 60 bước/giây cố định): tốc độ game như nhau trên màn 60Hz hay 144Hz, và va chạm không bị "xuyên". Khung hình bị giật được giới hạn ở 0.25s để tránh lỗi *spiral of death*.
- **Điều khiển**:
  - Bàn phím: `←↑→↓` / `WASD` để di chuyển, `Space` cho hành động/bắt đầu, `Enter` để bắt đầu, `P`/`Esc` để tạm dừng, `M` tắt tiếng, `F` toàn màn hình. Game gọi `preventDefault` nên trang không bị cuộn, và không chặn tổ hợp phím Ctrl/Cmd.
  - Cảm ứng: nút ảo (chỉ hiện trên thiết bị `pointer: coarse`), vuốt (Snake), kéo ngón tay (Dodge).
  - Chặn cuộn và kéo-để-làm-mới bằng `touch-action: none`, `overscroll-behavior: none` và `touchmove` với `passive: false`.
- **Tự pause** khi rời tab hoặc cửa sổ mất focus.
- **High Score + bảng xếp hạng top 5** qua `scoreRepo`, kèm tên người chơi. Có chặn lỡ tay restart (450ms) ngay sau khi thua.
- **Fullscreen** dùng Fullscreen API (có tiền tố webkit). Trên iPhone, API này không hỗ trợ phần tử thường, nên game chuyển sang chế độ CSS fixed toàn màn.
- **Mute riêng cho game**: lưu riêng, đồng thời nghe lệnh mute từ trang chủ.
- **Canvas sắc nét trên màn Retina**: nhân kích thước canvas theo `devicePixelRatio`, giới hạn tối đa ×2 để giữ FPS.

### Hai game có sẵn

| Game | Cơ chế | Điểm kỹ thuật |
|---|---|---|
| **Neon Dodge** | Né thiên thạch; ngọc xanh +50; *Lướt* (Space) bất tử 0.22s và phá thiên thạch (+20), hồi chiêu 1.2s | Hitbox người chơi nhỏ hơn hình vẽ (cảm giác công bằng), particle, rung màn hình, nền sao parallax tạo sẵn để tránh GC |
| **Neon Snake** | Ăn mồi +10; sau mỗi 5 mồi xuất hiện mồi vàng có hạn 5s | Hàng đợi hướng (2 lệnh) chống tự cắn khi bấm nhanh, nội suy chuyển động giữa các tick cho mượt |

### Thêm game mới (khoảng 10 phút)

1. Copy `games/snake/` thành `games/<id>/`.
2. Trong `game.js`, viết object game với `width`, `height`, `reset()`, `update(dt)`, `draw(ctx)`, `onAction(action)`, rồi gọi `new GameShell({ id: '<id>', ... })`.
3. Thêm một mục vào [scripts/data/games.js](scripts/data/games.js) với `id` trùng ở bước 2. Card, nút Chơi và Kỷ lục sẽ tự xuất hiện.

---

## Bước 4 — Hiệu năng, UX, SEO, Responsive

### Hiệu năng
- **Ảnh**: dùng WebP/AVIF (chuyển đổi bằng [squoosh.app](https://squoosh.app)), rộng tối đa khoảng 2× kích thước hiển thị (card ≈ 800px), luôn có `width`/`height` và `loading="lazy"` `decoding="async"`. Ảnh bìa dự án mặc định là gradient CSS nên tốn 0 KB.
- **CLS ≈ 0**: khung ảnh có `aspect-ratio` cố định; theme được áp trong `<head>` trước lần vẽ đầu; dùng font hệ thống (không chờ tải webfont).
- **Script**: `type="module"` tự động defer nên không chặn render. Code game chỉ tải khi bấm Chơi.
- **Animation**: chỉ animate `transform`/`opacity`. Reveal dùng IntersectionObserver và `unobserve` sau lần đầu.
- **FPS game**: canvas `alpha: false`; không cấp phát object mới mỗi frame khi tránh được; DPR tối đa 2; vòng lặp dừng hẳn khi pause hoặc game over; HUD chỉ ghi DOM khi điểm thay đổi.
- Kiểm tra bằng Chrome DevTools → **Lighthouse** (mục tiêu ≥ 90 mọi hạng mục) và tab **Performance** khi đang chơi (frame xanh, không có long task).

### SEO & Chia sẻ
- Đã có sẵn `<title>`, `description`, `canonical`, Open Graph, Twitter Card và JSON-LD `Person`. **Nhớ thay** `username.github.io/profile` bằng URL thật.
- Tạo `assets/og-image.png` kích thước **1200×630** (có thể dùng Canva/Figma). Facebook và Zalo **không** hiển thị SVG.
- Kiểm tra preview bằng [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) hoặc [opengraph.xyz](https://www.opengraph.xyz).

### Accessibility (truy cập bằng bàn phím & trình đọc màn hình)
- Có link "Bỏ qua tới nội dung chính"; `:focus-visible` rõ ràng; vùng chạm ≥ 44px.
- Mọi nút chỉ có icon đều có `aria-label`; trạng thái bật/tắt dùng `aria-pressed`; menu dùng `aria-expanded`.
- Modal dùng `<dialog>.showModal()`, có focus trap và Esc, trả focus về nút mở khi đóng.
- Đã kiểm tra tương phản màu ở cả 2 theme. Hãy tự thử: rút chuột ra và dùng **Tab** đi hết trang.

### Checklist lỗi thường gặp

**Mobile Safari / Chrome**
- [ ] Ô input có `font-size` < 16px khiến iOS tự zoom. *Đã đặt 16px.*
- [ ] `100vh` bị thanh địa chỉ che. *Dùng `100dvh`/`100svh`.*
- [ ] Tai thỏ/notch che HUD. *Đã dùng `viewport-fit=cover` + `env(safe-area-inset-*)`.*
- [ ] Không có âm thanh trên iOS: AudioContext chỉ chạy sau khi người dùng chạm. *Đã gọi `audio.unlock()` trong handler chạm hoặc bấm.*
- [ ] Gạt công tắc im lặng trên iPhone sẽ làm Web Audio câm. Đây là hành vi bình thường.
- [ ] Double-tap zoom hoặc giữ lâu hiện menu khi bấm nút game. *Đã xử lý bằng `touch-action`, `user-select: none`, `-webkit-touch-callout: none`, chặn `contextmenu`.*
- [ ] Kéo-để-làm-mới khi vuốt trong game. *Đã dùng `overscroll-behavior: none`.*
- [ ] iPhone không có Fullscreen API cho phần tử. *Đã có fallback CSS.*
- [ ] Safari private mode ném lỗi khi dùng `localStorage`. *Đã bọc trong `shared/storage.js`.*

**Xung đột phím điều hướng**
- [ ] Mũi tên/Space làm cuộn trang: game chạy trong iframe và có `preventDefault`.
- [ ] Space "click" lại nút đang focus (ví dụ bấm Space để lướt mà lại tắt tiếng): đã `preventDefault` ở `keydown`.
- [ ] Gõ tên người chơi mà phím W/A/S/D điều khiển game: handler bỏ qua khi focus đang ở `input`.
- [ ] Esc vừa pause game vừa đóng modal: Esc trong iframe chỉ pause; Esc ở trang ngoài mới đóng modal.

**Đường dẫn khi deploy**
- [ ] **Không dùng đường dẫn bắt đầu bằng `/`** (ví dụ `/styles/main.css`). Trên GitHub Pages dạng `username.github.io/<repo>/`, `/` trỏ về gốc domain nên bị 404. *Dự án này dùng toàn đường dẫn tương đối.*
- [ ] Phân biệt hoa/thường: Windows bỏ qua, server Linux thì không (`Game.js` ≠ `game.js`).
- [ ] Module script phải được phục vụ với MIME `text/javascript`. GitHub Pages, Netlify và Vercel đều đúng sẵn.
- [ ] Mở bằng `file://` sẽ lỗi CORS với ES Modules, nên luôn dùng server cục bộ.

---

## Bước 5 — Kiểm thử & Deploy

### Kiểm thử cục bộ (trước mỗi lần push)
1. Chạy `python -m http.server 5500` rồi mở trang. Mở **Console** và đảm bảo không có lỗi đỏ.
2. DevTools → Toggle device toolbar (Ctrl+Shift+M) → thử iPhone SE (375px), iPad, desktop.
3. Thử từng tính năng: đổi theme rồi tải lại trang (theme phải còn), lọc/tìm dự án, mở/đóng modal bằng chuột và bằng Esc, gửi form trống/sai/đúng, chơi cả 2 game với bàn phím rồi bật chế độ cảm ứng.
4. Chạy Lighthouse (chế độ Mobile).
5. Kiểm tra trên điện thoại thật: máy tính và điện thoại cùng Wi-Fi, chạy `python -m http.server 5500 --bind 0.0.0.0`, rồi mở `http://<IP-máy-tính>:5500` trên điện thoại.

### Git: khởi tạo, branch, commit
```bash
# Nếu đây là repo mới (thư mục chưa có git)
git init
git add .
git commit -m "feat: khởi tạo portfolio + arcade"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main

# Quy trình làm tính năng mới
git switch -c feat/game-breakout       # tạo nhánh riêng
# ... code, test ...
git add games/breakout scripts/data/games.js
git commit -m "feat(arcade): thêm game Breakout"
git push -u origin feat/game-breakout  # mở Pull Request trên GitHub → review → merge vào main
```
Quy ước tên commit (Conventional Commits): `feat:` cho tính năng, `fix:` cho sửa lỗi, `style:` cho giao diện, `docs:` cho tài liệu, `refactor:` cho tái cấu trúc.

### Deploy (chọn một)

**GitHub Pages** (miễn phí, đơn giản nhất)
1. Push code lên GitHub.
2. Vào repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, thư mục `/ (root)` → Save.
3. Sau khoảng 1 phút, trang có tại `https://<username>.github.io/<repo>/`.
   - Nếu site nằm trong thư mục con của repo (như `mobile/profile/`), URL sẽ là `.../<repo>/mobile/profile/`. Hoặc tách thành repo riêng tên `<username>.github.io` để có URL gọn nhất.

**Netlify**: kéo thả thư mục `profile/` vào [app.netlify.com/drop](https://app.netlify.com/drop), xong. Hoặc kết nối repo GitHub để tự deploy mỗi khi push (Base directory = `mobile/profile`, Build command để trống, Publish = `.`).

**Vercel**: Import repo → Framework preset *Other* → Root Directory `mobile/profile` → Deploy. Mỗi Pull Request có URL preview riêng.

Sau khi deploy: cập nhật `canonical` và `og:url`/`og:image` theo URL thật, rồi chạy lại Lighthouse trên URL thật.

---

## Lộ trình nâng cấp

1. **Thêm game**: Breakout, Flappy-style, 2048, Memory card… (xem [cách thêm game mới](#thêm-game-mới-khoảng-10-phút)).
2. **Nhạc nền & SFX**: thêm file `.ogg`/`.mp3` nhỏ (< 100 KB), phát qua `AudioBufferSourceNode` trong `shared/audio.js`; tách 2 thanh âm lượng Nhạc/SFX.
3. **Leaderboard online**: viết `SupabaseScoreRepository` (hoặc Firebase) có cùng các method `getTop/getBest/submit`, rồi đổi `export const scoreRepo = ...` trong [shared/scores.js](shared/scores.js). Game không phải sửa gì.
   ```js
   // Ví dụ Supabase (bảng scores: game_id text, name text, score int, created_at timestamptz)
   import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
   const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
   class SupabaseScoreRepository {
     async getTop(id) {
       const { data } = await db.from('scores').select('name,score,created_at')
         .eq('game_id', id).order('score', { ascending: false }).limit(5);
       return (data ?? []).map((r) => ({ name: r.name, score: r.score, date: r.created_at }));
     }
     async getBest(id) { return (await this.getTop(id))[0]?.score ?? 0; }
     async submit(id, name, score) { /* insert rồi gọi getTop để tính rank */ }
   }
   ```
   ⚠️ Điểm gửi từ client **luôn có thể bị gian lận**. Hãy bật Row Level Security, giới hạn tần suất gửi và giới hạn điểm hợp lý ở phía server (Edge Function).
4. **Form liên hệ có backend riêng**: Supabase Edge Function / Cloudflare Worker gửi email qua Resend, kèm Cloudflare Turnstile chống spam.
5. **PWA**: thêm `manifest.webmanifest` + Service Worker để cài lên màn hình chính và chơi game offline.
6. **Domain riêng**: mua domain (Namecheap, Cloudflare, hoặc tên miền .vn tại nhà đăng ký trong nước), thêm bản ghi DNS:
   - GitHub Pages: tạo file `CNAME` chứa `tenban.dev`, bản ghi `CNAME www → <username>.github.io` và 4 bản ghi `A` theo tài liệu GitHub; bật *Enforce HTTPS*.
   - Netlify/Vercel: vào *Domains* → Add, làm theo hướng dẫn DNS (HTTPS tự động).
7. **Đa ngôn ngữ (vi/en)**: tách chuỗi trong `scripts/data/` theo từng ngôn ngữ.

---

## Chuyển sang React / Next.js / Tailwind

Kiến trúc hiện tại chuyển sang framework gần như 1-1:

| Vanilla | React / Next.js |
|---|---|
| `scripts/data/*.js` | Giữ nguyên, `import` vào component |
| `scripts/core/store.js` | React Context + `useReducer`, hoặc Zustand (`persist` middleware) |
| `modules/projects.js` | `<ProjectGrid>` + `useMemo` để lọc, `<ProjectModal>` |
| `styles/main.css` (biến CSS) | Giữ biến CSS, hoặc khai báo trong `tailwind.config` → `theme.extend.colors` |
| Script theme trong `<head>` | `next-themes` (đã xử lý chống nháy màu) |
| `games/*` (iframe) | **Giữ nguyên** trong `public/games/` và nhúng bằng `<iframe>`. Đây là cách cô lập tốt nhất. Nếu muốn game là component: tạo `<GameCanvas>` với `useRef` cho canvas, khởi tạo `GameShell` trong `useEffect` và **hủy loop/listener trong hàm cleanup** |
| GitHub Pages | Vercel (tối ưu cho Next.js), hoặc `output: 'export'` để xuất tĩnh |
