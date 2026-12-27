// File: api/student/admission.js
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  const scriptUrl =
    process.env.GOOGLE_SCRIPT_URL ||
    process.env.APPS_SCRIPT_URL ||
    process.env.ADMIN_SHEET_API_URL;

  if (!scriptUrl) {
    return res.status(500).json({
      success: false,
      message: 'Apps Script URL Vercel Environment Variables में सेट नहीं है।'
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const allowedActions = ['studentLogin', 'getAdmissionStatus', 'submitAdmission'];

    if (!allowedActions.includes(body.action)) {
      return res.status(400).json({ success: false, message: 'Invalid action: ' + body.action });
    }

    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'follow',
      body: JSON.stringify(body)
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (parseErr) {
      return res.status(502).json({
        success: false,
        message: 'Apps Script से सही जवाब नहीं मिला। Deploy → Manage deployments में Who has access को "Anyone" चेक करें।'
      });
    }

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'API Error: ' + (err.message || 'Backend connection error')
    });
  }
}
