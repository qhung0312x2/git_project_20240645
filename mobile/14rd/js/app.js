"use strict";

const SPOT_FIELDS = [
  ["SIGUN_NM", "시군명"],
  ["TOURESRT_DIV_NM", "구분"],
  ["TOURESRT_NM", "관광지명"],
  ["APPONT_DE", "지정일자"],
  ["MAKE_PLAN_FIRST_APRV_DE", "조성계획최초승인일자"],
  ["APPONT_AR", "지정면적"],
  ["MAKE_PLAN_AR", "조성계획면적"],
  ["OPERT_MAINBD_NM", "운영주체"],
  ["REFINE_ROADNM_ADDR", "도로명주소"],
  ["REFINE_LOTNO_ADDR", "지번주소"],
  ["REFINE_ZIP_CD", "우편번호"],
  ["REFINE_WGS84_LAT", "위도"],
  ["REFINE_WGS84_LOGT", "경도"]
];

const RESTAURANT_FIELDS = [
  ["BIZPLC_NM", "사업장명"],
  ["BSN_STATE_NM", "영업상태"],
  ["LICENSG_DE", "인허가일자"],
  ["LOCPLC_FACLT_TELNO", "전화번호"],
  ["REFINE_ROADNM_ADDR", "도로명주소"],
  ["REFINE_LOTNO_ADDR", "지번주소"],
  ["REFINE_ZIP_CD", "우편번호"]
];

const state = {
  spots: { status: "loading", rows: [], cards: [] },
  restaurants: { status: "loading", rows: [], cards: [] }
};

const elements = {
  tabSpots: document.getElementById("tab-spots"),
  tabRestaurants: document.getElementById("tab-restaurants"),
  panelSpots: document.getElementById("panel-spots"),
  panelRestaurants: document.getElementById("panel-restaurants"),
  spotSigun: document.getElementById("spot-sigun"),
  spotDiv: document.getElementById("spot-div"),
  spotName: document.getElementById("spot-name"),
  spotCount: document.getElementById("spot-count"),
  spotStatus: document.getElementById("spot-status"),
  spotGrid: document.getElementById("spot-grid"),
  restaurantSigun: document.getElementById("restaurant-sigun"),
  restaurantName: document.getElementById("restaurant-name"),
  restaurantCount: document.getElementById("restaurant-count"),
  restaurantStatus: document.getElementById("restaurant-status"),
  restaurantGrid: document.getElementById("restaurant-grid"),
  detailDialog: document.getElementById("detail-dialog"),
  dialogTitle: document.getElementById("dialog-title"),
  dialogContent: document.getElementById("dialog-content"),
  dialogClose: document.getElementById("dialog-close")
};

function isPresent(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function displayValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  return String(value);
}

function formatDate(value) {
  const text = displayValue(value);
  if (/^\d{8}$/.test(text)) {
    return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  }
  return text;
}

function coordinateKey(value) {
  const text = displayValue(value);
  if (text === "") return "";
  const number = Number(text);
  return Number.isFinite(number) ? number.toFixed(5) : text;
}

function mergedFieldValues(values, fieldName) {
  const isCoordinate = fieldName === "REFINE_WGS84_LAT" || fieldName === "REFINE_WGS84_LOGT";
  const isDate = fieldName === "APPONT_DE" || fieldName === "MAKE_PLAN_FIRST_APRV_DE" || fieldName === "LICENSG_DE";
  const groups = new Map();

  values.forEach((value) => {
    if (!isPresent(value)) return;
    const display = isDate ? formatDate(value) : displayValue(value);
    if (display === "") return;
    const key = isCoordinate ? coordinateKey(value) : display;
    if (!groups.has(key)) groups.set(key, display);
  });

  const unique = Array.from(groups.values());
  if (unique.length === 0) return "";
  if (unique.length === 1) return unique[0];
  return `${unique.join(" / ")} (자료 간 값이 다름)`;
}

