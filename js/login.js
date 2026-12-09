import {
  api,
  toast,
  bindPasswordToggle,
  setButtonLoading,
  showFormAlert,
  hideFormAlert
} from './api.js';

const form = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const usernameLabel = document.getElementById('usernameLabel');
const submitBtn = document.getElementById('submitBtn');
const formAlert = document.getElementById('formAlert');
const roleButtons = Array.from(document.querySelectorAll('.role-btn'));

let role = 'admin';

bindPasswordToggle(document.getElementById('togglePassword'), passwordInput);

function setRole(nextRole) {
  role = nextRole;
  roleButtons.forEach((btn) => {
    const active = btn.dataset.role === role;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  if (role === 'admin') {
    usernameLabel.textContent = '管理员用户名';
    usernameInput.placeholder = '请输入管理员用户名';
    usernameInput.setAttribute('autocomplete', 'username');
  } else {
    usernameLabel.textContent = '学生学号';
    usernameInput.placeholder = '请输入学号，如 20240001';
    usernameInput.setAttribute('autocomplete', 'username');
  }
  hideFormAlert(formAlert);
  usernameInput.focus();
}

roleButtons.forEach((btn) => {
  btn.addEventListener('click', () => setRole(btn.dataset.role));
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideFormAlert(formAlert);

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    showFormAlert(
      formAlert,
      role === 'admin' ? '请输入管理员用户名和密码' : '请输入学号和密码'
    );
    (!username ? usernameInput : passwordInput).focus();
    return;
  }

  setButtonLoading(submitBtn, true, '登录中…');
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: { role, username, password }
    });
    const user = data.user || {};
    toast('登录成功，正在进入系统…', 'success');
    const target = user.role === 'admin' ? '/admin.html' : '/student.html';
    setTimeout(() => location.replace(target), 260);
  } catch (err) {
    showFormAlert(formAlert, err.message || '登录失败，请稍后重试');
    passwordInput.select();
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

setRole('admin');
