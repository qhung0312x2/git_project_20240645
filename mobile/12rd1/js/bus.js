// CẤU HÌNH API: để khóa trống và nhập khóa tạm trong giao diện.
const BUS_API_ENDPOINT = "https://apis.data.go.kr/6410000/busarrivalservice/v2"; // Địa chỉ dịch vụ xe buýt Gyeonggi-do.
const BUS_API_KEY = ""; // Không nhúng API key thật ở đây vì khóa frontend có thể bị công khai và lạm dụng.
const OPERATION_PATH = "/getBusArrivalList"; // Thao tác lấy danh sách xe buýt sắp đến trạm.
const REFRESH_INTERVAL_SECONDS = 20; // Chu kỳ cập nhật tự động tính bằng giây.
const STATIONS_STORAGE_KEY = "gyeonggi-bit-quick-stations-v1"; // Khóa lưu danh sách trạm quen thuộc trong trình duyệt.

// Các ID trạm mẫu có thể cần thay bằng mã trạm đang hoạt động trên cổng API Gyeonggi.
const DEFAULT_STATIONS = [ // Khai báo ba trạm nhanh để dùng giao diện ngay lập tức.
  { id: "suwon-station", name: "수원역 · AK플라자", direction: "인계동 방면", stationId: "200000115" }, // Trạm mẫu tại Suwon.
  { id: "suwon-cityhall", name: "수원시청", direction: "권선구 방면", stationId: "200000037" }, // Trạm mẫu tại Suwon.
  { id: "byeongjeom", name: "병점역 · 화성", direction: "동탄 방면", stationId: "233000115" } // Trạm mẫu tại Hwaseong.
]; // Kết thúc danh sách trạm mẫu.

// Dữ liệu demo đa dạng tuyến xe; các thời gian này không phải thông tin giao thông trực tiếp.
const MOCK_ARRIVALS = [ // Khai báo các chuyến mẫu của nhiều loại xe.
  { routeName: "13-1", routeTypeName: "일반 시내버스", predictTime1: 1, locationNo1: 2, remainSeatCnt1: 18, lowPlate1: "1", predictTime2: 9, locationNo2: 7, remainSeatCnt2: 11 }, // Xe buýt thường và chuyến kế.
  { routeName: "M5107", routeTypeName: "광역급행버스", predictTime1: 4, locationNo1: 5, remainSeatCnt1: 23, lowPlate1: "0", predictTime2: 16, locationNo2: 12, remainSeatCnt2: 8 }, // Xe ghế ngồi liên tỉnh.
  { routeName: "H2", routeTypeName: "마을버스", predictTime1: 7, locationNo1: 4, remainSeatCnt1: 9, lowPlate1: "1", predictTime2: 19, locationNo2: 11, remainSeatCnt2: 4 }, // Xe buýt làng có sàn thấp.
  { routeName: "700-2", routeTypeName: "직행좌석버스", predictTime1: 12, locationNo1: 10, remainSeatCnt1: 31, lowPlate1: "0", predictTime2: 24, locationNo2: 19, remainSeatCnt2: 16 }, // Xe ghế ngồi còn nhiều chỗ.
  { routeName: "마을 6", routeTypeName: "마을버스", predictTime1: 0, locationNo1: 0, remainSeatCnt1: 6, lowPlate1: "1", predictTime2: null, locationNo2: null, remainSeatCnt2: null } // Xe làng đang đến và chưa có chuyến kế.
]; // Kết thúc dữ liệu mẫu.

const elements = { // Lưu các phần tử giao diện dùng chung.
  alertBanner: document.querySelector("#alert-banner"), // Vùng cảnh báo lỗi API.
  alertMessage: document.querySelector("#alert-message"), // Nội dung cảnh báo lỗi.
  alertUseMock: document.querySelector("#alert-use-mock"), // Nút chuyển nhanh sang dữ liệu mẫu.
  alertDismiss: document.querySelector("#alert-dismiss"), // Nút đóng cảnh báo.
  mockModeButton: document.querySelector("#mock-mode-button"), // Nút chọn chế độ dữ liệu mẫu.
  liveModeButton: document.querySelector("#live-mode-button"), // Nút chọn chế độ API thật.
  stationList: document.querySelector("#quick-stations-list"), // Danh sách trạm quen thuộc.
  stationCount: document.querySelector("#station-count"), // Nhãn số lượng trạm.
  stationForm: document.querySelector("#station-form"), // Biểu mẫu thêm trạm.
  stationName: document.querySelector("#station-name"), // Ô nhập tên trạm mới.
  stationDirection: document.querySelector("#station-direction"), // Ô nhập hướng đi mới.
  stationId: document.querySelector("#station-id"), // Ô nhập mã trạm mới.
  stationTitle: document.querySelector("#selected-station-name"), // Tiêu đề trạm đang chọn.
  stationDirectionTitle: document.querySelector("#selected-station-direction"), // Hướng đi của trạm đang chọn.
  apiKey: document.querySelector("#api-key"), // Ô nhập khóa API chỉ giữ trong bộ nhớ trang.
  walkTime: document.querySelector("#walk-time"), // Bộ chọn số phút đi bộ.
  arrivalList: document.querySelector("#arrival-list"), // Danh sách chuyến xe đến.
  emptyState: document.querySelector("#empty-state"), // Trạng thái khi không có xe đến.
  loadingState: document.querySelector("#loading-state"), // Trạng thái đang tải.
  boardStatus: document.querySelector("#board-status"), // Dòng trạng thái bảng xe.
  lastUpdated: document.querySelector("#last-updated"), // Thời điểm cập nhật gần nhất.
  refreshButton: document.querySelector("#refresh-button"), // Nút làm mới thủ công.
  autoRefresh: document.querySelector("#auto-refresh"), // Công tắc cập nhật tự động.
  refreshCountdown: document.querySelector("#refresh-countdown"), // Đồng hồ đếm ngược lần cập nhật.
  themeToggle: document.querySelector("#theme-toggle"), // Nút chuyển giao diện sáng tối.
  systemClock: document.querySelector("#system-clock") // Đồng hồ hiện tại trên bảng.
}; // Kết thúc danh sách phần tử giao diện.

