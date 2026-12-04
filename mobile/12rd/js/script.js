// Lấy các phần tử cần dùng.
const form = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const emailError = document.getElementById("email-error");
const passwordError = document.getElementById("password-error");
const toggleBtn = document.getElementById("toggle-password");
const rememberBox = document.getElementById("remember");
const submitBtn = document.getElementById("submit-btn");
const message = document.getElementById("form-message");

// Tài khoản mẫu để thử đăng nhập (chưa có máy chủ thật).
const DEMO_USER = { email: "test@test.com", password: "123456" };

// Khóa lưu email trong localStorage.
const STORAGE_KEY = "savedEmail";

// Đọc localStorage an toàn (có thể bị chặn ở chế độ riêng tư).
function loadSavedEmail() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

// Ghi hoặc xóa email đã lưu.
function saveEmail(email) {
  try {
    if (email) localStorage.setItem(STORAGE_KEY, email);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Bỏ qua nếu trình duyệt không cho lưu.
  }
}

// Khi tải trang, điền lại email nếu đã lưu.
const saved = loadSavedEmail();
if (saved) {
  emailInput.value = saved;
  rememberBox.checked = true;
}

// Kiểm tra email; trả về chuỗi lỗi hoặc rỗng.
function validateEmail() {
  const value = emailInput.value.trim();
  if (!value) return "이메일을 입력해 주세요.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "올바른 이메일 형식이 아닙니다.";
  return "";
}

// Kiểm tra mật khẩu; trả về chuỗi lỗi hoặc rỗng.
function validatePassword() {
  const value = passwordInput.value;
  if (!value) return "비밀번호를 입력해 주세요.";
  if (value.length < 6) return "비밀번호는 6자 이상이어야 합니다.";
  return "";
}

// Hiển thị lỗi cho một trường.
function showError(input, errorEl, text) {
  errorEl.textContent = text;
  input.classList.toggle("invalid", Boolean(text));
  input.setAttribute("aria-invalid", text ? "true" : "false");
}

// Kiểm tra lại khi người dùng rời khỏi ô nhập.
emailInput.addEventListener("blur", () => showError(emailInput, emailError, validateEmail()));
passwordInput.addEventListener("blur", () => showError(passwordInput, passwordError, validatePassword()));

// Xóa lỗi khi người dùng bắt đầu sửa.
emailInput.addEventListener("input", () => showError(emailInput, emailError, ""));
passwordInput.addEventListener("input", () => showError(passwordInput, passwordError, ""));

// Nút hiện/ẩn mật khẩu.
toggleBtn.addEventListener("click", () => {
  const hidden = passwordInput.type === "password";
  passwordInput.type = hidden ? "text" : "password";
  toggleBtn.textContent = hidden ? "숨기기" : "보기";
  toggleBtn.setAttribute("aria-label", hidden ? "비밀번호 숨기기" : "비밀번호 보기");
});

// Xử lý gửi biểu mẫu.
form.addEventListener("submit", (event) => {
  event.preventDefault();
  message.textContent = "";
  message.className = "message";

  const emailMsg = validateEmail();
  const passwordMsg = validatePassword();
  showError(emailInput, emailError, emailMsg);
  showError(passwordInput, passwordError, passwordMsg);

  // Dừng lại và đưa con trỏ tới ô lỗi đầu tiên.
  if (emailMsg) return emailInput.focus();
  if (passwordMsg) return passwordInput.focus();

  // Giả lập thời gian chờ máy chủ.
  submitBtn.disabled = true;
  submitBtn.textContent = "로그인 중...";

  setTimeout(() => {
    const email = emailInput.value.trim();
    const ok = email === DEMO_USER.email && passwordInput.value === DEMO_USER.password;

    if (ok) {
      saveEmail(rememberBox.checked ? email : "");
      message.textContent = "로그인 성공! 환영합니다 🎉";
      message.classList.add("success");
    } else {
      message.textContent = "이메일 또는 비밀번호가 일치하지 않습니다.";
      message.classList.add("fail");
    }

    submitBtn.disabled = false;
    submitBtn.textContent = "로그인";
  }, 800);
});

// Nút mạng xã hội chỉ là giả lập.
document.querySelectorAll(".btn-social").forEach((btn) => {
  btn.addEventListener("click", () => {
    message.className = "message";
    message.textContent = `${btn.textContent}는 준비 중입니다.`;
  });
});
