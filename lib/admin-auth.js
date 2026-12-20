const crypto = require('crypto');

const COOKIE_NAME = 'school_admin_session';
const SESSION_SECONDS = 8 * 60 * 60;

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function createSession(username) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('ADMIN_SESSION_SECRET must be at least 32 characters');
  const payload = Buffer.from(JSON.stringify({
    sub: username,
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS
  })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

function readSession(req) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  const cookieHeader = req.headers.cookie || '';
  const item = cookieHeader.split(';').map(v => v.trim()).find(v => v.startsWith(`${COOKIE_NAME}=`));
  if (!item) return null;
  const token = decodeURIComponent(item.slice(COOKIE_NAME.length + 1));
  const parts = token.split('.');
  if (parts.length !== 2 || !safeEqual(sign(parts[0], secret), parts[1])) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return { username: payload.sub, exp: payload.exp };
  } catch (_) { return null; }
}

function setSessionCookie(res, token) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}

function requireMethod(req, res, method) {
  if (req.method !== method) {
    res.setHeader('Allow', method);
    res.status(405).json({ success: false, message: 'Method not allowed' });
    return false;
  }
  return true;
}

function requireSession(req, res) {
  const session = readSession(req);
  if (!session) {
    res.status(401).json({ success: false, message: 'Please login again' });
    return null;
  }
  return session;
}

async function getAdminRecord(username) {
  const endpoint = process.env.ADMIN_SHEET_API_URL;
  const secret = process.env.ADMIN_SHEET_API_SECRET;
  if (!endpoint || !secret) throw new Error('Admin Sheet API environment variables are missing');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'getAdmin', username, secret })
  });
  if (!response.ok) throw new Error('Admin Sheet service unavailable');
  const result = await response.json();
  if (!result.success || !result.admin) return null;
  return result.admin;
}

module.exports = {
  crypto, COOKIE_NAME, SESSION_SECONDS, safeEqual, createSession,
  setSessionCookie, clearSessionCookie, requireMethod, requireSession,
  getAdminRecord
};
