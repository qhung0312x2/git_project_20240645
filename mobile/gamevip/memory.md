# Tiến độ dự án Voxel World (cập nhật 2026-12-14)

Dự án: game 3D khối (kiểu Minecraft) bằng HTML + CSS + JavaScript + Three.js r128, làm từng Part theo `game-project-guide.md`, quy tắc code theo `coding-conventions.md`. Chú thích kiểu 수업 모드 (tiếng Hàn, đánh dấu `[NEW]`).

Mã nguồn ở `voxel-world/`: `index.html`, `css/style.css`, `assets/textures/`, `docs/credits.md`, và `src/` (ES module, cần Live Server):
`config`, `game-state`, `scene-setup`, `simplex-noise`, `terrain` (độ cao, dữ liệu chunk), `chunk-manager` (tạo/gỡ chunk, mesh theo loại khối, `setBlockAt`), `block-textures`, `inventory` (phím 1–4, thanh 4 ô), `player`, `block-interaction`, `main`.

## Quy tắc làm việc (người dùng đã chốt)
- Mỗi Part: đọc code → lập kế hoạch → chờ xác nhận → làm → kiểm tra từng tiêu chí trên Chrome → commit khi người dùng đã thử bằng Live Server.
- Việc lớn chia song song: Copilot (viết trên bản sao tạm, chỉ ghi file, cấm shell, Claude review diff rồi áp dụng) + 3 agent theo quyền sở hữu file, kèm một hợp đồng giao diện chung (`scratchpad\partN-contract.md`).
- **Luôn ghi vào file này những việc đã làm và những việc chưa làm được** (yêu cầu của người dùng, 2026-12-14).
- Trước mỗi commit: xem toàn bộ index bằng `git diff --cached --name-only` (không chỉ thư mục hiện tại), chỉ stage `voxel-world/` (và file tài liệu khi người dùng muốn). Không `git add .`: `mobile/12rd1/js/bus.js` trên máy có khóa API thật.
- Ngôn ngữ: trả lời tiếng Việt; commit message tiếng Anh theo Conventional Commits; mô tả PR hiện đang viết bằng tiếng Anh.

## Đã làm
| Part | Nội dung | Commit |
|---|---|---|
| 1 | Bầu trời, đất, click để bắt đầu, xoay góc nhìn | `cea9f9c` |
| 2 | Địa hình simplex noise, `InstancedMesh` | `fb416ba` |
| 3 | Raycaster, phá/đặt khối, dấu ngắm | `6bd1a41` |
| 4 | WASD, trọng lực, nhảy, va chạm | `65dd0f6` |
| — | Tách `main.js` thành module trong `src/` | `368d4cc` |
| 5 | Texture cỏ/đất tự vẽ 16x16, màu dự phòng, độ sáng xám theo độ cao | `d5c124f` |
| 6 | Chunk 16x16, render distance 3, gỡ chunk xa, `modifiedBlocks` giữ khối đã sửa | `36acec4` |
| 7 | Inventory phím 1–4 (cỏ, gỗ, đá, gạch), thanh 4 ô, mesh theo loại khối trong từng chunk | `06bb29e` |
| — | Tài liệu: `CLAUDE.md`, `coding-conventions.md`, `game-project-guide.md`, `memory.md` | `f904992` |

- Part 7 kiểm tra trên Chrome: 15 mục đạt (giao diện, phím, đặt từng loại, giữ loại khối sau khi gỡ chunk, hồi quy Part 4–6, khung hình dài nhất 30,8 ms khi đi nhanh).
- Đã push `feat/voxel-part7` (gồm Part 1–7 và commit tài liệu) lên GitHub. **PR #14** "모바일앱개발 기말과제 제출" (main ← feat/voxel-part7) đã có sẵn khi push (không phải do Claude tạo); đã thêm mô tả tiếng Anh. Chưa merge.
- Dọn dẹp: đã đóng các tab Chrome và dừng các server tạm (cổng 5512, 5514) sau mỗi lần kiểm tra.