let stations = loadStations(); // Đọc trạm đã lưu hoặc dùng ba trạm mẫu.
let activeStationId = stations[0]?.id ?? null; // Chọn trạm đầu tiên làm mặc định.
let useMockData = true; // Bật dữ liệu mẫu ngay khi mở ứng dụng.
let refreshCountdown = REFRESH_INTERVAL_SECONDS; // Khởi tạo thời gian đếm ngược.
let refreshTimerId = null; // Lưu bộ hẹn giờ cập nhật.
let requestInProgress = false; // Ngăn gửi nhiều yêu cầu API cùng lúc.
let activeAbortController = null; // Lưu bộ điều khiển để hủy yêu cầu cũ khi đổi trạm.
let latestRequestToken = 0; // Phân biệt kết quả mới với yêu cầu đã bị hủy.
let currentArrivals = []; // Lưu chuyến đang hiển thị để cập nhật tiện ích đi bộ ngay lập tức.

function loadStations() { // Đọc và kiểm tra danh sách trạm đã lưu.
  try { // Bắt lỗi nếu trình duyệt chặn localStorage hoặc dữ liệu hỏng.
    const storedStations = localStorage.getItem(STATIONS_STORAGE_KEY); // Đọc dữ liệu trạm đã lưu.
    if (!storedStations) return [...DEFAULT_STATIONS]; // Dùng trạm mẫu khi chưa có dữ liệu lưu.
    const parsedStations = JSON.parse(storedStations); // Chuyển chuỗi JSON thành danh sách.
    if (Array.isArray(parsedStations) && parsedStations.every((station) => station.id && station.name && station.stationId)) return parsedStations; // Chỉ nhận danh sách có trường bắt buộc.
    showAlert("저장된 정류장 목록이 올바르지 않아 기본 정류장 목록으로 복원합니다."); // Thông báo nếu dữ liệu lưu không đúng dạng.
    return [...DEFAULT_STATIONS]; // Khôi phục danh sách mặc định.
  } catch (error) { // Bắt lỗi truy cập hoặc phân tích dữ liệu lưu.
    showAlert("브라우저에서 정류장 목록을 읽을 수 없습니다. 기본 정류장으로 계속 이용할 수 있습니다."); // Nêu rõ sự cố lưu trữ.
    return [...DEFAULT_STATIONS]; // Dùng danh sách mặc định để ứng dụng tiếp tục hoạt động.
  } // Kết thúc xử lý đọc dữ liệu.
} // Kết thúc hàm đọc trạm.

function saveStations() { // Lưu danh sách trạm mới nhất vào trình duyệt.
  try { // Bắt lỗi nếu bộ nhớ trình duyệt không khả dụng.
    localStorage.setItem(STATIONS_STORAGE_KEY, JSON.stringify(stations)); // Lưu danh sách trạm dưới dạng JSON.
    return true; // Báo lưu dữ liệu thành công.
  } catch (error) { // Bắt lỗi bộ nhớ đầy hoặc bị chặn.
    showAlert("브라우저에 정류장을 저장할 수 없습니다. 브라우저 저장 공간 설정을 확인해 주세요."); // Hiển thị lỗi lưu dữ liệu.
    return false; // Báo lưu dữ liệu thất bại.
  } // Kết thúc xử lý lưu dữ liệu.
} // Kết thúc hàm lưu trạm.

function showAlert(message) { // Hiển thị thông báo lỗi dễ hiểu.
  elements.alertMessage.textContent = message; // Gán lỗi dưới dạng văn bản an toàn.
  elements.alertBanner.hidden = false; // Mở vùng cảnh báo.
} // Kết thúc hàm hiển thị lỗi.

function hideAlert() { // Ẩn vùng cảnh báo.
  elements.alertBanner.hidden = true; // Đóng vùng cảnh báo.
  elements.alertMessage.textContent = ""; // Xóa nội dung thông báo cũ.
} // Kết thúc hàm ẩn lỗi.