function mergeSpotRows(rows) {
  const merged = new Map();

  rows.forEach((row) => {
    const sigun = displayValue(row.SIGUN_NM);
    const division = displayValue(row.TOURESRT_DIV_NM);
    const name = displayValue(row.TOURESRT_NM);
    const key = JSON.stringify([sigun, division, name]);

    if (!merged.has(key)) {
      merged.set(key, { values: {}, rowCount: 0 });
    }
    const entry = merged.get(key);
    entry.rowCount += 1;

    SPOT_FIELDS.forEach(([field]) => {
      if (!entry.values[field]) entry.values[field] = [];
      if (isPresent(row[field])) entry.values[field].push(row[field]);
    });
  });

  return Array.from(merged.values()).map((entry) => {
    const mergedRow = {};
    SPOT_FIELDS.forEach(([field]) => {
      mergedRow[field] = mergedFieldValues(entry.values[field] || [], field);
    });
    return mergedRow;
  });
}

function extractSigun(row) {
  const lotAddress = displayValue(row.REFINE_LOTNO_ADDR);
  const roadAddress = displayValue(row.REFINE_ROADNM_ADDR);

  for (const address of [lotAddress, roadAddress]) {
    if (!address) continue;
    const match = address.match(/^경기도\s+([^\s]+[시군])(?:\s|$)/);
    if (match) return match[1];
  }
  return "";
}

function prepareRestaurants(rows) {
  return rows
    .filter((row) => displayValue(row.BSN_STATE_NM) === "영업중")
    .map((row) => {
      const prepared = {};
      RESTAURANT_FIELDS.forEach(([field]) => {
        prepared[field] = mergedFieldValues([row[field]], field);
      });
      prepared._SIGUN = extractSigun(row);
      return prepared;
    });
}

function setTab(activeTab) {
  const showSpots = activeTab === "spots";
  elements.tabSpots.classList.toggle("is-active", showSpots);
  elements.tabRestaurants.classList.toggle("is-active", !showSpots);
  elements.tabSpots.setAttribute("aria-selected", String(showSpots));
  elements.tabRestaurants.setAttribute("aria-selected", String(!showSpots));
  elements.panelSpots.hidden = !showSpots;
  elements.panelRestaurants.hidden = showSpots;
}

elements.tabSpots.addEventListener("click", () => setTab("spots"));
elements.tabRestaurants.addEventListener("click", () => setTab("restaurants"));

elements.tabSpots.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    setTab("restaurants");
    elements.tabRestaurants.focus();
  }
});

elements.tabRestaurants.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    setTab("spots");
    elements.tabSpots.focus();
  }
});

function replaceOptions(select, values, allLabel) {
  select.replaceChildren();
  const allOption = document.createElement("option");
  allOption.value = "";
  allOption.textContent = allLabel;
  select.append(allOption);

  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  });
}

function uniqueSorted(values) {
  return Array.from(new Set(values.filter(isPresent).map(displayValue))).sort((a, b) => a.localeCompare(b, "ko"));
}

function createStatus(type, message, retryHandler) {
  const box = document.createElement("div");
  box.className = `status-box${type === "error" ? " error" : ""}`;

  if (type === "error" && retryHandler) {
    const text = document.createElement("span");
    text.textContent = message;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "retry-button";
    button.textContent = "다시 시도";
    button.addEventListener("click", retryHandler);
    box.append(text, button);
  } else {
    box.textContent = message;
  }

  return box;
}

function appendSvgShape(svg, tag, attributes) {
  const shape = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attributes).forEach(([name, value]) => shape.setAttribute(name, value));
  svg.append(shape);
}

let photos = {};

// server.js의 key 형식과 같아야 함
function photoKey(data) {
  if (data.TOURESRT_NM !== undefined) {
    return [data.SIGUN_NM, data.TOURESRT_DIV_NM, data.TOURESRT_NM].map(displayValue).join("|");
  }
  return [data.BIZPLC_NM, data.REFINE_LOTNO_ADDR || data.REFINE_ROADNM_ADDR].map(displayValue).join("|");
}

