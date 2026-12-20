const { crypto, safeEqual, createSession, setSessionCookie, requireMethod, getAdminRecord } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  try {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password || username.length > 80 || password.length > 200) {
      return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    const admin = await getAdminRecord(username.trim());
    if (!admin || String(admin.status).toLowerCase() !== 'active') {
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    const calculated = crypto.scryptSync(password, admin.salt, 64).toString('hex');
    if (!safeEqual(calculated, admin.passwordHash)) {
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    const token = createSession(username.trim());
    setSessionCookie(res, token);
    return res.status(200).json({ success: true, message: 'Login successful' });
  } catch (error) {
    console.error('Admin login error:', error.message);
    return res.status(500).json({ success: false, message: 'Login service is temporarily unavailable' });
  }
};
