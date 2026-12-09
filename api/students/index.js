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

    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const keyword = String(req.query.keyword ?? '').trim().slice(0, 50);
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
      const pageSize = Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 8));
      const offset = (page - 1) * pageSize;
      const pattern = `%${keyword}%`;

      const listRows = keyword
        ? await sql`
            SELECT id, student_no, name, gender, age, class_name, major, phone, email,
                   (password_hash IS NOT NULL) AS has_account, created_at, updated_at
            FROM students
            WHERE student_no ILIKE ${pattern}
               OR name ILIKE ${pattern}
               OR COALESCE(class_name, '') ILIKE ${pattern}
               OR COALESCE(major, '') ILIKE ${pattern}
            ORDER BY id DESC
            LIMIT ${pageSize} OFFSET ${offset}
          `
        : await sql`
            SELECT id, student_no, name, gender, age, class_name, major, phone, email,
                   (password_hash IS NOT NULL) AS has_account, created_at, updated_at
            FROM students
            ORDER BY id DESC
            LIMIT ${pageSize} OFFSET ${offset}
          `;

      const countRows = keyword
        ? await sql`
            SELECT COUNT(*)::int AS count
            FROM students
            WHERE student_no ILIKE ${pattern}
               OR name ILIKE ${pattern}
               OR COALESCE(class_name, '') ILIKE ${pattern}
               OR COALESCE(major, '') ILIKE ${pattern}
          `
        : await sql`SELECT COUNT(*)::int AS count FROM students`;

      const statRows = await sql`
        SELECT COUNT(*)::int AS total,
               COUNT(DISTINCT class_name)::int AS classes,
               COUNT(DISTINCT major)::int AS majors
        FROM students
      `;

      return sendJson(res, 200, {
        data: listRows.map(mapStudent),
        total: countRows[0] ? countRows[0].count : 0,
        page,
        pageSize,
        stats: {
          total: statRows[0] ? statRows[0].total : 0,
          classes: statRows[0] ? statRows[0].classes : 0,
          majors: statRows[0] ? statRows[0].majors : 0
        }
      });
    }

    if (req.method === 'POST') {
      const body = (await readJsonBody(req)) || {};
      const { errors, value, password } = validateStudentPayload(body);
      if (errors.length) throw apiError(400, errors[0]);

      const passwordHash = password ? await bcrypt.hash(password, 10) : null;
      let rows;
      try {
        rows = await sql`
          INSERT INTO students (student_no, name, gender, age, class_name, major, phone, email, password_hash)
          VALUES (${value.studentNo}, ${value.name}, ${value.gender}, ${value.age}, ${value.className},
                  ${value.major}, ${value.phone}, ${value.email}, ${passwordHash})
          RETURNING id, student_no, name, gender, age, class_name, major, phone, email,
                    (password_hash IS NOT NULL) AS has_account, created_at, updated_at
        `;
      } catch (err) {
        if (err && err.code === '23505') throw apiError(409, '该学号已存在');
        throw err;
      }

      return sendJson(res, 201, {
        message: '学生添加成功',
        data: mapStudent(rows[0])
      });
    }

    throw apiError(405, '请求方法不允许');
  } catch (err) {
    return fail(res, err);
  }
}
