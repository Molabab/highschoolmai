const { requireSession, requireMethod } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  if (!requireMethod(req, res, 'POST')) return;
  if (!requireSession(req, res)) return;
  const { applicationNo, data } = req.body || {};
  if (typeof applicationNo !== 'string' || !applicationNo.trim() || !data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(400).json({ success: false, message: 'Invalid application data' });
  }
  const allowed = ['studentName','fatherName','motherName','dob','gender','session','stream','roll','bsebRegNo','category','studentClass','admissionDate','completionYear','mobile','email','address','purpose','verification'];
  const clean = {};
  allowed.forEach(key => { if (Object.prototype.hasOwnProperty.call(data, key)) clean[key] = String(data[key] ?? '').slice(0, 2000); });
  try {
    const url = process.env.ADMIN_SHEET_API_URL;
    const secret = process.env.ADMIN_SHEET_API_SECRET;
    if (!url || !secret) throw new Error('Missing sheet API configuration');
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'updateApplication', applicationNo: applicationNo.trim(), data: clean, secret }) });
    if (!response.ok) throw new Error('Sheet request failed');
    const result = await response.json();
    return res.status(result.success ? 200 : 404).json(result);
  } catch (err) {
    console.error('Update application:', err.message);
    return res.status(502).json({ success: false, message: 'Google Sheet update failed' });
  }
};