function createPhoto(photo, fallback) {
  const figure = document.createElement("figure");
  figure.className = "card-photo";
  const image = document.createElement("img");
  image.src = photo.url;
  image.alt = photo.title;
  image.loading = "lazy";
  image.addEventListener("error", () => figure.replaceWith(fallback()));
  const caption = document.createElement("figcaption");
  const licenseNo = photo.license === "Type1" ? "1" : "3";
  caption.textContent = `사진: 한국관광공사 「${photo.title}」 · 공공누리 제${licenseNo}유형`;
  figure.append(image, caption);
  return figure;
}

// 이름에서 고정된 난수를 만듦 (이름의 뜻은 해석하지 않음)
function seededRandom(seed) {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return () => {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    return ((hash ^= hash >>> 16) >>> 0) / 4294967296;
  };
}

// 식당 장면 (viewBox 300x200). 특정 메뉴를 암시하지 않는 일반적인 모습만 그림
function drawRestaurantScene(svg, random, pick) {
  const tone = pick([
    { wall: "#fde7d3", main: "#d9694f", sub: "#f3c874", floor: "#c9a27e" },
    { wall: "#e4f1ea", main: "#3f7f6a", sub: "#a8d0bb", floor: "#b9926f" },
    { wall: "#e6edf8", main: "#4f6fa8", sub: "#b7c8e8", floor: "#a98a72" },
    { wall: "#f7e6ec", main: "#b5607c", sub: "#efc0cd", floor: "#b08d76" },
    { wall: "#fff3cc", main: "#c58a2b", sub: "#f0d58a", floor: "#9c7a5b" }
  ]);
  const rect = (x, y, width, height, fill, rx = 0) => appendSvgShape(svg, "rect", { x, y, width, height, fill, rx });
  const circle = (cx, cy, r, fill) => appendSvgShape(svg, "circle", { cx, cy, r, fill });
  const path = (d, fill) => appendSvgShape(svg, "path", { d, fill });
  const line = (d, stroke, width) => appendSvgShape(svg, "path", { d, fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round" });
  const dish = (x, y, size) => {
    appendSvgShape(svg, "ellipse", { cx: x, cy: y, rx: size, ry: size * 0.36, fill: "#ffffff" });
    appendSvgShape(svg, "ellipse", { cx: x, cy: y - 1, rx: size * 0.6, ry: size * 0.2, fill: pick(["#f0b45a", "#8fb56a", "#e07a5f"]) });
  };
  rect(0, 0, 300, 200, tone.wall);

  const layouts = [
    // 가게 앞
    () => {
      rect(0, 172, 300, 28, tone.floor);
      rect(45, 45, 210, 127, "#fffaf0", 4);
      rect(70, 98, 70, 52, "#9cc3c9", 3);
      rect(170, 98, 52, 74, tone.main, 3);
      circle(212, 137, 3, tone.sub);
      for (let i = 0; i < 7; i += 1) {
        rect(45 + i * 30, 52, 30, 26, i % 2 ? "#ffffff" : tone.main);
        circle(60 + i * 30, 78, 15, i % 2 ? "#ffffff" : tone.main);
      }
      circle(55, 160, 14, "#6a9a5b");
      rect(47, 166, 16, 12, tone.floor, 2);
    },
    // 야외 테라스
    () => {
      circle(60 + random() * 180, 38, 18, tone.sub);
      rect(0, 150, 300, 50, "#cfe3c4");
      rect(148, 62, 4, 110, "#7a5c46");
      path("M70 80 Q150 20 230 80Z", tone.main);
      path("M118 80 Q150 30 182 80Z", "#ffffff");
      rect(95, 132, 110, 8, tone.floor, 4);
      line("M105 140 V178 M195 140 V178", tone.floor, 6);
      line("M70 118 V178 M70 150 H92 V178 M230 118 V178 M230 150 H208 V178", tone.main, 6);
      dish(125, 129, 17);
      dish(176, 129, 17);
    },
    // 창가 자리
    () => {
      rect(75, 28, 150, 92, "#bfe0f2", 6);
      path("M75 120 L130 70 L165 104 L190 86 L225 120Z", "#8fbf9f");
      line("M150 28 V120 M75 74 H225", "#ffffff", 5);
      path("M62 20 H92 Q86 80 62 124Z M238 20 H208 Q214 80 238 124Z", tone.main);
      rect(0, 160, 300, 40, tone.floor);
      rect(60, 138, 180, 12, "#ffffff", 4);
      rect(75, 150, 150, 14, tone.sub);
      dish(108, 136, 22);
      dish(192, 136, 22);
      rect(146, 114, 8, 24, "#7fb3a3", 3);
      circle(150, 110, 7, tone.main);
    },
    // 주방 카운터
    () => {
      for (const x of [90, 150, 210]) {
        line(`M${x} 0 V38`, "#6b5a4d", 2);
        path(`M${x - 18} 58 Q${x} 22 ${x + 18} 58Z`, tone.main);
        circle(x, 60, 5, "#ffe9a8");
      }
      rect(60, 94, 180, 6, tone.floor, 2);
      for (let i = 0; i < 6; i += 1) rect(72 + i * 28, 74 + (i % 3) * 4, 16, 20 - (i % 3) * 4, i % 2 ? tone.sub : "#ffffff", 3);
      rect(0, 140, 300, 60, tone.floor);
      rect(0, 136, 300, 10, "#fffaf0");
      rect(95, 108, 48, 28, tone.main, 6);
      line("M88 112 H150 M110 100 q-6 -8 0 -14 M128 100 q-6 -8 0 -14", "#8b8b8b", 3);
      dish(200, 132, 24);
    },
    // 위에서 본 상차림
    () => {
      rect(0, 0, 300, 200, tone.floor);
      rect(55, 25, 190, 150, tone.sub, 12);
      circle(150, 100, 55, "#ffffff");
      circle(150, 100, 38, tone.wall);
      for (let i = 0; i < 7; i += 1) circle(130 + random() * 40, 82 + random() * 36, 6 + random() * 5, pick(["#e07a5f", "#8fb56a", "#f0b45a"]));
      line("M82 62 V145 M74 62 V80 Q82 92 90 80 V62", "#7d7d7d", 4);
      line("M218 82 V145", "#7d7d7d", 4);
      appendSvgShape(svg, "ellipse", { cx: 218, cy: 70, rx: 9, ry: 14, fill: "#7d7d7d" });
      circle(220, 42, 12, tone.main);
    }
  ];
  pick(layouts)();
}

function finishIllustration(picture, svg) {
  const label = document.createElement("span");
  label.className = "illustration-label";
  label.textContent = "일러스트";
  picture.append(svg, label);
  return picture;
}

function createIllustration(type, seed) {
  const scenes = {
    관광지: [
      ["circle", { cx: "274", cy: "43", r: "23", fill: "#f3c874" }],
      ["path", { d: "M0 148 76 72l63 55 75-86 94 109 62-59 70 66v63H0Z", fill: "#9fc8ad" }],
      ["path", { d: "M0 171 105 99l83 70 91-50 96 62 65-42v61H0Z", fill: "#668f76" }],
      ["path", { d: "M0 185c87-17 127 14 216 0s135-13 224 1v14H0Z", fill: "#d8e8d7" }]
    ],
    관광단지: [
      ["circle", { cx: "298", cy: "42", r: "20", fill: "#f2c774" }],
      ["path", { d: "M0 139 87 78l68 53 75-68 93 79 74-54 43 34v77H0Z", fill: "#b4d2b7" }],
      ["path", { d: "M0 169 105 109l69 53 84-41 100 48 82-49v62H0Z", fill: "#83aa8d" }],
      ["path", { d: "M136 145h54v43h-54z", fill: "#e6c997" }],
      ["path", { d: "m128 147 35-30 36 30Z", fill: "#bd815d" }],
      ["path", { d: "M157 162h13v26h-13z", fill: "#8a654e" }],
      ["path", { d: "M247 152h45v36h-45z", fill: "#f0d7a9" }],
      ["path", { d: "m240 154 29-25 30 25Z", fill: "#cd8e67" }],
      ["path", { d: "M263 166h12v22h-12z", fill: "#8a654e" }]
    ],
    관광특구: [
      ["circle", { cx: "305", cy: "38", r: "20", fill: "#f3c874" }],
      ["path", { d: "M0 143 88 83l76 53 73-64 91 73 72-52 47 35v70H0Z", fill: "#b8d5bd" }],
      ["path", { d: "M0 169 104 111l73 50 86-42 94 49 90-52v62H0Z", fill: "#88ad91" }],
      ["path", { d: "M86 133h71v55H86z", fill: "#f1d7ae" }],
      ["path", { d: "M78 137h87v12H78z", fill: "#ce8e68" }],
      ["path", { d: "M97 155h16v18H97zm30 0h16v18h-16z", fill: "#83a9a0" }],
      ["path", { d: "M225 142h76v46h-76z", fill: "#e9c99c" }],
      ["path", { d: "M216 146h94v11h-94z", fill: "#b8795b" }],
      ["path", { d: "M240 163h17v25h-17zm32 0h17v16h-17z", fill: "#8eaaa0" }]
    ],
    neutral: [
      ["rect", { x: "0", y: "0", width: "420", height: "200", fill: "#edf1eb" }],
      ["circle", { cx: "210", cy: "91", r: "40", fill: "#d4e2d6" }],
      ["path", { d: "M0 155 108 94l83 46 95-58 134 76v42H0Z", fill: "#a9c5ae" }],
      ["path", { d: "M0 175c84-17 153 13 229 0s126-14 191 0v25H0Z", fill: "#7fa58b" }]
    ]
  };
  const scene = scenes[type] || scenes.neutral;
  const picture = document.createElement("div");
  picture.className = "card-illustration";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 420 200");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");

  const random = seededRandom(seed);
  const pick = (list) => list[Math.floor(random() * list.length)];
  if (type === "관광식당") {
    svg.setAttribute("viewBox", "0 0 300 200");
    drawRestaurantScene(svg, random, pick);
    return finishIllustration(picture, svg);
  }
  const sky = pick([
    { back: "#dff0fb", sun: "#f6c453" },
    { back: "#fde7d3", sun: "#ee8a5b" },
    { back: "#e9e4f7", sun: "#f4b6c2" },
    { back: "#e4f4ea", sun: "#f2d16b" },
    { back: "#2f4468", sun: "#f4f1d0" },
    { back: "#fff4cf", sun: "#f09a4a" }
  ]);
  appendSvgShape(svg, "rect", { x: 0, y: 0, width: 420, height: 200, fill: sky.back });
  appendSvgShape(svg, "circle", { cx: 40 + random() * 340, cy: 28 + random() * 30, r: 15 + random() * 14, fill: sky.sun });
  for (let i = Math.floor(random() * 4); i > 0; i -= 1) {
    appendSvgShape(svg, "ellipse", { cx: random() * 420, cy: 18 + random() * 55, rx: 20 + random() * 26, ry: 8 + random() * 5, fill: "#ffffff", opacity: 0.7 });
  }

  // 지형과 건물: 좌우 반전과 색조를 바꿈 (해와 전체 배경 도형은 위에서 새로 그림)
  const land = document.createElementNS("http://www.w3.org/2000/svg", "g");
  if (random() < 0.5) land.setAttribute("transform", "translate(420 0) scale(-1 1)");
  land.style.filter = `hue-rotate(${Math.round(random() * 70 - 35)}deg)`;
  scene
    .filter(([tag, a]) => !(tag === "circle" && a.fill !== "#d4e2d6") && a.width !== "420")
    .forEach(([tag, attributes]) => appendSvgShape(land, tag, attributes));
  svg.append(land);

  for (let i = 2 + Math.floor(random() * 5); i > 0; i -= 1) {
    const x = 12 + random() * 396;
    const y = 178 + random() * 16;
    const size = 12 + random() * 16;
    const fill = pick(["#4f7d5c", "#6a9a5b", "#c9825a", "#d89aa6"]);
    appendSvgShape(svg, "rect", { x: x - 2, y: y - size * 0.5, width: 4, height: size * 0.7, fill: "#7a5c46" });
    if (random() < 0.5) appendSvgShape(svg, "circle", { cx: x, cy: y - size * 0.9, r: size * 0.55, fill });
    else appendSvgShape(svg, "path", { d: `M${x} ${y - size * 1.7} l${size * 0.55} ${size * 1.3} h${-size * 1.1}Z`, fill });
  }
  return finishIllustration(picture, svg);
}

function appendDetailRow(list, label, value) {
  if (!isPresent(value)) return;
  const row = document.createElement("div");
  row.className = "detail-row";
  const term = document.createElement("dt");
  term.textContent = label;
  const description = document.createElement("dd");
  description.textContent = displayValue(value);
  row.append(term, description);
  list.append(row);
}

function openCardDetails(title, subtitle, category, fields, data) {
  elements.dialogTitle.textContent = title;
  elements.dialogContent.replaceChildren();
  const details = document.createElement("dl");
  details.className = "card-details";
  if (!fields.some(([field]) => field === "TOURESRT_DIV_NM")) appendDetailRow(details, "구분", category);
  if (subtitle && !fields.some(([field]) => field === "SIGUN_NM")) appendDetailRow(details, "시군", subtitle);

  fields.forEach(([field, label]) => {
    const value = displayValue(data[field]);
    if (value !== "") appendDetailRow(details, label, value);
  });

  const photo = photos[photoKey(data)];
  if (photo) elements.dialogContent.append(createPhoto(photo, () => document.createTextNode("")));
  elements.dialogContent.append(details);
  elements.detailDialog.showModal();
}

function createCard(title, subtitle, category, illustrationType, fields, data) {
  const card = document.createElement("article");
  card.className = "card";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-haspopup", "dialog");
  card.setAttribute("aria-controls", "detail-dialog");
  const photo = photos[photoKey(data)];
  const illustration = () => createIllustration(illustrationType, photoKey(data));
  card.append(photo ? createPhoto(photo, illustration) : illustration());

  const body = document.createElement("div");
  body.className = "card-body";
  const badge = document.createElement("span");
  badge.className = "card-category";
  badge.textContent = category;
  body.append(badge);
  const heading = document.createElement("h2");
  heading.className = "card-title";
  heading.textContent = title;
  body.append(heading);
  if (subtitle) {
    const subheading = document.createElement("p");
    subheading.className = "card-subtitle";
    subheading.textContent = subtitle;
    body.append(subheading);
  }

  const address = displayValue(data.REFINE_ROADNM_ADDR) || displayValue(data.REFINE_LOTNO_ADDR);
  if (address) {
    const addressLine = document.createElement("p");
    addressLine.className = "card-address";
    addressLine.textContent = address;
    body.append(addressLine);
  }
  card.append(body);
  card.addEventListener("click", () => openCardDetails(title, subtitle, category, fields, data));
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openCardDetails(title, subtitle, category, fields, data);
    }
  });
  return card;
}

