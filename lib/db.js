import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

export const DEFAULT_ADMIN_USERNAME = 'admin';
export const DEFAULT_ADMIN_PASSWORD = 'admin';

let _sql = null;

/**
 * 获取 Neon 数据库客户端。连接串来自环境变量 DATABASE_URL。
 */
export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    const err = new Error('数据库未配置：请在 Vercel 环境变量中设置 DATABASE_URL');
    err.statusCode = 503;
    err.expose = true;
    throw err;
  }
  if (!_sql) _sql = neon(url);
  return _sql;
}

let schemaPromise = null;

/**
 * 首次请求时自动建表并预置默认管理员账号（幂等）。
 * 每个 Serverless 实例只会真正执行一次。
 */
export function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = initSchema().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

async function initSchema() {
  const sql = getSql();
  const rows = await sql`
    SELECT (
      to_regclass('public.admins') IS NOT NULL
      AND to_regclass('public.students') IS NOT NULL
    ) AS ready
  `;
  if (rows[0] && rows[0].ready) return;

  await sql`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      student_no VARCHAR(30) UNIQUE NOT NULL,
      name VARCHAR(50) NOT NULL,
      gender VARCHAR(10),
      age INTEGER,
      class_name VARCHAR(60),
      major VARCHAR(80),
      phone VARCHAR(30),
      email VARCHAR(120),
      password_hash TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  const hash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
  await sql`
    INSERT INTO admins (username, password_hash)
    VALUES (${DEFAULT_ADMIN_USERNAME}, ${hash})
    ON CONFLICT (username) DO NOTHING
  `;
}