## Part 8 — XONG, commit `2a55cde` (nhánh `feat/voxel-part8`, chưa push; người dùng đã thử Live Server: chạy tốt)
Lưu/đọc `localStorage` (khóa `voxelWorld:changedBlocks:v1`, chỉ khối đã sửa) + phím R + hiệu ứng vỡ khối. Người dùng đã chọn **bấm R hai lần trong 2 giây** để reset.
Phân công song song (hợp đồng: `scratchpad\part8-contract.md`): Copilot `src/storage.js`; Agent A `src/particles.js` + `block-interaction.js`; Agent B `config`, `game-state`, `chunk-manager`, `world-reset.js`, `main`, `index.html`, `style.css`; Agent C `part8-test.js` (kiểm tra nhiều pha qua nạp lại trang).
Trạng thái (14/12): Copilot, Agent A, Agent B đã xong và đã ghép vào `voxel-world/`; `node --check` đạt cho mọi file trong `src/`. Agent C đã viết `part8-test.js`. **Đã chạy trên Chrome (14/12): 4 pha save/loaded/corrupt/partial đều PASS (~35 mục), console sạch, hồi quy script Part 7 đạt 15/15; đã dọn localStorage, tab, server.** Chưa thử click chuột thật/pointer lock và chưa đo FPS trên máy người dùng. Người dùng xác nhận chạy tốt trên Live Server, đã commit `2a55cde`. Lưu ý: `storage.js` do Copilot viết, Copilot không chạy được `node --check` nên tôi tự chạy; `world-reset.js` đã đọc lại, logic khớp hợp đồng. Chưa xác nhận: sau reset, người chơi đang đứng trên khối đã đặt sẽ rơi xuống (cố ý không đổi vị trí).

## Chưa làm / chưa xác nhận
- Part 8: toàn bộ phần trên còn dang dở. Cần review file của Copilot, ghép, chạy kiểm tra trên Chrome (nhớ vá `requestAnimationFrame` bằng `MessageChannel` vì tab Chrome của tôi bị giới hạn 1 khung hình/giây), rồi người dùng thử trên Live Server trước khi commit. Cuối kiểm tra phải xóa `localStorage` của cổng 5512.
- Part 9 (địa hình theo độ cao + zombie) và Part 10 (thanh máu + kiểm tra cuối): chưa bắt đầu.
- Pointer lock và click chuột thật chưa kiểm tra tự động (chỉ sự kiện giả lập); số khung hình trên máy người dùng chưa đo.
- Giữ Space nhảy liên tục khi chạm đất: chưa chặn, người dùng chưa trả lời có muốn chặn không.
- PR #14 chứa thêm 3 commit cũ không thuộc Voxel World (`8dd6036`, `739ff45`, `76c6938`, sửa `mobile/profile`) vì nhánh Part 1 tách từ `fix/timeline-cinemay`; `main` đi trước 1 commit (#10). Chưa quyết định đổi base hay để nguyên.
- Part 8 sẽ không đẩy lên PR #14 trừ khi người dùng yêu cầu push; `feat/voxel-part8` chỉ có trên máy.
- Sự cố đã xử lý: commit Part 7 đầu tiên (`b8737c2`, chưa push) từng chứa cả `bus.js` (có khóa API thật) do IDE stage sẵn; đã `reset --soft`, bỏ stage mọi file ngoài `voxel-world/` rồi commit lại (`06bb29e`). Các commit Part 4–7 đã kiểm tra, không commit nào chứa `bus.js`. Khóa đó vẫn nằm trong lịch sử GitHub từ trước; chưa biết người dùng đã cấp lại chưa. IDE có thể đang tự stage `bus.js`.
- Việc nhỏ: có thể xóa các thư mục tạm `copilot-part1…8` trong scratchpad; `applyChunkModifiedBlocks` quét toàn bộ `modifiedBlocks` mỗi lần tạo chunk (nếu danh sách lớn nên lập chỉ mục theo chunk); các file `.idea/deviceManager.xml` và `gradle-daemon-jvm.properties` cố ý không commit.