// 사진이 있는 항목을 앞으로 (나머지 순서는 유지)
function sortPhotosFirst(rows) {
  rows.sort((a, b) => Boolean(photos[photoKey(b)]) - Boolean(photos[photoKey(a)]));
}

function renderSpots() {
  elements.spotGrid.replaceChildren();
  elements.spotStatus.replaceChildren();
  elements.spotCount.textContent = "";

  if (state.spots.status === "loading") {
    elements.spotStatus.append(createStatus("loading", "불러오는 중"));
    return;
  }

  if (state.spots.status === "error") {
    elements.spotStatus.append(createStatus("error", "관광지 데이터를 불러오지 못했습니다.", loadSpots));
    return;
  }

  const sigun = elements.spotSigun.value;
  const division = elements.spotDiv.value;
  const nameQuery = elements.spotName.value.trim();

  const displayed = state.spots.cards.filter((row) => {
    if (sigun && displayValue(row.SIGUN_NM) !== sigun) return false;
    if (division && displayValue(row.TOURESRT_DIV_NM) !== division) return false;
    if (nameQuery && !displayValue(row.TOURESRT_NM).includes(nameQuery)) return false;
    return true;
  });

  sortPhotosFirst(displayed);
  elements.spotCount.textContent = `표시 결과 ${displayed.length}건`;
  if (displayed.length === 0) {
    elements.spotStatus.append(createStatus("empty", "표시할 관광지가 없습니다."));
    return;
  }

  const fragment = document.createDocumentFragment();
  displayed.forEach((row) => {
    const title = displayValue(row.TOURESRT_NM);
    const subtitle = displayValue(row.SIGUN_NM);
    const category = displayValue(row.TOURESRT_DIV_NM);
    const illustrationType = ["관광지", "관광단지", "관광특구"].find((type) => category.includes(type)) || "neutral";
    fragment.append(createCard(title, subtitle, category, illustrationType, SPOT_FIELDS, row));
  });
  elements.spotGrid.append(fragment);
}

