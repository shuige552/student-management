import bcrypt from 'bcryptjs';
import { ensureSchema, getSql } from '../../lib/db.js';
import { sendJson, fail, readJsonBody, apiError } from '../../lib/http.js';
import { setSessionCookie } from '../../lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '请求方法不允许' });
  }

  try {
    const body = (await readJsonBody(req)) || {};
    const role = body.role === 'student' ? 'student' : 'admin';
    const username = String(body.username ?? '').trim();
    const password = String(body.password ?? '');

    if (!username || !password) {
      throw apiError(400, '请输入用户名和密码');
    }

    await ensureSchema();
    const sql = getSql();

    if (role === 'admin') {
      const rows = await sql`
        SELECT id, username, password_hash
        FROM admins
        WHERE username = ${username}
        LIMIT 1
      `;
      const admin = rows[0];
      if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
        throw apiError(401, '用户名或密码错误');
      }

      setSessionCookie(res, 'admin', admin.id);
      return sendJson(res, 200, {
        user: { role: 'admin', id: admin.id, username: admin.username }
      });
    }

    const rows = await sql`
      SELECT id, student_no, name, password_hash
      FROM students
      WHERE student_no = ${username}
      LIMIT 1
    `;
    const student = rows[0];
    if (!student || !student.password_hash) {
      throw apiError(401, '学号或密码错误，若尚未注册请先注册');
    }
    if (!(await bcrypt.compare(password, student.password_hash))) {
      throw apiError(401, '学号或密码错误');
    }

    setSessionCookie(res, 'student', student.id);
    return sendJson(res, 200, {
      user: {
        role: 'student',
        id: student.id,
        studentNo: student.student_no,
        name: student.name
      }
    });
  } catch (err) {
    return fail(res, err);
  }
}
