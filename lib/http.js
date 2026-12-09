/** 统一的 JSON 响应输出（显式声明 UTF-8，避免中文乱码）。 */
export function sendJson(res, statusCode, payload) {
  if (res.headersSent) return;
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function apiError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/** 兼容 Vercel 已解析的 req.body 与原始流。 */
export async function readJsonBody(req) {
  const raw = req.body;
  if (raw && typeof raw === 'object' && !Buffer.isBuffer(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) return parseJson(raw);
  if (Buffer.isBuffer(raw) && raw.length) return parseJson(raw.toString('utf8'));

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw apiError(413, '请求内容过大');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  return parseJson(Buffer.concat(chunks).toString('utf8'));
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw apiError(400, '请求数据格式不正确');
  }
}

/** 统一异常输出：5xx 只返回友好提示，详细信息写入部署日志。 */
export function fail(res, err) {
  const status = err && err.statusCode ? err.statusCode : 500;
  if (status >= 500) {
    console.error('[api error]', err);
  }
  const canExpose = status < 500 || (err && err.expose);
  const message = canExpose && err && err.message ? err.message : '服务器内部错误，请稍后重试';
  sendJson(res, status, { error: message });
}
