/**
 * scores.js — Lớp lưu điểm (Repository pattern).
 *
 * Hiện tại: LocalScoreRepository lưu vào localStorage.
 * Sau này: viết thêm FirebaseScoreRepository / SupabaseScoreRepository có CÙNG
 * các method (async) rồi đổi biến `scoreRepo` ở cuối file — game và trang chủ
 * không phải sửa gì. Đó là lý do API trả về Promise dù localStorage là đồng bộ.
 */
import { storage } from './storage.js';

const MAX_ENTRIES = 5;
const keyOf = (gameId) => `arcade:lb:${gameId}`;

function sanitizeName(name) {
  const clean = String(name ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
  return clean || 'Player';
}

class LocalScoreRepository {
  /** @returns {Promise<Array<{name:string, score:number, date:string}>>} */
  async getTop(gameId) {
    const list = storage.get(keyOf(gameId), []);
    return Array.isArray(list) ? list : [];
  }

  async getBest(gameId) {
    const top = await this.getTop(gameId);
    return top[0]?.score ?? 0;
  }

  /**
   * Ghi điểm nếu lọt top.
   * @returns {Promise<{rank:number, top:Array, isRecord:boolean}>} rank = -1 nếu không lọt top
   */
  async submit(gameId, name, score) {
    const top = await this.getTop(gameId);
    const prevBest = top[0]?.score ?? 0;
    if (score <= 0) return { rank: -1, top, isRecord: false };

    const entry = { name: sanitizeName(name), score: Math.floor(score), date: new Date().toISOString() };
    const next = [...top, entry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
    const rank = next.indexOf(entry);
    if (rank !== -1) storage.set(keyOf(gameId), next);

    return { rank, top: next, isRecord: score > prevBest };
  }

  async clear(gameId) {
    storage.remove(keyOf(gameId));
  }
}

export const scoreRepo = new LocalScoreRepository();