function cancelCurrentRequest() { // Dừng yêu cầu cũ trước khi đổi trạm hoặc chế độ.
  latestRequestToken += 1; // Làm mất hiệu lực mọi phản hồi đang chờ.
  if (activeAbortController) activeAbortController.abort(); // Hủy lệnh fetch nếu đang chạy.
  activeAbortController = null; // Bỏ tham chiếu bộ điều khiển cũ.
  requestInProgress = false; // Cho phép yêu cầu mới bắt đầu.
  elements.loadingState.hidden = true; // Ẩn trạng thái tải của yêu cầu cũ.
  elements.refreshButton.disabled = false; // Bật lại nút làm mới.
} // Kết thúc hàm hủy yêu cầu cũ.

function getActiveStation() { // Tìm trạm đang được chọn.
  return stations.find((station) => station.id === activeStationId) ?? null; // Trả về trạm hoặc giá trị rỗng.
} // Kết thúc hàm tìm trạm đang chọn.

function renderStations() { // Vẽ danh sách trạm quen thuộc.
  elements.stationList.replaceChildren(); // Xóa nội dung danh sách cũ.
  elements.stationCount.textContent = String(stations.length); // Cập nhật số trạm.
  for (const station of stations) { // Tạo từng thẻ trạm.
    const row = document.createElement("div"); // Tạo vùng chứa một trạm.
    row.className = "quick-station"; // Gán kiểu cho hàng trạm.
    const selectButton = document.createElement("button"); // Tạo nút chọn trạm.
    selectButton.className = "station-select"; // Gán kiểu cho nút trạm.
    selectButton.type = "button"; // Ngăn nút gửi biểu mẫu ngoài ý muốn.
    selectButton.setAttribute("aria-pressed", String(station.id === activeStationId)); // Thông báo trạm nào đang được chọn.
    const name = document.createElement("strong"); // Tạo tên trạm.
    name.textContent = station.name; // Đưa tên trạm vào DOM an toàn.
    const direction = document.createElement("span"); // Tạo dòng hướng đi.
    direction.textContent = station.direction; // Đưa hướng đi vào DOM an toàn.
    const id = document.createElement("small"); // Tạo dòng mã trạm.
    id.textContent = `정류장 ID ${station.stationId}`; // Hiển thị mã trạm để dễ kiểm tra.
    selectButton.append(name, direction, id); // Thêm thông tin vào nút chọn.
    selectButton.addEventListener("click", () => selectStation(station.id)); // Chọn trạm khi nhấn vào thẻ.
    const deleteButton = document.createElement("button"); // Tạo nút xóa trạm.
    deleteButton.className = "delete-station"; // Gán kiểu cho nút xóa.
    deleteButton.type = "button"; // Ngăn nút gửi biểu mẫu.
    deleteButton.textContent = "×"; // Hiển thị ký hiệu xóa.
    deleteButton.setAttribute("aria-label", `${station.name} 정류장 삭제`); // Cung cấp nhãn cho công nghệ trợ năng.
    deleteButton.addEventListener("click", () => deleteStation(station.id)); // Xóa trạm khi nhấn nút.
    row.append(selectButton, deleteButton); // Thêm nút chọn và xóa vào hàng.
    elements.stationList.append(row); // Thêm hàng vào danh sách.
  } // Kết thúc vòng tạo danh sách.
} // Kết thúc hàm vẽ trạm.

function selectStation(stationId) { // Chuyển sang trạm người dùng chọn.
  cancelCurrentRequest(); // Hủy kết quả cũ nếu người dùng đổi trạm giữa lúc tải.
  activeStationId = stationId; // Cập nhật mã trạm đang xem.
  renderStations(); // Cập nhật trạng thái nút đang chọn.
  renderActiveStation(); // Cập nhật bảng xe của trạm mới.
  refreshData(); // Tải dữ liệu theo chế độ hiện tại.
} // Kết thúc hàm chọn trạm.

function renderActiveStation() { // Hiển thị thông tin trạm đang xem.
  const station = getActiveStation(); // Lấy trạm đang chọn.
  elements.stationTitle.textContent = station?.name ?? "선택한 정류장이 없습니다"; // Hiển thị tên trạm hoặc trạng thái rỗng.
  elements.stationDirectionTitle.textContent = station ? `${station.direction} · 정류장 ID ${station.stationId}` : "정류장을 추가하거나 선택해 주세요."; // Hiển thị hướng đi và mã trạm.
} // Kết thúc hàm vẽ thông tin trạm.

function deleteStation(stationId) { // Xóa một trạm khỏi danh sách quen thuộc.
  cancelCurrentRequest(); // Hủy dữ liệu cũ trước khi cập nhật bảng.
  stations = stations.filter((station) => station.id !== stationId); // Loại trạm đã chọn khỏi danh sách.
  if (activeStationId === stationId) activeStationId = stations[0]?.id ?? null; // Chọn trạm đầu tiên còn lại nếu xóa trạm hiện tại.
  saveStations(); // Lưu thay đổi vào trình duyệt.
  renderStations(); // Vẽ lại danh sách trạm.
  renderActiveStation(); // Cập nhật phần thông tin trạm.
  refreshData(); // Cập nhật bảng xe cho trạm hiện tại.
} // Kết thúc hàm xóa trạm.