function renderRestaurants() {
  elements.restaurantGrid.replaceChildren();
  elements.restaurantStatus.replaceChildren();
  elements.restaurantCount.textContent = "";

  if (state.restaurants.status === "loading") {
    elements.restaurantStatus.append(createStatus("loading", "불러오는 중"));
    return;
  }

  if (state.restaurants.status === "error") {
    elements.restaurantStatus.append(createStatus("error", "관광식당 데이터를 불러오지 못했습니다.", loadRestaurants));
    return;
  }

  const sigun = elements.restaurantSigun.value;
  const nameQuery = elements.restaurantName.value.trim();

  const displayed = state.restaurants.cards.filter((row) => {
    if (sigun && row._SIGUN !== sigun) return false;
    if (nameQuery && !displayValue(row.BIZPLC_NM).includes(nameQuery)) return false;
    return true;
  });

  sortPhotosFirst(displayed);
  elements.restaurantCount.textContent = `표시 결과 ${displayed.length}건`;
  if (displayed.length === 0) {
    elements.restaurantStatus.append(createStatus("empty", "표시할 관광식당이 없습니다."));
    return;
  }

  const fragment = document.createDocumentFragment();
  displayed.forEach((row) => {
    const title = displayValue(row.BIZPLC_NM);
    fragment.append(createCard(title, row._SIGUN, "관광식당", "관광식당", RESTAURANT_FIELDS, row));
  });
  elements.restaurantGrid.append(fragment);
}

