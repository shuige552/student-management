import bcrypt from 'bcryptjs';
import { ensureSchema, getSql } from '../../lib/db.js';
import { sendJson, fail, readJsonBody, apiError } from '../../lib/http.js';
import { setSessionCookie } from '../../lib/auth.js';

/**
 * 学生注册。
 * - 学号未被管理员录入：直接创建学生档案并设置密码；
 * - 学号已存在但未设置密码：校验姓名一致后绑定密码；
 * - 学号已注册：提示直接登录。
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '请求方法不允许' });
  }

  try {
    const body = (await readJsonBody(req)) || {};
    const studentNo = String(body.studentNo ?? '').trim();
    const name = String(body.name ?? '').trim();
    const password = String(body.password ?? '');

    if (!/^[A-Za-z0-9_-]{4,20}$/.test(studentNo)) {
      throw apiError(400, '学号需为 4-20 位字母、数字、下划线或短横线');
    }
    if (!name || name.length > 30) {
      throw apiError(400, '请输入正确的姓名');
    }
    if (password.length < 6 || password.length > 72) {
      throw apiError(400, '密码长度需为 6-72 位');
    }

    await ensureSchema();
    const sql = getSql();

    const rows = await sql`
      SELECT id, name, password_hash
      FROM students
      WHERE student_no = ${studentNo}
      LIMIT 1
    `;
    const existing = rows[0];
    if (existing && existing.password_hash) {
      throw apiError(409, '该学号已注册，请直接登录');
    }
    if (existing && String(existing.name).trim() !== name) {
      throw apiError(400, '学号与姓名不匹配，请联系管理员核对');
    }

    const hash = await bcrypt.hash(password, 10);
    let studentId;

    if (existing) {
      const updated = await sql`
        UPDATE students
        SET password_hash = ${hash}, updated_at = NOW()
        WHERE id = ${existing.id}
        RETURNING id
      `;
      studentId = updated[0].id;
    } else {
      try {
        const inserted = await sql`
          INSERT INTO students (student_no, name, password_hash)
          VALUES (${studentNo}, ${name}, ${hash})
          RETURNING id
        `;
        studentId = inserted[0].id;
      } catch (err) {
        if (err && err.code === '23505') {
          throw apiError(409, '该学号已注册，请直接登录');
        }
        throw err;
      }
    }

    setSessionCookie(res, 'student', studentId);
    return sendJson(res, 201, {
      message: '注册成功',
      user: { role: 'student', id: studentId, studentNo, name }
    });
  } catch (err) {
    return fail(res, err);
  }
}