function addStation(event) { // Xử lý gửi biểu mẫu thêm trạm.
  event.preventDefault(); // Ngăn trình duyệt tải lại trang.
  const name = elements.stationName.value.trim(); // Đọc tên trạm đã nhập.
  const direction = elements.stationDirection.value.trim(); // Đọc hướng đi đã nhập.
  const stationId = elements.stationId.value.trim(); // Đọc mã trạm đã nhập.
  if (!name || !direction || !/^[0-9]{4,15}$/.test(stationId)) { // Kiểm tra dữ liệu bắt buộc và định dạng mã trạm.
    showAlert("정류장 이름과 방면을 입력하고, 정류장 ID는 숫자 4~15자리로 입력해 주세요."); // Hiển thị hướng dẫn dữ liệu hợp lệ.
    return; // Dừng khi dữ liệu không hợp lệ.
  } // Kết thúc kiểm tra dữ liệu.
  if (stations.some((station) => station.stationId === stationId)) { // Ngăn lưu trùng mã trạm.
    showAlert("이미 즐겨찾기에 등록된 정류장 ID입니다."); // Thông báo mã trạm đã tồn tại.
    return; // Dừng khi mã trạm bị trùng.
  } // Kết thúc kiểm tra trùng lặp.
  cancelCurrentRequest(); // Hủy truy vấn trạm hiện tại trước khi đổi trạm.
  const station = { id: `station-${Date.now()}`, name, direction, stationId }; // Tạo bản ghi trạm mới.
  stations.push(station); // Thêm trạm vào danh sách.
  activeStationId = station.id; // Chọn trạm vừa thêm.
  elements.stationForm.reset(); // Xóa nội dung biểu mẫu.
  saveStations(); // Lưu danh sách sau khi thêm.
  renderStations(); // Vẽ lại danh sách trạm.
  renderActiveStation(); // Hiển thị thông tin trạm vừa thêm.
  refreshData(); // Cập nhật bảng xe của trạm mới.
} // Kết thúc hàm thêm trạm.

function parseMinutes(value) { // Chuyển thời gian hoặc số trạm thành giá trị hợp lệ.
  if (value === null || value === undefined || value === "") return null; // Không coi dữ liệu trống là số không.
  const number = Number(value); // Chuyển giá trị API thành số.
  return Number.isFinite(number) && number >= 0 ? number : null; // Trả về null khi API gửi giá trị không hợp lệ.
} // Kết thúc hàm phân tích số.

function isLowFloor(value) { // Chuẩn hóa giá trị xe sàn thấp từ API.
  return ["1", "true", "yes", "y", "저상"].includes(String(value ?? "").trim().toLowerCase()); // Nhận biết các dạng giá trị đúng thường gặp.
} // Kết thúc hàm nhận biết xe sàn thấp.

function normalizeArrival(record) { // Chuẩn hóa một bản ghi chuyến xe cho giao diện.
  const typeName = String(record.routeTypeName ?? record.routeType ?? record.routeTypeNm ?? "시내버스"); // Đọc tên hoặc mã loại xe.
  const lowerType = typeName.toLowerCase(); // Chuẩn hóa chữ để phân loại.
  const category = /village|마을/.test(lowerType) ? "village" : /express|seat|좌석|광역|직행|시외/.test(lowerType) ? "express" : "city"; // Phân loại xe thường, ghế ngồi hoặc xe làng.
  return { // Trả về bản ghi dùng chung cho giao diện.
    routeName: String(record.routeName ?? record.busRouteName ?? record.routeId ?? "—"), // Lấy số hiệu tuyến.
    typeName, // Giữ tên loại xe để hiển thị.
    category, // Lưu loại badge.
    first: { minutes: parseMinutes(record.predictTime1 ?? record.arrival1Time), stops: parseMinutes(record.locationNo1 ?? record.stationCount1), seats: parseMinutes(record.remainSeatCnt1 ?? record.remainSeat1), lowFloor: isLowFloor(record.lowPlate1 ?? record.lowFloorYn1) }, // Chuẩn hóa chuyến thứ nhất.
    second: { minutes: parseMinutes(record.predictTime2 ?? record.arrival2Time), stops: parseMinutes(record.locationNo2 ?? record.stationCount2), seats: parseMinutes(record.remainSeatCnt2 ?? record.remainSeat2), lowFloor: isLowFloor(record.lowPlate2 ?? record.lowFloorYn2) } // Chuẩn hóa chuyến kế tiếp.
  }; // Kết thúc bản ghi chuẩn hóa.
} // Kết thúc hàm chuẩn hóa chuyến xe.

