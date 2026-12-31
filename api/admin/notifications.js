const { requireSession } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  const session = requireSession(req, res);
  if (!session) return;

  const scriptUrl =
    process.env.ADMIN_SHEET_SCRIPT_URL ||
    process.env.GOOGLE_SCRIPT_URL ||
    process.env.APPS_SCRIPT_URL ||
    process.env.SHEET_WEBAPP_URL;

  const secret =
    process.env.ADMIN_SHEET_API_SECRET ||
    process.env.ADMIN_API_SECRET;

  if (!scriptUrl) {
    return res.status(500).json({ success: false, message: 'Missing ADMIN_SHEET_SCRIPT_URL in Vercel ENV' });
  }
  if (!secret) {
    return res.status(500).json({ success: false, message: 'Missing ADMIN_SHEET_API_SECRET in Vercel ENV' });
  }
