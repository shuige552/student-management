import bcrypt from 'bcryptjs';
import { ensureSchema, getSql, DEFAULT_ADMIN_USERNAME, DEFAULT_ADMIN_PASSWORD } from '../lib/db.js';
import { sendJson, fail } from '../lib/http.js';

const DEMO_PASSWORD = '123456';

const DEMO_STUDENTS = [
  ['20240001', '张伟', '男', 20, '计算机2401', '计算机科学与技术', '13800000001', 'zhangwei@example.com'],
  ['20240002', '李娜', '女', 19, '软件2402', '软件工程', '13800000002', 'lina@example.com'],
  ['20240003', '王强', '男', 21, '网络2401', '网络工程', '13800000003', 'wangqiang@example.com'],
  ['20240004', '赵敏', '女', 20, '数据2401', '数据科学与大数据技术', '13800000004', 'zhaomin@example.com'],
  ['20240005', '陈晨', '男', 22, '人工智能2401', '人工智能', '13800000005', 'chenchen@example.com'],
  ['20240006', '刘洋', '女', 19, '计算机2402', '计算机科学与技术', '13800000006', 'liuyang@example.com'],
  ['20240007', '孙悦', '女', 20, '软件2401', '软件工程', '13800000007', 'sunyue@example.com'],
  ['20240008', '周杰', '男', 21, '网络2402', '网络工程', '13800000008', 'zhoujie@example.com'],
  ['20240009', '吴桐', '男', 19, '数据2402', '数据科学与大数据技术', '13800000009', 'wutong@example.com']
];

/**
 * 数据库初始化接口：建表、预置管理员、写入演示学生数据。
 * 部署完成后访问一次 /api/init 即可。
 */
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return sendJson(res, 405, { error: '请求方法不允许' });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const adminHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
    await sql`
      INSERT INTO admins (username, password_hash)
      VALUES (${DEFAULT_ADMIN_USERNAME}, ${adminHash})
      ON CONFLICT (username) DO NOTHING
    `;
    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

    for (let index = 0; index < DEMO_STUDENTS.length; index += 1) {
      const student = DEMO_STUDENTS[index];
      const passwordHash = index === 0 ? hash : null;
      await sql`
        INSERT INTO students (student_no, name, gender, age, class_name, major, phone, email, password_hash)
        VALUES (${student[0]}, ${student[1]}, ${student[2]}, ${student[3]}, ${student[4]}, ${student[5]}, ${student[6]}, ${student[7]}, ${passwordHash})
        ON CONFLICT (student_no) DO NOTHING
      `;
    }

    const countRows = await sql`SELECT COUNT(*)::int AS count FROM students`;

    return sendJson(res, 200, {
      ok: true,
      message: '数据库初始化完成，可以直接登录使用。',
      accounts: {
        admin: { username: DEFAULT_ADMIN_USERNAME, password: DEFAULT_ADMIN_PASSWORD },
        demoStudent: { studentNo: '20240001', password: DEMO_PASSWORD }
      },
      studentCount: countRows[0] ? countRows[0].count : 0
    });
  } catch (err) {
    return fail(res, err);
  }
}