function parseApiPayload(text, contentType) { // Đọc phản hồi JSON hoặc XML của API.
  const trimmedText = text.trim(); // Bỏ khoảng trắng ngoài dữ liệu phản hồi.
  if (!trimmedText) throw new Error("공공데이터 포털에서 빈 응답을 받았습니다."); // Báo lỗi khi phản hồi rỗng.
  const isXml = contentType.includes("xml") || trimmedText.startsWith("<"); // Nhận biết phản hồi dạng XML.
  if (!isXml) return JSON.parse(trimmedText); // Phân tích JSON nếu phản hồi không phải XML.
  const xml = new DOMParser().parseFromString(trimmedText, "application/xml"); // Phân tích văn bản XML trong trình duyệt.
  if (xml.querySelector("parsererror")) throw new Error("공공데이터 포털에서 올바르지 않은 XML 응답을 받았습니다."); // Báo lỗi định dạng XML.
  const records = Array.from(xml.getElementsByTagName("busArrivalList"), (node) => Array.from(node.children).reduce((record, child) => { record[child.tagName] = child.textContent; return record; }, {})); // Chuyển phần tử xe đến thành đối tượng.
  const resultCode = xml.getElementsByTagName("resultCode")[0]?.textContent; // Đọc mã kết quả API.
  const resultMessage = xml.getElementsByTagName("resultMessage")[0]?.textContent; // Đọc thông báo lỗi API.
  return { response: { msgHeader: { resultCode, resultMessage }, msgBody: { busArrivalList: records } } }; // Chuẩn hóa XML về dạng cấu trúc thống nhất.
} // Kết thúc hàm phân tích phản hồi.

function extractApiRecords(payload) { // Lấy danh sách chuyến xe từ phản hồi API.
  const envelope = payload.response ?? payload; // Hỗ trợ cấu trúc có hoặc không có response.
  const header = envelope.msgHeader ?? payload.msgHeader ?? {}; // Lấy mã trạng thái API.
  const resultCode = String(header.resultCode ?? header.resultCd ?? ""); // Chuẩn hóa mã kết quả.
  if (resultCode && !["0", "00", "200"].includes(resultCode)) throw new Error(header.resultMessage ?? header.resultMsg ?? `API에서 오류 코드 ${resultCode}를 반환했습니다.`); // Hiển thị lỗi cổng dữ liệu nếu có.
  const body = envelope.msgBody ?? payload.msgBody ?? envelope; // Lấy phần nội dung có danh sách chuyến.
  const list = body.busArrivalList ?? body.items?.item ?? body.item ?? []; // Hỗ trợ các dạng danh sách phổ biến.
  if (Array.isArray(list)) return list; // Trả danh sách dạng mảng.
  return list && typeof list === "object" ? [list] : []; // Chuyển một bản ghi đơn thành mảng.
} // Kết thúc hàm lấy danh sách API.

function buildApiUrl(station) { // Tạo URL API với serviceKey được mã hóa đúng một lần.
  const rawKey = elements.apiKey.value.trim() || BUS_API_KEY; // Ưu tiên khóa nhập tạm, sau đó mới dùng cấu hình mã nguồn.
  if (!rawKey) throw new Error("API 키가 없습니다. API 키 입력란에 서비스 키를 입력하거나 샘플 데이터를 선택해 주세요."); // Nhắc nhập khóa API nếu chưa cấu hình.
  const serviceKey = rawKey.includes("%") ? rawKey : encodeURIComponent(rawKey); // Không mã hóa lần hai nếu khóa đã có escape URL.
  const query = new URLSearchParams({ stationId: station.stationId, format: "json" }); // Mã hóa stationId và định dạng phản hồi.
  return `${BUS_API_ENDPOINT}${OPERATION_PATH}?serviceKey=${serviceKey}&${query.toString()}`; // Ghép URL thao tác và tham số truy vấn.
} // Kết thúc hàm tạo URL.

async function fetchLiveArrivals(station, signal) { // Gọi API xe đến trạm và chuẩn hóa kết quả.
  const response = await fetch(buildApiUrl(station), { method: "GET", signal, headers: { Accept: "application/json, application/xml, text/xml" } }); // Gửi GET và chấp nhận JSON hoặc XML.
  if (!response.ok) throw new Error(`공공데이터 포털에서 HTTP ${response.status} 오류를 반환했습니다. API 키, 정류장 ID 및 서비스 이용 권한을 확인해 주세요.`); // Giải thích lỗi HTTP.
  const payload = parseApiPayload(await response.text(), response.headers.get("content-type") ?? ""); // Đọc phản hồi theo định dạng API trả về.
  return extractApiRecords(payload).map(normalizeArrival); // Trả về các chuyến đã chuẩn hóa.
} // Kết thúc hàm gọi API.

function createTextElement(tagName, className, text) { // Tạo phần tử văn bản an toàn.
  const element = document.createElement(tagName); // Tạo phần tử HTML mới.
  element.className = className; // Gán lớp giao diện.
  element.textContent = text; // Chèn nội dung dưới dạng văn bản thuần.
  return element; // Trả phần tử vừa tạo.
} // Kết thúc hàm tạo phần tử văn bản.

