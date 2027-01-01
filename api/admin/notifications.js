
const { requireSession } = require('../../lib/admin-auth');

module.exports = async function handler(req, res) {
  try {
    // Admin authentication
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
      return res.status(500).json({
        success: false,
        message: 'Google Apps Script URL missing in Vercel ENV'
      });
    }

    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'Admin API Secret missing in Vercel ENV'
      });
    }

    let payload;

    // GET: Load notifications
    if (req.method === 'GET') {
      payload = {
        action: 'getNotifications'
      };
    }

    // POST: Add or delete notification
    else if (req.method === 'POST') {
      const { action, data, id } = req.body || {};

      if (!['addNotification', 'deleteNotification'].includes(action)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid notification action'
        });
      }

      payload = {
        action,
        secret,
        ...(action === 'addNotification' ? { data } : { id })
      };
    }

    else {
      res.setHeader('Allow', ['GET', 'POST']);
      return res.status(405).json({
        success: false,
        message: 'Method not allowed'
      });
    }

    // Send request to Google Apps Script
    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });

    const responseText = await response.text();

    let result;

    try {
      result = JSON.parse(responseText);
    } catch (error) {
      console.error('Google Script Invalid Response:', responseText);

      return res.status(502).json({
        success: false,
        message: 'Google Apps Script returned an invalid response',
        details: responseText.substring(0, 300)
      });
    }

    if (!response.ok) {
      return res.status(502).json({
        success: false,
        message: 'Google Apps Script request failed'
      });
    }

    return res.status(200).json(result);

  } catch (error) {
    console.error('Notification API Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message || 'Notification server error'
    });
  }
};
