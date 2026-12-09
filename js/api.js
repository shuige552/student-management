/** 前端通用请求与 UI 辅助方法 */

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function api(path, options = {}) {
  const { method = 'GET', body } = options;
  let response;

  try {
    response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json; charset=utf-8' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError('无法连接服务器，请检查网络后重试', 0);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ApiError((data && data.error) || `请求失败（${response.status}）`, response.status);
  }
  return data || {};
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

export function toast(message, type = 'info') {
  let stack = document.getElementById('toastStack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'toastStack';
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }

  const item = document.createElement('div');
  item.className = `toast toast-${type}`;
  item.innerHTML = `<span class="toast-dot"></span><span>${escapeHtml(message)}</span>`;
  stack.appendChild(item);

  setTimeout(() => {
    item.classList.add('toast-out');
    setTimeout(() => item.remove(), 260);
  }, 3200);
}

export function setButtonLoading(button, loading, loadingText = '处理中…') {
  if (!button) return;
  if (loading) {
    if (!button.dataset.originalHtml) button.dataset.originalHtml = button.innerHTML;
    button.disabled = true;
    button.textContent = loadingText;
  } else {
    button.disabled = false;
    if (button.dataset.originalHtml) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
  }
}

export function formatDate(value, withTime = false) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const options = { year: 'numeric', month: '2-digit', day: '2-digit' };
  if (withTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }
  return date.toLocaleString('zh-CN', options);
}

export function bindPasswordToggle(button, input) {
  if (!button || !input) return;
  const eyeOpen = button.querySelector('#eyeOpen');
  const eyeClosed = button.querySelector('#eyeClosed');

  button.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(show));
    button.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
    if (eyeOpen) eyeOpen.hidden = show;
    if (eyeClosed) eyeClosed.hidden = !show;
  });
}

export function showFormAlert(element, message) {
  if (!element) return;
  element.textContent = message;
  element.hidden = false;
}

export function hideFormAlert(element) {
  if (!element) return;
  element.hidden = true;
  element.textContent = '';
}
