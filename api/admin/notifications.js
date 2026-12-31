const { requireSession } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  const session = requireSession(req, res);
  if (!session) return;

  const scriptUrl = process.env.ADMIN_SHEET_SCRIPT_URL || process.env.GOOGLE_SCRIPT_URL;
  const secret = process.env.ADMIN_SHEET_API_SECRET;

  if (!scriptUrl || !secret) {
    return res.status(500).json({ success: false, message: 'Server Google Sheet ENV missing' });
  }

  try {
    // 1. सभी नोटिफिकेशन लिस्ट लाने के लिए (GET)
    if (req.method === 'GET') {
      const response = await fetch(`${scriptUrl}?action=getNotifications`);
      const result = await response.json();
      return res.status(200).json(result);
    }

    // 2. नया नोटिफिकेशन जोड़ने या हटाने के लिए (POST)
    if (req.method === 'POST') {
      const { action, data, id } = req.body || {};
      if (!['addNotification', 'deleteNotification'].includes(action)) {
        return res.status(400).json({ success: false, message: 'Invalid action' });
      }

      const response = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, secret, data, id })
      });
      const result = await response.json();
      return res.status(200).json(result);
    }

    return res.status(405).json({ success: false, message: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Server error' });
  }
};
