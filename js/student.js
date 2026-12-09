import { api, escapeHtml, formatDate, toast } from './api.js';

const el = {
  topAvatar: document.getElementById('topAvatar'),
  topName: document.getElementById('topName'),
  logoutBtn: document.getElementById('logoutBtn'),
  profileAvatar: document.getElementById('profileAvatar'),
  profileName: document.getElementById('profileName'),
  profileSub: document.getElementById('profileSub'),
  profileTags: document.getElementById('profileTags'),
  infoGrid: document.getElementById('infoGrid'),
  pageMessage: document.getElementById('pageMessage')
};

function valueOrDash(value) {
  return value === null || value === undefined || value === '' ? '-' : String(value);
}

function renderInfoItem(label, value, muted = false) {
  const text = valueOrDash(value);
  return `
    <div class="info-item">
      <span class="info-label">${escapeHtml(label)}</span>
      <span class="info-value${muted || text === '-' ? ' muted' : ''}">${escapeHtml(text)}</span>
    </div>
  `;
}

function render(user) {
  const name = user.name || '同学';
  const initial = name.slice(0, 1);

  el.topAvatar.textContent = initial;
  el.topName.textContent = name;
  el.profileAvatar.textContent = initial;
  el.profileName.textContent = name;

  const subParts = [];
  if (user.major) subParts.push(user.major);
  if (user.className) subParts.push(user.className);
  el.profileSub.textContent = subParts.length ? subParts.join(' · ') : '学生档案信息待完善';

  const tags = [];
  if (user.studentNo) tags.push(`学号 ${user.studentNo}`);
  if (user.gender) tags.push(user.gender);
  if (user.age) tags.push(`${user.age} 岁`);
  el.profileTags.innerHTML = tags
    .map((tag) => `<span class="profile-tag">${escapeHtml(tag)}</span>`)
    .join('');

  el.infoGrid.innerHTML = [
    renderInfoItem('学号', user.studentNo),
    renderInfoItem('姓名', user.name),
    renderInfoItem('性别', user.gender),
    renderInfoItem('年龄', user.age),
    renderInfoItem('班级', user.className),
    renderInfoItem('专业', user.major),
    renderInfoItem('手机号', user.phone),
    renderInfoItem('邮箱', user.email),
    renderInfoItem('注册时间', formatDate(user.createdAt)),
    renderInfoItem('最近更新', formatDate(user.updatedAt))
  ].join('');

  document.title = `${name} · 我的信息`;
}

el.logoutBtn.addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch {
    // 忽略退出请求失败，直接回到登录页
  }
  location.replace('/index.html');
});

(async function boot() {
  try {
    const data = await api('/api/auth/me');
    const user = data.user || {};
    if (user.role !== 'student') {
      location.replace('/admin.html');
      return;
    }
    render(user);
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      location.replace('/index.html');
      return;
    }
    el.pageMessage.hidden = false;
    el.pageMessage.textContent = err.message || '个人档案加载失败，请稍后刷新重试';
    toast(err.message || '个人档案加载失败', 'error');
  }
})();