function getWalkStatus(minutes) { // So sánh thời gian xe tới với thời gian đi bộ.
  const walkMinutes = Number(elements.walkTime.value); // Đọc thời gian đi bộ đã chọn.
  if (minutes === null) return { text: "도착 예정 시간 없음", className: "walk-status walk-unknown" }; // Trả trạng thái khi không có thời gian dự kiến.
  if (minutes > walkMinutes + 2) return { text: "여유 있게 도착 가능", className: "walk-status walk-ready" }; // Báo còn dư thời gian để đi bộ.
  if (minutes >= walkMinutes) return { text: "출발 서두르기", className: "walk-status walk-tight" }; // Báo nên xuất phát ngay.
  return { text: "버스를 놓칠 수 있어요", className: "walk-status walk-missed" }; // Báo xe có thể đến trước khi đi bộ ra trạm.
} // Kết thúc hàm tính trạng thái đi bộ.

function formatArrivalTime(minutes) { // Hiển thị thời gian dự kiến theo dạng dễ đọc.
  if (minutes === null) return "—"; // Hiển thị gạch ngang nếu không có dữ liệu.
  return minutes === 0 ? "곧 도착" : `${minutes}분`; // Hiển thị xe đang đến hoặc số phút còn lại.
} // Kết thúc hàm định dạng thời gian.

function createTripCell(trip, isNext) { // Tạo ô thông tin cho một chuyến xe.
  const cell = document.createElement("div"); // Tạo vùng ô chuyến xe.
  cell.className = isNext ? "trip-cell next-trip" : "trip-cell"; // Phân biệt chuyến đầu và chuyến sau.
  cell.append(createTextElement("strong", "trip-time", formatArrivalTime(trip.minutes))); // Hiển thị thời gian dự kiến.
  cell.append(createTextElement("span", "trip-details", trip.stops === null ? "정류장 정보 없음" : `${trip.stops}개 정류장 전`)); // Hiển thị số trạm còn lại.
  if (trip.seats !== null) cell.append(createTextElement("span", "seat-count", `♙ 잔여 좌석 ${trip.seats}석`)); // Hiển thị số ghế trống nếu có.
  if (trip.lowFloor) cell.append(createTextElement("span", "low-floor-tag", "♿ 저상버스")); // Hiển thị thông tin xe sàn thấp nếu có.
  if (!isNext) { // Chỉ hiển thị lời khuyên đi bộ cho chuyến sắp tới.
    const walkStatus = getWalkStatus(trip.minutes); // Tính trạng thái đi bộ.
    cell.append(createTextElement("span", walkStatus.className, walkStatus.text)); // Gắn trạng thái canh giờ.
  } // Kết thúc nhánh chuyến đầu.
  return cell; // Trả ô chuyến xe vừa tạo.
} // Kết thúc hàm tạo ô chuyến xe.

function renderArrivals(arrivals) { // Vẽ danh sách tuyến xe đến trạm.
  currentArrivals = arrivals; // Lưu dữ liệu đang hiển thị để các điều khiển có thể dùng lại.
  elements.arrivalList.replaceChildren(); // Xóa danh sách chuyến cũ.
  elements.emptyState.hidden = arrivals.length > 0; // Hiện trạng thái trống nếu không có xe.
  for (const arrival of arrivals) { // Vẽ từng tuyến xe.
    const row = document.createElement("article"); // Tạo hàng cho một tuyến.
    row.className = "arrival-row"; // Gán lớp giao diện tuyến xe.
    const route = document.createElement("div"); // Tạo vùng tên tuyến và phân loại.
    route.className = "route-cell"; // Gán lớp vùng tên tuyến.
    route.append(createTextElement("strong", `route-badge route-${arrival.category}`, arrival.routeName)); // Hiển thị số hiệu tuyến có màu phân loại.
    route.append(createTextElement("span", "route-type", arrival.typeName)); // Hiển thị loại xe.
    row.append(route, createTripCell(arrival.first, false), createTripCell(arrival.second, true)); // Thêm hai chuyến đến kế tiếp.
    elements.arrivalList.append(row); // Thêm hàng tuyến vào bảng.
  } // Kết thúc vòng vẽ tuyến.
} // Kết thúc hàm vẽ chuyến xe.

function setLoading(isLoading) { // Cập nhật trạng thái tải dữ liệu.
  elements.loadingState.hidden = !isLoading; // Hiện hoặc ẩn vòng tải.
  elements.refreshButton.disabled = isLoading; // Chặn nhấn làm mới khi yêu cầu đang chạy.
  if (isLoading) elements.boardStatus.textContent = "정보를 불러오는 중…"; // Hiển thị trạng thái đang tải.
} // Kết thúc hàm cập nhật tải.

function updateDataModeButtons() { // Cập nhật nút chọn chế độ dữ liệu.
  elements.mockModeButton.classList.toggle("is-active", useMockData); // Đánh dấu nút dữ liệu mẫu.
  elements.liveModeButton.classList.toggle("is-active", !useMockData); // Đánh dấu nút dữ liệu thật.
  elements.mockModeButton.setAttribute("aria-pressed", String(useMockData)); // Cập nhật trợ năng chế độ mẫu.
  elements.liveModeButton.setAttribute("aria-pressed", String(!useMockData)); // Cập nhật trợ năng chế độ thật.
} // Kết thúc hàm cập nhật nút chế độ.

