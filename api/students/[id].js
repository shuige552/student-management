import bcrypt from 'bcryptjs';
import { ensureSchema, getSql } from '../../lib/db.js';
import { sendJson, fail, readJsonBody, apiError } from '../../lib/http.js';
import { getSession } from '../../lib/auth.js';
import { mapStudent, validateStudentPayload } from '../../lib/students.js';

export default async function handler(req, res) {
  try {
    const session = getSession(req);
    if (!session) throw apiError(401, '请先登录');
    if (session.role !== 'admin') throw apiError(403, '仅管理员可以管理学生信息');

    const id = Number(req.query.id);
    if (!Number.isInteger(id) || id <= 0) throw apiError(400, '无效的学生 ID');

    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, student_no, name, gender, age, class_name, major, phone, email,
               (password_hash IS NOT NULL) AS has_account, created_at, updated_at
        FROM students
        WHERE id = ${id}
        LIMIT 1
      `;
      if (!rows[0]) throw apiError(404, '学生不存在或已被删除');
      return sendJson(res, 200, { data: mapStudent(rows[0]) });
    }

    if (req.method === 'PUT') {
      const body = (await readJsonBody(req)) || {};
      const { errors, value, password } = validateStudentPayload(body);
      if (errors.length) throw apiError(400, errors[0]);

      const passwordHash = password ? await bcrypt.hash(password, 10) : null;
      let rows;
      try {
        rows = await sql`
          UPDATE students
          SET student_no = ${value.studentNo},
              name = ${value.name},
              gender = ${value.gender},
              age = ${value.age},
              class_name = ${value.className},
              major = ${value.major},
              phone = ${value.phone},
              email = ${value.email},
              password_hash = COALESCE(${passwordHash}, password_hash),
              updated_at = NOW()
          WHERE id = ${id}
          RETURNING id, student_no, name, gender, age, class_name, major, phone, email,
                    (password_hash IS NOT NULL) AS has_account, created_at, updated_at
        `;
      } catch (err) {
        if (err && err.code === '23505') throw apiError(409, '该学号已存在');
        throw err;
      }
      if (!rows[0]) throw apiError(404, '学生不存在或已被删除');

      return sendJson(res, 200, {
        message: '学生信息已更新',
        data: mapStudent(rows[0])
      });
    }

    if (req.method === 'DELETE') {
      const rows = await sql`
        DELETE FROM students
        WHERE id = ${id}
        RETURNING id
      `;
      if (!rows[0]) throw apiError(404, '学生不存在或已被删除');
      return sendJson(res, 200, { message: '学生已删除' });
    }

    throw apiError(405, '请求方法不允许');
  } catch (err) {
    return fail(res, err);
  }
}