## Trạng thái nhánh (14/12)
- Đã merge `feat/voxel-part8` vào `main` **ở máy** (merge commit `b2a84cf`, Part 1–8 + 4 file tài liệu + 3 commit cũ của `mobile/profile`). **Chưa push.** `main` local đang chậm hơn `origin/main` 1 commit (#10) — trước khi push cần `git pull` (hoặc merge origin/main) rồi push; PR #14 (`feat/voxel-part7`) sẽ thành thừa nếu push main.
- Việc tiếp theo: lập kế hoạch Part 9, làm trên nhánh mới `feat/voxel-part9` từ `main`.
- (15/12) **Đang làm Part 9 + Part 10 cùng lúc** trên nhánh `feat/voxel-part9` (từ `main`). Người dùng đã chốt: làm theo đề xuất, không hỏi lại; chọn tách `physics.js`. Đã làm: tôi viết sẵn `config.js` (hằng số Part 9–10, trời tối hơn) và `game-state.js` (`zombies`, `health`, `invincibleRemainingSec`, `isGameOver`, DOM thanh máu/game over); hợp đồng `scratchpad\part9-10-contract.md`; đã giao Copilot (`terrain-layers.js`, `zombie-spawn.js`, `damage-rules.js`, chạy ở `scratchpad\copilot-part9`), Agent A (terrain, snow.png, HTML/CSS, `part9-10-test.js`), Agent B (physics, zombie, player, main), Agent C (health, game-over, block-interaction, world-reset). Phím restart là **Enter** (R đã dùng cho reset thế giới). Tiến độ (15/12): Agent B, Agent C, Copilot đã xong và đã review/ghép (Copilot: tôi sửa header và bỏ `sqrt` ở `zombie-spawn.js` cho đúng hợp đồng; test node 14 mục PASS cho 3 file thuần). `node --check` đạt cho mọi file trong `src/`, kiểm tra import/export chéo đạt. `terrain.js` của Agent A đã đọc, đúng. Chưa làm: chờ Agent A báo xong (HTML/CSS thanh máu + game over, `snow.png`, `credits.md`, `part9-10-test.js`) và review phần đó; chạy Chrome (nhớ vá rAF bằng MessageChannel, dọn localStorage/tab/server); chỉnh `SNOW_MIN_TOP_Y` theo phân bố độ cao thật; người dùng thử Live Server; commit. Chưa kiểm tra: hướng mặt zombie (mô hình đối xứng nên không ảnh hưởng), pointer lock/click thật.
- (15/12) **ĐÃ MERGE (fast-forward) VÀ PUSH `main` = `a7a3b09`** theo yêu cầu người dùng; `main` trùng `origin/main`. Nhánh `feat/voxel-part9` chỉ có trên máy (trùng `main`, có thể xóa). Ghi chú "main chậm 1 commit #10" ở trên đã lỗi thời. PR #14 (`feat/voxel-part7`) giờ thừa, chưa đóng. `memory.md` vẫn chưa commit.
- (15/12, trước khi merge) Đã commit Part 9 + 10: `a7a3b09` trên nhánh `feat/voxel-part9`. Gộp 1 commit (18 file trong `voxel-world/`) vì `main.js`/`config.js`/`game-state.js` chứa cả hai Part, tách ra thì commit đầu không chạy. `memory.md` chưa commit. Chưa push/PR/merge: cần `git pull` origin/main trước (main local chậm 1 commit #10). Người dùng chưa xác nhận đã thử Live Server trước khi yêu cầu commit.
- (15/12, trước khi commit) **Part 9 + 10 đã ghép xong, kiểm tra Chrome đạt** (chờ người dùng thử Live Server). Cả 3 agent và Copilot đã xong; tôi đã review toàn bộ. `part9-10-test.js` (scratchpad): **33 PASS, 0 FAIL, 0 WARN** trên cổng 5512 (phân lớp 12544 cột, 5 zombie, sát thương 10/lần, bất tử 1 giây, GAME OVER, Enter restart giữ khối đã đặt, chặn chuột/R khi game over, hồi quy Part 3–8, console sạch). Lần chạy đầu có 1 FAIL `zombie-standing` là test sai (zombie nhảy liên tục khi bị chặn nên 5 mẫu/100ms trượt); đã đo dày: không con nào lọt khối hay chìm → sửa test (100 mẫu/20ms + thêm `zombie-never-inside-blocks`). Đã nhìn bằng mắt: tuyết trên đỉnh, cỏ/đất, trời tối hơn, zombie, thanh máu, màn GAME OVER. Đã đóng tab và dừng server 5512/5513, localStorage sạch. `SNOW_MIN_TOP_Y = 17` cho ~11% cột là tuyết (1398/12544), chưa chỉnh. **Chưa kiểm tra:** pointer lock/click chuột thật, FPS thực tế trên máy người dùng và khi đi xa (tiêu chí Part 10 "không đứng hình"), hướng/hành vi zombie khi nhảy liên tục trước vách (có thể trông giật), bản lưu cũ có khối `grass` đặt tay (không ảnh hưởng). Phím restart = Enter. Việc tiếp: người dùng thử → commit (đề xuất 2 commit: `feat(voxel-world): add height-based terrain and zombies`, `feat(voxel-world): add health bar and game over`; hoặc 1 commit nếu khó tách vì `main.js`/`config.js`/`game-state.js` chứa cả hai Part) → PR/merge.
- (15/12, trước đó) Đã đọc code và lập kế hoạch Part 9 (độ cao + zombie, chia Copilot + Agent A/B/C). **Chờ người dùng xác nhận**, chưa tạo nhánh, chưa viết `part9-contract.md`, chưa sửa file nào. Câu hỏi mở: tách `physics.js` dùng chung cho player và zombie (khuyến nghị) hay để zombie có bản va chạm riêng.
