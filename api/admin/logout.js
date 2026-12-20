const { clearSessionCookie, requireMethod } = require('../../lib/admin-auth');
module.exports = function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  clearSessionCookie(res);
  return res.status(200).json({ success: true, message: 'Logged out' });
};