async function refreshData() { // Làm mới dữ liệu theo chế độ đang chọn.
  const station = getActiveStation(); // Lấy trạm đang xem.
  if (!station) { // Kiểm tra danh sách trạm có rỗng.
    renderArrivals([]); // Xóa các chuyến xe cũ.
    elements.boardStatus.textContent = "정류장을 추가하거나 선택해 주세요."; // Hướng dẫn chọn trạm.
    elements.lastUpdated.textContent = "업데이트 전"; // Xóa giờ cập nhật cũ.
    return; // Dừng khi không có trạm để tra cứu.
  } // Kết thúc nhánh không có trạm.
  if (requestInProgress) return; // Không tạo thêm yêu cầu khi lần làm mới trước còn chạy.
  const requestToken = ++latestRequestToken; // Đánh dấu mã của lần làm mới hiện tại.
  requestInProgress = true; // Đánh dấu đang có một lần làm mới.
  hideAlert(); // Ẩn lỗi cũ trước lần cập nhật mới.
  if (useMockData) { // Dùng bộ dữ liệu mẫu khi chế độ mẫu đang bật.
    renderArrivals(MOCK_ARRIVALS.map(normalizeArrival)); // Hiển thị các tuyến xe mẫu.
    elements.boardStatus.textContent = "샘플 데이터 사용 중 · 실시간 정보가 아닙니다"; // Nêu rõ bảng dùng dữ liệu mẫu.
    elements.lastUpdated.textContent = `샘플 · ${new Date().toLocaleTimeString("ko-KR")}`; // Hiển thị thời điểm dựng dữ liệu mẫu.
    requestInProgress = false; // Cho phép lần làm mới tiếp theo.
    return; // Kết thúc làm mới dữ liệu mẫu.
  } // Kết thúc nhánh dữ liệu mẫu.
  const controller = new AbortController(); // Tạo bộ điều khiển cho yêu cầu API.
  activeAbortController = controller; // Lưu bộ điều khiển để đổi trạm có thể hủy yêu cầu.
  setLoading(true); // Hiển thị trạng thái đang tải dữ liệu thật.
  try { // Bắt lỗi API để đưa ra hướng xử lý rõ ràng.
    const arrivals = await fetchLiveArrivals(station, controller.signal); // Gọi API và nhận các chuyến đã chuẩn hóa.
    if (controller.signal.aborted || requestToken !== latestRequestToken) return; // Bỏ qua kết quả nếu yêu cầu đã bị hủy hoặc lỗi thời.
    renderArrivals(arrivals); // Hiển thị dữ liệu từ API.
    elements.boardStatus.textContent = arrivals.length ? "실시간 데이터 · 경기버스 API" : "이 정류장에 예정된 버스가 없습니다."; // Phân biệt dữ liệu thật và trạng thái rỗng.
    elements.lastUpdated.textContent = `API · ${new Date().toLocaleTimeString("ko-KR")}`; // Ghi giờ nhận dữ liệu thật.
  } catch (error) { // Bắt lỗi mạng, CORS, dữ liệu và cấu hình.
    if (requestToken !== latestRequestToken) return; // Bỏ qua lỗi của yêu cầu cũ.
    if (error.name === "AbortError") return; // Không báo lỗi khi người dùng chủ động hủy yêu cầu.
    renderArrivals([]); // Không giữ dữ liệu cũ khi API thất bại.
    elements.boardStatus.textContent = "실시간 데이터를 불러오지 못했습니다."; // Báo trạng thái API lỗi.
    const detail = error instanceof TypeError ? "CORS 차단 또는 data.go.kr 네트워크 오류일 수 있습니다." : error.message; // Gợi ý đúng nguyên nhân thường gặp.
    showAlert(`데이터를 가져오지 못했습니다: ${detail} API 키, 정류장 ID, API 경로 및 이용 권한을 확인해 주세요. 화면을 계속 테스트하려면 샘플 데이터로 전환할 수 있습니다.`); // Hiển thị lỗi và hướng dẫn dự phòng.
  } finally { // Luôn kết thúc trạng thái tải.
    if (requestToken === latestRequestToken) { // Chỉ cập nhật giao diện nếu đây vẫn là yêu cầu mới nhất.
      if (activeAbortController === controller) activeAbortController = null; // Chỉ xóa bộ điều khiển của yêu cầu hiện tại.
      requestInProgress = false; // Cho phép lần làm mới sau.
      setLoading(false); // Ẩn vòng tải.
    } // Kết thúc kiểm tra yêu cầu mới nhất.
  } // Kết thúc xử lý yêu cầu.
} // Kết thúc hàm làm mới dữ liệu.

