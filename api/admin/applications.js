const { requireSession, requireMethod } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (!requireMethod(req, res, 'GET')) return;
  if (!requireSession(req, res)) return;
  try {
    const result = await callSheet_({ action: 'listApplications' });
    if (!result.success) return res.status(502).json({ success: false, message: 'Could not load applications' });
    res.setHeader('Cache-Control', 'no-store, private');
    return res.status(200).json(result);
  } catch (err) {
    console.error('List applications:', err.message);
    return res.status(502).json({ success: false, message: 'Google Sheet service unavailable' });
  }
};

async function callSheet_(payload) {
  const url = process.env.ADMIN_SHEET_API_URL;
  const secret = process.env.ADMIN_SHEET_API_SECRET;
  if (!url || !secret) throw new Error('Missing sheet API configuration');
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, secret }) });
  if (!response.ok) throw new Error('Sheet request failed');
  return response.json();
}
