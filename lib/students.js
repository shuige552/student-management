const GENDERS = ['男', '女', '其他'];

/** 数据库行 → 前端 JSON（不包含密码哈希）。 */
export function mapStudent(row) {
  return {
    id: row.id,
    studentNo: row.student_no,
    name: row.name,
    gender: row.gender,
    age: row.age,
    className: row.class_name,
    major: row.major,
    phone: row.phone,
    email: row.email,
    hasAccount: Boolean(row.has_account),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/** 校验并规范化管理员提交的学生信息。 */
export function validateStudentPayload(body) {
  const input = body || {};
  const errors = [];

  const studentNo = String(input.studentNo ?? '').trim();
  const name = String(input.name ?? '').trim();
  const genderRaw = String(input.gender ?? '').trim();
  const className = String(input.className ?? '').trim();
  const major = String(input.major ?? '').trim();
  const phone = String(input.phone ?? '').trim();
  const email = String(input.email ?? '').trim();
  const password = String(input.password ?? '');

  if (!/^[A-Za-z0-9_-]{4,20}$/.test(studentNo)) {
    errors.push('学号需为 4-20 位字母、数字、下划线或短横线');
  }
  if (!name || name.length > 30) {
    errors.push('姓名不能为空且不超过 30 个字符');
  }

  const gender = genderRaw || '男';
  if (!GENDERS.includes(gender)) {
    errors.push('性别只能选择男、女或其他');
  }

  let age = null;
  if (input.age !== '' && input.age !== null && input.age !== undefined) {
    const value = Number(input.age);
    if (!Number.isInteger(value) || value < 1 || value > 120) {
      errors.push('年龄需为 1-120 之间的整数');
    } else {
      age = value;
    }
  }

  if (className.length > 60) errors.push('班级名称不能超过 60 个字符');
  if (major.length > 80) errors.push('专业名称不能超过 80 个字符');
  if (phone && !/^[0-9+\-\s()]{5,20}$/.test(phone)) errors.push('手机号格式不正确');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('邮箱格式不正确');
  if (password && (password.length < 6 || password.length > 72)) {
    errors.push('密码长度需为 6-72 位');
  }

  return {
    errors,
    password: password || null,
    value: {
      studentNo,
      name,
      gender,
      age,
      className: className || null,
      major: major || null,
      phone: phone || null,
      email: email || null
    }
  };
}