function setDataMode(mockEnabled) { // Chuyển giữa dữ liệu mẫu và API trực tiếp.
  cancelCurrentRequest(); // Hủy yêu cầu cũ khi đổi chế độ.
  useMockData = mockEnabled; // Cập nhật nguồn dữ liệu.
  updateDataModeButtons(); // Cập nhật trạng thái các nút.
  refreshData(); // Hiển thị dữ liệu theo chế độ mới.
} // Kết thúc hàm chuyển chế độ.

function updateClock() { // Cập nhật đồng hồ và đồng hồ làm mới.
  elements.systemClock.textContent = new Date().toLocaleTimeString("ko-KR", { hour12: false }); // Hiển thị giờ hiện tại.
  if (!elements.autoRefresh.checked) { // Kiểm tra tự động cập nhật có bị tắt.
    elements.refreshCountdown.textContent = "꺼짐"; // Cho biết đồng hồ tự động đang dừng.
    return; // Không đếm ngược khi chế độ tự động tắt.
  } // Kết thúc nhánh tự động tắt.
  refreshCountdown -= 1; // Giảm thời gian còn lại một giây.
  if (refreshCountdown <= 0) { // Kiểm tra đã đến lượt làm mới.
    refreshCountdown = REFRESH_INTERVAL_SECONDS; // Đặt lại chu kỳ đếm ngược.
    refreshData(); // Cập nhật bảng xe.
  } // Kết thúc nhánh làm mới tự động.
  elements.refreshCountdown.textContent = `${refreshCountdown}초`; // Hiển thị số giây còn lại.
} // Kết thúc hàm đồng hồ.

function startRefreshTimer() { // Bắt đầu đồng hồ làm mới mỗi giây.
  if (refreshTimerId !== null) window.clearInterval(refreshTimerId); // Dừng bộ đếm cũ trước khi tạo bộ mới.
  refreshCountdown = REFRESH_INTERVAL_SECONDS; // Khởi động lại đồng hồ đếm ngược.
  elements.refreshCountdown.textContent = elements.autoRefresh.checked ? `${refreshCountdown}초` : "꺼짐"; // Hiển thị trạng thái bộ đếm.
  refreshTimerId = window.setInterval(updateClock, 1000); // Cập nhật đồng hồ một lần mỗi giây.
} // Kết thúc hàm bắt đầu đồng hồ.

function initializeTheme() { // Khởi tạo giao diện theo lựa chọn đã lưu.
  try { // Bắt lỗi nếu localStorage bị chặn.
    const savedTheme = localStorage.getItem("gyeonggi-bit-theme"); // Đọc chế độ sáng tối trước đó.
    document.body.classList.toggle("light-theme", savedTheme === "light"); // Bật giao diện sáng nếu đã chọn.
  } catch (error) { // Bắt lỗi bộ nhớ tùy chọn.
    showAlert("저장된 테마 설정을 읽을 수 없어 어두운 테마를 사용합니다."); // Nêu rõ tùy chọn không thể khôi phục.
  } // Kết thúc xử lý khôi phục giao diện.
} // Kết thúc hàm khởi tạo giao diện.

elements.stationForm.addEventListener("submit", addStation); // Đăng ký thêm trạm mới.
elements.mockModeButton.addEventListener("click", () => setDataMode(true)); // Bật dữ liệu mẫu.
elements.liveModeButton.addEventListener("click", () => setDataMode(false)); // Gọi API dữ liệu thật.
elements.alertUseMock.addEventListener("click", () => setDataMode(true)); // Chuyển sang dữ liệu mẫu từ thông báo lỗi.
elements.alertDismiss.addEventListener("click", hideAlert); // Đóng thông báo lỗi.
elements.refreshButton.addEventListener("click", () => { refreshCountdown = REFRESH_INTERVAL_SECONDS; refreshData(); }); // Làm mới thủ công và khởi động lại đếm ngược.
elements.autoRefresh.addEventListener("change", startRefreshTimer); // Khởi động lại bộ đếm khi đổi chế độ tự động.
elements.walkTime.addEventListener("change", () => renderArrivals(currentArrivals)); // Cập nhật nhãn canh giờ khi đổi thời gian đi bộ.
elements.themeToggle.addEventListener("click", () => { // Xử lý thao tác đổi giao diện.
  const isLight = document.body.classList.toggle("light-theme"); // Chuyển giao diện và đọc trạng thái mới.
  try { localStorage.setItem("gyeonggi-bit-theme", isLight ? "light" : "dark"); } catch (error) { showAlert("브라우저에 테마 설정을 저장할 수 없습니다."); } // Lưu tùy chọn nếu bộ nhớ khả dụng.
}); // Kết thúc thao tác đổi giao diện.

renderStations(); // Vẽ các trạm nhanh khi mở trang.
renderActiveStation(); // Hiển thị trạm đầu tiên trong danh sách.
initializeTheme(); // Khôi phục giao diện sáng tối đã chọn.
updateDataModeButtons(); // Đánh dấu chế độ dữ liệu mẫu mặc định.
refreshData(); // Hiển thị các chuyến xe mẫu ngay lập tức.
startRefreshTimer(); // Bật đồng hồ tự động cập nhật mỗi 20 giây.
