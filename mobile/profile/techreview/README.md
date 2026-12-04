# TechReview — máy chủ lưu ảnh

Mặc định (`UPLOAD_ENDPOINT` trống trong `config.js`) ảnh lưu trong trình duyệt. Để lưu ảnh lên máy chủ:

1. Trên Vercel, tạo project từ repo này và đặt **Root Directory** = `mobile/profile`.
2. Trong project, vào **Storage** → tạo **Blob** store và gắn vào project (tự thêm `BLOB_READ_WRITE_TOKEN`).
3. Deploy. Hàm `api/upload.js` sẽ chạy tại `/api/upload`.
4. Sửa `techreview/config.js`: `export const UPLOAD_ENDPOINT = '/api/upload';` rồi deploy lại.

Giới hạn của hàm: chỉ nhận JPEG/PNG/WebP (kiểm tra chữ ký file), tối đa 1,5 MB mỗi ảnh, 10 ảnh/phút/IP (tính theo từng instance, chỉ giảm lạm dụng). Ai cũng tải lên được, và ảnh có link công khai.

Lưu ý: chỉ ảnh nằm trên máy chủ. Danh sách sản phẩm và đánh giá vẫn lưu trong trình duyệt từng người.
