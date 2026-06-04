const SEPARATOR = '='.repeat(80);
const SUB_SEPARATOR = '-'.repeat(80);

function urlPath(url) {
  try {
    const u = new URL(url);
    return u.pathname + (u.search || '');
  } catch {
    return url;
  }
}

function formatBody(text) {
  if (!text || !String(text).trim()) {
    return '(empty)';
  }
  const stripped = String(text).trim();
  try {
    return JSON.stringify(JSON.parse(stripped), null, 2);
  } catch {
    return stripped;
  }
}

function formatHeaders(headers) {
  if (!headers || Object.keys(headers).length === 0) {
    return '(empty)';
  }
  return Object.entries(headers)
    .map(([k, v]) => `  ${k}: ${v}`)
    .join('\n');
}

function normalizeHeaders(raw) {
  if (!raw) return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    out[k] = Array.isArray(v) ? v.join(', ') : String(v);
  }
  return out;
}

function formatRecord({
  seq,
  method,
  url,
  statusCode,
  requestHeaders,
  responseHeaders,
  requestBody,
  responseBody,
}) {
  const now = new Date()
    .toLocaleString('sv-SE', { timeZoneName: 'shortOffset' })
    .replace('T', ' ');
  const path = urlPath(url);
  return [
    SEPARATOR,
    `[#${seq}] ${now}  ${method}  ${statusCode}`,
    `URL: ${url}`,
    `PATH: ${path}`,
    SUB_SEPARATOR,
    '[Request Headers]',
    formatHeaders(requestHeaders),
    '',
    '[Request Body]',
    formatBody(requestBody),
    '',
    '[Response Headers]',
    formatHeaders(responseHeaders),
    '',
    '[Response Body]',
    formatBody(responseBody),
    '',
  ].join('\n');
}

function parseUrlParts(url) {
  try {
    const u = new URL(url);
    return {
      hostname: u.hostname,
      path: u.pathname + (u.search || ''),
    };
  } catch {
    return { hostname: '', path: url };
  }
}

module.exports = {
  formatRecord,
  urlPath,
  normalizeHeaders,
  parseUrlParts,
};
