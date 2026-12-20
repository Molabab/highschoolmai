const { requireMethod, requireSession } = require('../../lib/admin-auth');
module.exports = function handler(req, res) {
  if (!requireMethod(req, res, 'GET')) return;
  const session = requireSession(req, res);
  if (!session) return;
  return res.status(200).json({ success: true, username: session.username });
};
