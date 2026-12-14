# Tiến độ dự án Voxel World (cập nhật 2026-12-14)

Dự án: game 3D khối (kiểu Minecraft) bằng HTML + CSS + JavaScript + Three.js r128, làm từng Part theo `game-project-guide.md`, quy tắc code theo `coding-conventions.md`. Chú thích kiểu 수업 모드 (tiếng Hàn, đánh dấu `[NEW]`).

Mã nguồn ở `voxel-world/`: `index.html`, `css/style.css`, `assets/textures/`, `docs/credits.md`, và `src/` (ES module, cần Live Server):
`config`, `game-state`, `scene-setup`, `simplex-noise`, `terrain` (độ cao, dữ liệu chunk), `chunk-manager` (tạo/gỡ chunk, mesh từng chunk, `setBlockAt`), `block-textures`, `player`, `block-interaction`, `main`.

## Quy trình đã thống nhất
- Mỗi Part: đọc code → đề xuất kế hoạch → chờ xác nhận → làm → kiểm tra từng tiêu chí trên Chrome → commit khi người dùng đã thử bằng Live Server.
- Giao việc cho Copilot CLI: Copilot sửa bản sao trong thư mục tạm (không `.env`, chỉ cho ghi file, cấm shell), Claude review diff rồi áp dụng. Việc lớn chia song song cho Copilot và các agent theo quyền sở hữu file, kèm một hợp đồng giao diện chung (như Part 6).
- Chỉ stage đúng thư mục `voxel-world/` khi commit. Không dùng `git add .`, vì `mobile/12rd1/js/bus.js` trên máy chứa khóa API thật.

## Đã làm (đều đã commit, nhánh hiện tại `feat/voxel-part5`, chưa push)
| Part | Nội dung | Commit |
|---|---|---|
| 1 | Bầu trời, đất, click để bắt đầu, xoay góc nhìn | `cea9f9c` |
| 2 | Địa hình simplex noise, `InstancedMesh` | `fb416ba` |
| 3 | Raycaster, phá/đặt khối, dấu ngắm | `6bd1a41` |
| 4 | WASD, trọng lực, nhảy, va chạm | `65dd0f6` |
| — | Tách `main.js` thành module trong `src/` | `368d4cc` |
| 5 | Texture: mặt trên cỏ, mặt bên/dưới đất, ảnh tự vẽ 16x16, màu dự phòng, độ sáng xám theo độ cao | `d5c124f` |
| 6 | Chunk 16x16, render distance 3, gỡ chunk xa (hysteresis +1), `modifiedBlocks` giữ khối đã sửa | `36acec4` |

Part 6 đã kiểm tra trên Chrome (9 mục, khung hình dài nhất 17 ms khi đi nhanh) bằng script sự kiện giả lập.

## Chưa làm / chưa xác nhận
- Chưa push nhánh nào lên GitHub.
- Pointer lock và click chuột thật chỉ do người dùng tự thử trên Live Server; kiểm tra tự động dùng sự kiện giả lập.
- Giữ Space nhảy liên tục khi chạm đất (chưa chặn; người dùng chưa trả lời có muốn chặn không).
- Part 7 (inventory 1–4): hiện mọi khối là `'grass'`; `chunk-manager.js` dùng một `InstancedMesh` mỗi chunk với vật liệu `'grass'`, cần tách mesh theo loại khối. `PLACED_BLOCK_TYPE` đang cố định.
- Part 8 (lưu/đọc): `state.modifiedBlocks` đã là danh sách "chỉ khối thay đổi" để lưu; `applyChunkModifiedBlocks` quét toàn bộ `modifiedBlocks` mỗi lần tạo chunk, nếu danh sách lớn nên lập chỉ mục theo chunk.
- Part 9 (địa hình theo độ cao + zombie), Part 10 (thanh máu + kiểm tra cuối).
- `CLAUDE.md`, `coding-conventions.md`, `game-project-guide.md` và file này chưa theo dõi trong git.
