// File: api/admin/admissions.js
module.exports = async function handler(req, res) {
  try {
    const scriptUrl =
      process.env.GOOGLE_SCRIPT_URL ||
      process.env.APPS_SCRIPT_URL ||
      process.env.ADMIN_SHEET_API_URL;
    const secret = process.env.ADMIN_SHEET_API_SECRET;

    if (!scriptUrl || !secret) {
      return res.status(500).json({
        success: false,
        message: 'Vercel Env missing: GOOGLE_SCRIPT_URL या ADMIN_SHEET_API_SECRET नहीं मिला।'
      });
    }

    if (req.method === 'GET') {
      const session = (req.query && req.query.session) || '';
      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        redirect: 'follow',
        body: JSON.stringify({ action: 'listAdmissions', secret, session })
      });
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        return res.status(502).json({
          success: false,
          message: 'Apps Script ने JSON नहीं भेजा। Deploy में Access "Anyone" चेक करें।'
        });
      }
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
        redirect: 'follow',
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
      const text = await response.text();
      return res.status(200).json(JSON.parse(text));
    }

    return res.status(405).json({ success: false, message: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'API Error: ' + (err.message || 'Unknown error')
    });
  }
};
