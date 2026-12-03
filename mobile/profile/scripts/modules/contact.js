/**
 * contact.js — Form liên hệ: validate phía client + gửi qua fetch.
 * Lưu ý: validate client chỉ để UX tốt hơn; backend PHẢI validate lại.
 */
import { CONFIG } from '../config.js';
import { t, onLangChange } from '../core/i18n.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const RULES = {
  name: (v) => {
    if (!v) return t('contact.err.nameEmpty');
    if (v.length < 2) return t('contact.err.nameShort');
    if (v.length > 60) return t('contact.err.nameLong');
    return '';
  },
  email: (v) => {
    if (!v) return t('contact.err.emailEmpty');
    if (!EMAIL_RE.test(v)) return t('contact.err.emailBad');
    return '';
  },
  message: (v) => {
    if (!v) return t('contact.err.msgEmpty');
    if (v.length < 10) return t('contact.err.msgShort', { n: 10 - v.length });
    if (v.length > 1000) return t('contact.err.msgLong');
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

  // Đổi ngôn ngữ: dịch lại lỗi đang hiện và trạng thái gửi
  onLangChange(() => {
    fields.forEach((f) => { if (f.getAttribute('aria-invalid') === 'true') validateField(f); });
    setStatus(status, '');
  });

  message.addEventListener('input', () => {
    counter.textContent = `${message.value.length}/1000`;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const results = fields.map(validateField);
    if (results.includes(false)) {
      setStatus(status, t('contact.checkFields'), 'error');
      fields[results.indexOf(false)].focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    // Bot thường điền mọi ô → nếu honeypot có giá trị thì "giả vờ" thành công
    if (data.website) {
      setStatus(status, t('contact.thanks'), 'success');
      form.reset();
      return;
    }
    delete data.website;

    submit.disabled = true;
    submit.textContent = t('contact.sending');
    setStatus(status, '');

    try {
      const { demo } = await send(data);
      setStatus(status,
        demo ? t('contact.demoOk') : t('contact.sentOk'),
        'success');
      form.reset();
      counter.textContent = '0/1000';
      fields.forEach((f) => f.removeAttribute('aria-invalid'));
    } catch (err) {
      console.error('[contact]', err);
      setStatus(status, t('contact.failed', {
        reason: t(err.name === 'AbortError' ? 'contact.timeout' : 'contact.network'),
        email: CONFIG.contactEmail,
      }), 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = t('contact.submit');
    }
  });
}
