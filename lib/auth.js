import crypto from 'node:crypto';

const COOKIE_NAME = 'sim_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function getSecret() {
  return process.env.SESSION_SECRET
    || process.env.DATABASE_URL
    || 'student-info-management-local-secret';
}

function sign(data) {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
}

export function createSessionToken(role, id) {
  const payload = { r: role, i: id, e: Date.now() + MAX_AGE_SECONDS * 1000 };
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${data}.${sign(data)}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;

  const data = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expected = sign(data);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  let payload;
  try {
    payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload || !payload.e || payload.e < Date.now()) return null;
  if (payload.r !== 'admin' && payload.r !== 'student') return null;
  return { role: payload.r, id: payload.i };
}

export function setSessionCookie(res, role, id) {
  const token = createSessionToken(role, id);
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${secure}`
  );
}

export function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
}

export function getSession(req) {
  const header = req.headers.cookie || '';
  const item = header
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!item) return null;
  return verifySessionToken(decodeURIComponent(item.slice(COOKIE_NAME.length + 1)));
}
