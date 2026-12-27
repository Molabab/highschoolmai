// File: api/admin/admissions.js
import { requireAdmin } from '../../lib/admin-auth.js';

export default async function handler(req, res) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const scriptUrl = process.env.GOOGLE_SCRIPT_URL || process.env.APPS_SCRIPT_URL || process.env.ADMIN_SHEET_API_URL;
  const secret = process.env.ADMIN_SHEET_API_SECRET;

  if (!scriptUrl || !secret) {
    return res.status(500).json({ success: false, message: 'Server configuration error' });
  }

  try {
    if (req.method === 'GET') {
      const session = (req.query && req.query.session) || '';
      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'listAdmissions', secret, session })
      });
      const data = await response.json();
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      if (!body.ofssId) {
        return res.status(400).json({ success: false, message: 'OFSS ID required' });
      }
      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'updateAdmission',
          secret,
          ofssId: body.ofssId,
          data: {
            admissionRollNo: body.admissionRollNo,
            admissionNumber: body.admissionNumber,
            receiptNo: body.receiptNo,
            feeAmount: body.feeAmount,
            paymentMode: 'Cash',
            feeStatus: body.feeStatus,
            admissionStatus: body.admissionStatus
          }
        })
      });
      const data = await response.json();
      return res.status(200).json(data);
    }

    return res.status(405).json({ success: false, message: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Backend error' });
  }
}
