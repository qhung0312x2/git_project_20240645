/**
 * contact.js — Form liên hệ: validate phía client + gửi qua fetch.
 * Lưu ý: validate client chỉ để UX tốt hơn; backend PHẢI validate lại.
 */
import { CONFIG } from '../config.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const RULES = {
  name: (v) => {
    if (!v) return 'Vui lòng nhập họ tên.';
    if (v.length < 2) return 'Họ tên cần ít nhất 2 ký tự.';
    if (v.length > 60) return 'Họ tên tối đa 60 ký tự.';
    return '';
  },
  email: (v) => {
    if (!v) return 'Vui lòng nhập email.';
    if (!EMAIL_RE.test(v)) return 'Email chưa đúng định dạng (vd: ten@gmail.com).';
    return '';
  },
  message: (v) => {
    if (!v) return 'Vui lòng nhập nội dung.';
    if (v.length < 10) return `Nội dung cần ít nhất 10 ký tự (còn thiếu ${10 - v.length}).`;
    if (v.length > 1000) return 'Nội dung tối đa 1000 ký tự.';
    return '';
  },
};

function validateField(input) {
  const rule = RULES[input.name];
  if (!rule) return true;
  const message = rule(input.value.trim());
  const errorEl = document.getElementById(`${input.id}-err`);
  errorEl.textContent = message;
  input.setAttribute('aria-invalid', String(Boolean(message)));
  return !message;
}

function setStatus(el, text, kind = '') {
  el.textContent = text;
  el.className = `form-status${kind ? ` is-${kind}` : ''}`;
}

async function send(data) {
  if (!CONFIG.contactEndpoint) {
    // Chế độ demo: giả lập độ trễ mạng
    await new Promise((r) => setTimeout(r, 900));
    return { demo: true };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(CONFIG.contactEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { demo: false };
  } finally {
    clearTimeout(timeout);
  }
}

export function initContact() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('cf-status');
  const submit = document.getElementById('cf-submit');
  const message = document.getElementById('cf-message');
  const counter = document.getElementById('cf-message-count');
  const fields = [...form.querySelectorAll('input[name]:not([name="website"]), textarea[name]')];

  // Validate khi rời ô; khi đang sửa ô lỗi thì validate lại ngay để lỗi biến mất
  fields.forEach((input) => {
    input.addEventListener('blur', () => { if (input.value) validateField(input); });
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validateField(input);
    });
  });

  message.addEventListener('input', () => {
    counter.textContent = `${message.value.length}/1000`;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const results = fields.map(validateField);
    if (results.includes(false)) {
      setStatus(status, 'Vui lòng kiểm tra lại các ô được đánh dấu.', 'error');
      fields[results.indexOf(false)].focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    // Bot thường điền mọi ô → nếu honeypot có giá trị thì "giả vờ" thành công
    if (data.website) {
      setStatus(status, 'Cảm ơn bạn! Tin nhắn đã được gửi.', 'success');
      form.reset();
      return;
    }
    delete data.website;

    submit.disabled = true;
    submit.textContent = 'Đang gửi…';
    setStatus(status, '');

    try {
      const { demo } = await send(data);
      setStatus(status,
        demo ? '✓ (Demo) Tin nhắn hợp lệ! Cấu hình contactEndpoint trong scripts/config.js để gửi thật.'
             : '✓ Cảm ơn bạn! Mình sẽ phản hồi sớm nhất có thể.',
        'success');
      form.reset();
      counter.textContent = '0/1000';
      fields.forEach((f) => f.removeAttribute('aria-invalid'));
    } catch (err) {
      console.error('[contact]', err);
      setStatus(status, `Gửi thất bại (${err.name === 'AbortError' ? 'quá thời gian' : 'lỗi mạng'}). Bạn có thể email trực tiếp: ${CONFIG.contactEmail}`, 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Gửi tin nhắn';
    }
  });
}
