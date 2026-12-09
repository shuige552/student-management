import {
  api,
  toast,
  bindPasswordToggle,
  setButtonLoading,
  showFormAlert,
  hideFormAlert
} from './api.js';

const form = document.getElementById('registerForm');
const studentNoInput = document.getElementById('studentNo');
const nameInput = document.getElementById('name');
const passwordInput = document.getElementById('password');
const confirmInput = document.getElementById('confirmPassword');
const submitBtn = document.getElementById('submitBtn');
const formAlert = document.getElementById('formAlert');

const errors = {
  studentNo: document.getElementById('errStudentNo'),
  name: document.getElementById('errName'),
  password: document.getElementById('errPassword'),
  confirmPassword: document.getElementById('errConfirmPassword')
};

bindPasswordToggle(document.getElementById('togglePassword'), passwordInput);

function clearErrors() {
  Object.values(errors).forEach((node) => {
    if (node) node.textContent = '';
  });
}

function setError(key, message) {
  if (errors[key]) errors[key].textContent = message;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideFormAlert(formAlert);
  clearErrors();

  const studentNo = studentNoInput.value.trim();
  const name = nameInput.value.trim();
  const password = passwordInput.value;
  const confirmPassword = confirmInput.value;
  let valid = true;

  if (!/^[A-Za-z0-9_-]{4,20}$/.test(studentNo)) {
    setError('studentNo', '学号需为 4-20 位字母、数字、下划线或短横线');
    valid = false;
  }
  if (!name || name.length > 30) {
    setError('name', '请输入 1-30 个字符的姓名');
    valid = false;
  }
  if (password.length < 6 || password.length > 72) {
    setError('password', '密码长度需为 6-72 位');
    valid = false;
  }
  if (confirmPassword !== password) {
    setError('confirmPassword', '两次输入的密码不一致');
    valid = false;
  }
  if (!valid) return;

  setButtonLoading(submitBtn, true, '注册中…');
  try {
    await api('/api/auth/register', {
      method: 'POST',
      body: { studentNo, name, password }
    });
    toast('注册成功，正在进入个人中心…', 'success');
    setTimeout(() => location.replace('/student.html'), 260);
  } catch (err) {
    showFormAlert(formAlert, err.message || '注册失败，请稍后重试');
  } finally {
    setButtonLoading(submitBtn, false);
  }
});
