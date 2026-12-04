/**
 * POST /api/upload — nhận 1 ảnh (body thô, Content-Type image/jpeg|png|webp) và lưu vào Vercel Blob.
 * Trả về { url }. Giới hạn: loại file, dung lượng, và số lần tải mỗi phút theo IP.
 * Cần biến môi trường BLOB_READ_WRITE_TOKEN (tự có khi tạo Blob store gắn với project).
 */
import { put } from '@vercel/blob';

const MAX_BYTES = 1.5 * 1024 * 1024;
const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const LIMIT = 10; // số ảnh mỗi IP mỗi phút (theo từng instance, chỉ mang tính giảm lạm dụng)
const WINDOW_MS = 60_000;

// Kiểm tra chữ ký file thật, không tin Content-Type do client gửi.
export function sniff(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BYTES) return null;
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export function createHandler(putFn, now = Date.now) {
  const hits = new Map();
  return async function handler(req, res) {
    const send = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(405, { error: 'Chỉ nhận POST.' }); }

    const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
    const t = now();
    const recent = (hits.get(ip) || []).filter((x) => t - x < WINDOW_MS);
    if (recent.length >= LIMIT) return send(429, { error: 'Tải lên quá nhanh. Thử lại sau một phút.' });
    recent.push(t);
    hits.set(ip, recent);
    if (hits.size > 5000) hits.clear();

    const type = String(req.headers['content-type'] || '').split(';')[0].trim();
    if (!ALLOWED[type]) return send(415, { error: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.' });
    const declared = Number(req.headers['content-length']);
    if (declared > MAX_BYTES) return send(413, { error: 'Ảnh quá lớn (tối đa 1,5 MB).' });

    const body = await readBody(req);
    if (!body) return send(413, { error: 'Ảnh quá lớn (tối đa 1,5 MB).' });
    if (sniff(body) !== type) return send(400, { error: 'Nội dung file không phải ảnh hợp lệ.' });

    try {
      const blob = await putFn(`techreview/${ALLOWED[type]}/img.${ALLOWED[type]}`, body, {
        access: 'public', addRandomSuffix: true, contentType: type,
      });
      return send(200, { url: blob.url });
    } catch {
      return send(500, { error: 'Không lưu được ảnh. Thử lại sau.' });
    }
  };
}

export default createHandler(put);
