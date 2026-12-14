// 실행: node server.js  →  http://localhost:3000
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

try {
  process.loadEnvFile(path.join(__dirname, ".env"));
} catch {
  // .env가 없으면 아래 검사에서 종료
}

if (!(process.env.GG_API_KEY || "").trim()) {
  console.error(".env 파일에 GG_API_KEY를 설정해 주세요.");
  process.exit(1);
}

const { SERVICES, fetchRows, photosOrEmpty } = require("./lib/data");

const PORT = Number(process.env.PORT) || 3000;
const API_ROUTES = { "/api/spots": SERVICES.spots, "/api/restaurants": SERVICES.restaurants };

// 허용한 파일만 제공 (.env 등이 노출되지 않도록)
const STATIC_FILES = {
  "/": ["html/index.html", "text/html"],
  "/css/style.css": ["css/style.css", "text/css"],
  "/js/app.js": ["js/app.js", "text/javascript"],
};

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
      const photos = await photosOrEmpty();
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
