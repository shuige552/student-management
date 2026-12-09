import { ensureSchema, getSql } from '../../lib/db.js';
import { sendJson, fail, apiError } from '../../lib/http.js';
import { getSession } from '../../lib/auth.js';
import { mapStudent } from '../../lib/students.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: '请求方法不允许' });
  }

  try {
    const session = getSession(req);
    if (!session) throw apiError(401, '请先登录');

    await ensureSchema();
    const sql = getSql();

    if (session.role === 'admin') {
      const rows = await sql`
        SELECT id, username
        FROM admins
        WHERE id = ${session.id}
        LIMIT 1
      `;
      const admin = rows[0];
      if (!admin) throw apiError(401, '账号不存在，请重新登录');
      return sendJson(res, 200, {
        user: { role: 'admin', id: admin.id, username: admin.username }
      });
    }

    const rows = await sql`
      SELECT id, student_no, name, gender, age, class_name, major, phone, email,
             (password_hash IS NOT NULL) AS has_account, created_at, updated_at
      FROM students
      WHERE id = ${session.id}
      LIMIT 1
    `;
    const student = rows[0];
    if (!student) throw apiError(401, '账号不存在，请重新登录');

    return sendJson(res, 200, {
      user: { role: 'student', ...mapStudent(student) }
    });
  } catch (err) {
    return fail(res, err);
  }
}