async function fetchRows(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("API_ERROR");
  const data = await response.json();
  if (!data || !Array.isArray(data.rows)) throw new Error("INVALID_RESPONSE");
  return data.rows;
}

// 사진은 보조 정보: 실패하면 일러스트를 그대로 사용
async function loadPhotos() {
  try {
    const response = await fetch("/api/photos");
    if (!response.ok) return;
    photos = (await response.json()).photos ?? {};
    renderSpots();
    renderRestaurants();
  } catch (_error) {
    photos = {};
  }
}

async function loadSpots() {
  state.spots.status = "loading";
  renderSpots();
  try {
    const rows = await fetchRows("/api/spots");
    state.spots.rows = rows;
    state.spots.cards = mergeSpotRows(rows);
    state.spots.status = "ready";

    replaceOptions(elements.spotSigun, uniqueSorted(state.spots.cards.map((row) => row.SIGUN_NM)), "전체");
    replaceOptions(elements.spotDiv, uniqueSorted(state.spots.cards.map((row) => row.TOURESRT_DIV_NM)), "전체");
  } catch (_error) {
    state.spots.status = "error";
  }
  renderSpots();
}

async function loadRestaurants() {
  state.restaurants.status = "loading";
  renderRestaurants();
  try {
    const rows = await fetchRows("/api/restaurants");
    state.restaurants.rows = rows;
    state.restaurants.cards = prepareRestaurants(rows);
    state.restaurants.status = "ready";

    replaceOptions(elements.restaurantSigun, uniqueSorted(state.restaurants.cards.map((row) => row._SIGUN)), "전체");
  } catch (_error) {
    state.restaurants.status = "error";
  }
  renderRestaurants();
}

elements.spotSigun.addEventListener("change", renderSpots);
elements.spotDiv.addEventListener("change", renderSpots);
elements.spotName.addEventListener("input", renderSpots);
elements.restaurantSigun.addEventListener("change", renderRestaurants);
elements.restaurantName.addEventListener("input", renderRestaurants);
elements.dialogClose.addEventListener("click", () => elements.detailDialog.close());

renderSpots();
renderRestaurants();
loadSpots();
loadRestaurants();
loadPhotos();
