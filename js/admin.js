import { api, escapeHtml, setButtonLoading, toast } from './api.js';

const el = {
  adminAvatar: document.getElementById('adminAvatar'),
  adminName: document.getElementById('adminName'),
  logoutBtn: document.getElementById('logoutBtn'),
  addStudentBtn: document.getElementById('addStudentBtn'),

  statTotal: document.getElementById('statTotal'),
  statClasses: document.getElementById('statClasses'),
  statMajors: document.getElementById('statMajors'),

  searchForm: document.getElementById('searchForm'),
  searchInput: document.getElementById('searchInput'),
  resetSearchBtn: document.getElementById('resetSearchBtn'),

  studentTable: document.getElementById('studentTable'),
  studentTableBody: document.getElementById('studentTableBody'),
  emptyState: document.getElementById('emptyState'),
  emptyTitle: document.getElementById('emptyTitle'),
  emptyText: document.getElementById('emptyText'),
  tableLoading: document.getElementById('tableLoading'),

  pageInfo: document.getElementById('pageInfo'),
  prevPageBtn: document.getElementById('prevPageBtn'),
  nextPageBtn: document.getElementById('nextPageBtn'),

  studentModal: document.getElementById('studentModal'),
  studentModalTitle: document.getElementById('studentModalTitle'),
  studentModalSub: document.getElementById('studentModalSub'),
  studentForm: document.getElementById('studentForm'),
  fStudentNo: document.getElementById('fStudentNo'),
  fName: document.getElementById('fName'),
  fGender: document.getElementById('fGender'),
  fAge: document.getElementById('fAge'),
  fClass: document.getElementById('fClass'),
  fMajor: document.getElementById('fMajor'),
  fPhone: document.getElementById('fPhone'),
  fEmail: document.getElementById('fEmail'),
  fPassword: document.getElementById('fPassword'),
  passwordHint: document.getElementById('passwordHint'),
  modalAlert: document.getElementById('modalAlert'),
  saveStudentBtn: document.getElementById('saveStudentBtn'),

  errStudentNo: document.getElementById('errStudentNo'),
  errName: document.getElementById('errName'),
  errAge: document.getElementById('errAge'),
  errPhone: document.getElementById('errPhone'),
  errEmail: document.getElementById('errEmail'),
  errPassword: document.getElementById('errPassword'),

  confirmModal: document.getElementById('confirmModal'),
  confirmText: document.getElementById('confirmText'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn')
};

const state = {
  page: 1,
  pageSize: 8,
  keyword: '',
  total: 0,
  rows: []
};

let editingId = null;
let pendingDelete = null;
let isLoading = false;

/* ---------------- 登录校验 ---------------- */

async function guard() {
  try {
    const data = await api('/api/auth/me');
    const user = data.user || {};
    if (user.role !== 'admin') {
      location.replace('/student.html');
      return false;
    }
    el.adminName.textContent = user.username || '管理员';
    el.adminAvatar.textContent = (user.username || 'A').slice(0, 1).toUpperCase();
    return true;
  } catch (err) {
    if (err.status === 401) {
      location.replace('/index.html');
      return false;
    }
    toast(err.message || '无法连接服务器', 'error');
    return true;
  }
}

/* ---------------- 数据加载与渲染 ---------------- */

async function loadStudents() {
  if (isLoading) return;
  isLoading = true;
  el.tableLoading.hidden = false;

  try {
    const params = new URLSearchParams();
    params.set('page', String(state.page));
    params.set('pageSize', String(state.pageSize));
    if (state.keyword) params.set('keyword', state.keyword);

    const data = await api(`/api/students?${params.toString()}`);
    state.rows = Array.isArray(data.data) ? data.data : [];
    state.total = Number(data.total) || 0;

    el.statTotal.textContent = String((data.stats && data.stats.total) ?? state.total);
    el.statClasses.textContent = String((data.stats && data.stats.classes) ?? 0);
    el.statMajors.textContent = String((data.stats && data.stats.majors) ?? 0);

    renderTable();
    renderPagination();
  } catch (err) {
    if (err.status === 401) {
      location.replace('/index.html');
      return;
    }
    if (err.status === 403) {
      location.replace('/student.html');
      return;
    }
    state.rows = [];
    state.total = 0;
    el.studentTable.hidden = false;
    el.emptyState.hidden = true;
    el.studentTableBody.innerHTML = `
      <tr><td colspan="9"><div class="table-message">${escapeHtml(err.message || '加载失败，请稍后重试')}</div></td></tr>
    `;
    el.pageInfo.textContent = '共 0 条';
    el.prevPageBtn.disabled = true;
    el.nextPageBtn.disabled = true;
    toast(err.message || '加载失败，请稍后重试', 'error');
  } finally {
    isLoading = false;
    el.tableLoading.hidden = true;
  }
}

function renderTable() {
  if (!state.rows.length) {
    el.studentTableBody.innerHTML = '';
    el.studentTable.hidden = true;
    el.emptyState.hidden = false;
    el.emptyTitle.textContent = state.keyword ? '没有找到匹配的学生' : '暂无学生信息';
    el.emptyText.textContent = state.keyword
      ? '试试更换关键词，或点击「重置」查看全部学生。'
      : '点击右上角「新增学生」录入第一条学生档案。';
    return;
  }

  el.emptyState.hidden = true;
  el.studentTable.hidden = false;
  el.studentTableBody.innerHTML = state.rows.map((student) => `
    <tr>
      <td data-label="学号"><span class="mono">${escapeHtml(student.studentNo)}</span></td>
      <td data-label="姓名"><span class="cell-name">${escapeHtml(student.name)}</span></td>
      <td data-label="性别">${escapeHtml(student.gender || '-')}</td>
      <td data-label="年龄">${student.age ?? '-'}</td>
      <td data-label="班级">${escapeHtml(student.className || '-')}</td>
      <td data-label="专业">${escapeHtml(student.major || '-')}</td>
      <td data-label="联系方式">
        <div>
          <div>${escapeHtml(student.phone || '-')}</div>
          ${student.email ? `<div class="cell-sub">${escapeHtml(student.email)}</div>` : ''}
        </div>
      </td>
      <td data-label="账号状态">
        ${student.hasAccount
          ? '<span class="badge badge-success">已注册</span>'
          : '<span class="badge badge-muted">未注册</span>'}
      </td>
      <td data-label="操作">
        <div class="row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${student.id}">编辑</button>
          <button type="button" class="btn btn-ghost btn-sm btn-danger-text" data-action="delete" data-id="${student.id}">删除</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderPagination() {
  const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
  if (state.page > totalPages) state.page = totalPages;

  el.pageInfo.textContent = state.total
    ? `第 ${state.page} / ${totalPages} 页 · 共 ${state.total} 条`
    : '共 0 条';
  el.prevPageBtn.disabled = state.page <= 1;
  el.nextPageBtn.disabled = state.page >= totalPages;
}

/* ---------------- 弹窗 ---------------- */

function openModal(modal) {
  modal.hidden = false;
  document.body.classList.add('modal-open');
}

function closeStudentModal() {
  el.studentModal.hidden = true;
  if (el.confirmModal.hidden) document.body.classList.remove('modal-open');
}

function closeConfirm() {
  el.confirmModal.hidden = true;
  if (el.studentModal.hidden) document.body.classList.remove('modal-open');
}

function clearFieldErrors() {
  [el.errStudentNo, el.errName, el.errAge, el.errPhone, el.errEmail, el.errPassword]
    .forEach((node) => { if (node) node.textContent = ''; });
}

function hideModalAlert() {
  el.modalAlert.hidden = true;
  el.modalAlert.textContent = '';
}

function openCreateModal() {
  editingId = null;
  el.studentModalTitle.textContent = '新增学生';
  el.studentModalSub.textContent = '填写学生基础信息，带 * 为必填项';
  el.studentForm.reset();
  el.fGender.value = '男';
  el.fStudentNo.disabled = false;
  el.passwordHint.textContent = '（可选）';
  el.fPassword.placeholder = '设置后学生可用该密码登录，留空则学生自行注册';
  clearFieldErrors();
  hideModalAlert();
  openModal(el.studentModal);
  setTimeout(() => el.fStudentNo.focus(), 80);
}

function openEditModal(student) {
  editingId = student.id;
  el.studentModalTitle.textContent = '编辑学生信息';
  el.studentModalSub.textContent = '修改后点击保存即可生效';
  el.studentForm.reset();

  el.fStudentNo.value = student.studentNo || '';
  el.fName.value = student.name || '';
  el.fGender.value = student.gender || '男';
  el.fAge.value = student.age ?? '';
  el.fClass.value = student.className || '';
  el.fMajor.value = student.major || '';
  el.fPhone.value = student.phone || '';
  el.fEmail.value = student.email || '';
  el.fPassword.value = '';

  el.fStudentNo.disabled = true;
  el.passwordHint.textContent = '（留空则不修改）';
  el.fPassword.placeholder = '留空则保持原密码不变';

  clearFieldErrors();
  hideModalAlert();
  openModal(el.studentModal);
  setTimeout(() => el.fName.focus(), 80);
}

function validateForm() {
  clearFieldErrors();
  hideModalAlert();

  const payload = {
    studentNo: el.fStudentNo.value.trim(),
    name: el.fName.value.trim(),
    gender: el.fGender.value,
    age: el.fAge.value.trim(),
    className: el.fClass.value.trim(),
    major: el.fMajor.value.trim(),
    phone: el.fPhone.value.trim(),
    email: el.fEmail.value.trim(),
    password: el.fPassword.value
  };

  let valid = true;
  let firstInvalid = null;

  if (!/^[A-Za-z0-9_-]{4,20}$/.test(payload.studentNo)) {
    el.errStudentNo.textContent = '学号需为 4-20 位字母、数字、下划线或短横线';
    valid = false;
    firstInvalid = firstInvalid || el.fStudentNo;
  }
  if (!payload.name || payload.name.length > 30) {
    el.errName.textContent = '请输入 1-30 个字符的姓名';
    valid = false;
    firstInvalid = firstInvalid || el.fName;
  }
  if (payload.age) {
    const age = Number(payload.age);
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      el.errAge.textContent = '年龄需为 1-120 之间的整数';
      valid = false;
      firstInvalid = firstInvalid || el.fAge;
    }
  }
  if (payload.phone && !/^[0-9+\-\s()]{5,20}$/.test(payload.phone)) {
    el.errPhone.textContent = '手机号格式不正确';
    valid = false;
    firstInvalid = firstInvalid || el.fPhone;
  }
  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    el.errEmail.textContent = '邮箱格式不正确';
    valid = false;
    firstInvalid = firstInvalid || el.fEmail;
  }
  if (payload.password && (payload.password.length < 6 || payload.password.length > 72)) {
    el.errPassword.textContent = '密码长度需为 6-72 位';
    valid = false;
    firstInvalid = firstInvalid || el.fPassword;
  }

  if (!valid) {
    if (firstInvalid) firstInvalid.focus();
    return null;
  }
  return payload;
}

async function saveStudent(event) {
  event.preventDefault();
  const payload = validateForm();
  if (!payload) return;

  const isEdit = Boolean(editingId);
  const path = isEdit ? `/api/students/${editingId}` : '/api/students';

  setButtonLoading(el.saveStudentBtn, true, '保存中…');
  try {
    const data = await api(path, {
      method: isEdit ? 'PUT' : 'POST',
      body: payload
    });
    toast(data.message || '保存成功', 'success');
    closeStudentModal();
    if (!isEdit) state.page = 1;
    await loadStudents();
  } catch (err) {
    el.modalAlert.textContent = err.message || '保存失败，请稍后重试';
    el.modalAlert.hidden = false;
  } finally {
    setButtonLoading(el.saveStudentBtn, false);
  }
}

/* ---------------- 删除 ---------------- */

function openDeleteModal(student) {
  pendingDelete = student;
  el.confirmText.textContent = `确定要删除学生「${student.name}（${student.studentNo}）」吗？删除后档案与登录账号将一并移除，且不可恢复。`;
  openModal(el.confirmModal);
}

async function confirmDelete() {
  if (!pendingDelete) return;
  setButtonLoading(el.confirmDeleteBtn, true, '删除中…');
  try {
    const data = await api(`/api/students/${pendingDelete.id}`, { method: 'DELETE' });
    toast(data.message || '删除成功', 'success');
    closeConfirm();
    if (state.rows.length === 1 && state.page > 1) state.page -= 1;
    pendingDelete = null;
    await loadStudents();
  } catch (err) {
    toast(err.message || '删除失败，请稍后重试', 'error');
  } finally {
    setButtonLoading(el.confirmDeleteBtn, false);
  }
}

/* ---------------- 事件绑定 ---------------- */

el.studentTableBody.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const student = state.rows.find((item) => String(item.id) === button.dataset.id);
  if (!student) return;

  if (button.dataset.action === 'edit') openEditModal(student);
  if (button.dataset.action === 'delete') openDeleteModal(student);
});

el.addStudentBtn.addEventListener('click', openCreateModal);
el.studentForm.addEventListener('submit', saveStudent);
el.confirmDeleteBtn.addEventListener('click', confirmDelete);

el.searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  state.keyword = el.searchInput.value.trim();
  state.page = 1;
  loadStudents();
});

el.resetSearchBtn.addEventListener('click', () => {
  el.searchInput.value = '';
  state.keyword = '';
  state.page = 1;
  loadStudents();
});

el.prevPageBtn.addEventListener('click', () => {
  if (state.page > 1) {
    state.page -= 1;
    loadStudents();
  }
});

el.nextPageBtn.addEventListener('click', () => {
  const totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
  if (state.page < totalPages) {
    state.page += 1;
    loadStudents();
  }
});

document.querySelectorAll('[data-close-modal]').forEach((node) => {
  node.addEventListener('click', () => {
    if (node.dataset.closeModal === 'student') closeStudentModal();
    if (node.dataset.closeModal === 'confirm') closeConfirm();
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!el.studentModal.hidden) closeStudentModal();
  if (!el.confirmModal.hidden) closeConfirm();
});

el.logoutBtn.addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch {
    // 忽略退出失败，直接回到登录页
  }
  location.replace('/index.html');
});

/* ---------------- 启动 ---------------- */

(async function boot() {
  const allowed = await guard();
  if (!allowed) return;
  await loadStudents();
})();
