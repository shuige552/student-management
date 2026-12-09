import { sendJson } from '../../lib/http.js';
import { clearSessionCookie } from '../../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '请求方法不允许' });
  }
  clearSessionCookie(res);
  return sendJson(res, 200, { ok: true, message: '已退出登录' });
}
