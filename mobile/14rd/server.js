// 실행: node server.js  →  http://localhost:3000
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

try {
  process.loadEnvFile(path.join(__dirname, ".env"));
} catch {
  // .env가 없으면 아래 검사에서 종료
}

const API_KEY = (process.env.GG_API_KEY || "").trim();
if (!API_KEY) {
  console.error(".env 파일에 GG_API_KEY를 설정해 주세요.");
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;
const API_BASE = "https://openapi.gg.go.kr";

// 브라우저 경로 → Open API 서비스명 (인증키는 공용)
const API_ROUTES = {
  "/api/spots": "TouristResort",
  "/api/restaurants": "TourismRestaurant",
};

// ---- 사진: 한국관광공사 TourAPI ----
const TOUR_KEY = (process.env.TOUR_API_KEY || "").trim();
const TOUR_URL = "https://apis.data.go.kr/B551011/KorService2/searchKeyword2";
const PHOTO_TTL = 24 * 60 * 60 * 1000;

// 표기만 다르고 위치가 같은 것으로 직접 확인한 이름
const ALIASES = {
  "대성": "대성리 국민관광지",
  "소요산": "소요산국민관광지",
  "중원해물모듬짬뽕": "중원해물모듬짬뽕 본점",
};

const text = (v) => String(v ?? "").trim();
const norm = (v) => text(v).replace(/\([^)]*\)|\[[^\]]*\]|\s/g, "");
const distanceKm = (lat1, lng1, lat2, lng2) => Math.hypot((lat1 - lat2) * 111, (lng1 - lng2) * 88);

async function searchTour(keyword) {
  const query = new URLSearchParams({
    serviceKey: TOUR_KEY, MobileOS: "ETC", MobileApp: "GGTour", _type: "json",
    numOfRows: "30", lDongRegnCd: "41", keyword,
  });
  const res = await fetch(`${TOUR_URL}?${query}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`TourAPI HTTP ${res.status}`);
  const { response } = await res.json();
  if (response?.header?.resultCode !== "0000") throw new Error(`TourAPI ${response?.header?.resultCode}`);
  return response.body.items?.item ?? [];
}

// 이름, 시군, 위치가 모두 맞는 경우에만 사진을 연결
async function findPhoto(place) {
  const name = norm(place.name);
  const names = place.food ? [name] : [name, name + norm(place.division), name + "관광지"];
  if (ALIASES[place.name]) names.push(norm(ALIASES[place.name]));

  const hit = (await searchTour(name)).find((item) => {
    const typeOk = place.food ? item.contenttypeid === "39" : !["15", "32", "39"].includes(item.contenttypeid);
    if (!typeOk || !item.firstimage || !["Type1", "Type3"].includes(item.cpyrhtDivCd)) return false;
    if (!text(item.addr1).includes(place.sigun) || !names.includes(norm(item.title))) return false;
    // 좌표가 없으면: 식당은 제외, 관광지는 이름과 시군으로 판단
    if (!place.coords.length) return !place.food;
    const limit = place.food ? 0.3 : 3;
    return place.coords.some(([lat, lng]) => distanceKm(lat, lng, Number(item.mapy), Number(item.mapx)) <= limit);
  });

  return hit && {
    url: hit.firstimage.replace(/^http:/, "https:"),
    title: hit.title,
    license: hit.cpyrhtDivCd,
  };
}

async function buildPhotos() {
  const [spots, restaurants] = await Promise.all([
    fetchRows(API_ROUTES["/api/spots"]),
    fetchRows(API_ROUTES["/api/restaurants"]),
  ]);
  const places = new Map();
  const add = (key, info, row) => {
    const place = places.get(key) ?? { ...info, key, coords: [] };
    if (row.REFINE_WGS84_LAT && row.REFINE_WGS84_LOGT) {
      place.coords.push([Number(row.REFINE_WGS84_LAT), Number(row.REFINE_WGS84_LOGT)]);
    }
    places.set(key, place);
  };

  // key 형식은 js/app.js의 photoKey와 같아야 함
  for (const row of spots.rows) {
    const info = { name: text(row.TOURESRT_NM), division: text(row.TOURESRT_DIV_NM), sigun: text(row.SIGUN_NM) };
    add([info.sigun, info.division, info.name].join("|"), info, row);
  }
  for (const row of restaurants.rows) {
    if (row.BSN_STATE_NM !== "영업중") continue;
    const address = text(row.REFINE_LOTNO_ADDR) || text(row.REFINE_ROADNM_ADDR);
    const sigun = /^경기도\s+(\S+[시군])(\s|$)/.exec(address)?.[1];
    if (sigun) add([text(row.BIZPLC_NM), address].join("|"), { name: text(row.BIZPLC_NM), sigun, food: true }, row);
  }

  const photos = {};
  const list = [...places.values()];
  for (let i = 0; i < list.length; i += 5) {
    await Promise.all(list.slice(i, i + 5).map(async (place) => {
      const photo = await findPhoto(place);
      if (photo) photos[place.key] = photo;
    }));
  }
  return photos;
}

let photoCache;
function getPhotos() {
  if (!photoCache || Date.now() - photoCache.at > PHOTO_TTL) {
    const entry = { at: Date.now(), data: buildPhotos() };
    entry.data.catch(() => { if (photoCache === entry) photoCache = undefined; });
    photoCache = entry;
  }
  return photoCache.data;
}

// 허용한 파일만 제공 (.env 등이 노출되지 않도록)
const STATIC_FILES = {
  "/": ["html/index.html", "text/html"],
  "/css/style.css": ["css/style.css", "text/css"],
  "/js/app.js": ["js/app.js", "text/javascript"],
};

async function fetchRows(service) {
  const query = new URLSearchParams({ KEY: API_KEY, Type: "json", pIndex: "1", pSize: "1000" });
  const res = await fetch(`${API_BASE}/${service}?${query}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const data = await res.json();
  // 오류 응답은 { RESULT: { CODE, MESSAGE } } 형태, 정상 응답은 서비스명 키의 배열
  const [head, body] = data[service] ?? [];
  if (!body?.row) throw new Error(data.RESULT?.CODE ?? "unexpected response");

  return { total: head.head[0].list_total_count, rows: body.row };
}

function send(res, status, type, body) {
  res.writeHead(status, { "Content-Type": `${type}; charset=utf-8` });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const pathname = req.url.split("?")[0];

  if (Object.hasOwn(API_ROUTES, pathname)) {
    try {
      send(res, 200, "application/json", JSON.stringify(await fetchRows(API_ROUTES[pathname])));
    } catch (err) {
      console.error("Open API error:", err.message);
      send(res, 502, "application/json", JSON.stringify({ error: "데이터를 불러오지 못했습니다." }));
    }
    return;
  }

  if (pathname === "/api/photos") {
    try {
      const photos = TOUR_KEY ? await getPhotos() : {};
      send(res, 200, "application/json", JSON.stringify({ photos }));
    } catch (err) {
      console.error("Photo API error:", err.message);
      send(res, 502, "application/json", JSON.stringify({ error: "사진을 불러오지 못했습니다." }));
    }
    return;
  }

  if (!Object.hasOwn(STATIC_FILES, pathname)) return send(res, 404, "text/plain", "Not Found");

  const [file, type] = STATIC_FILES[pathname];
  try {
    send(res, 200, type, await fs.readFile(path.join(__dirname, file)));
  } catch {
    send(res, 404, "text/plain", "Not Found");
  }
});

server.listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
