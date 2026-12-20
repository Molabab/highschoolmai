/**
 * Google Apps Script Web App
 * Tabs: Admins (Username | Salt | PasswordHash | Status)
 * Bonafide applications: use the existing application tab, or rename it to Bonafide.
 * Set Script Property ADMIN_API_SECRET and the same value in Vercel ADMIN_SHEET_API_SECRET.
 */
const APPLICATION_SHEET_NAME = 'Bonafide';

function doPost(e) {
  try {
    const body = JSON.parse((e.postData && e.postData.contents) || '{}');

    // Private admin actions are always authenticated with the server-to-server secret.
    if (['getAdmin', 'listApplications', 'updateApplication'].includes(body.action)) {
      const secret = PropertiesService.getScriptProperties().getProperty('ADMIN_API_SECRET');
      if (!secret || !constantTimeEqual_(String(body.secret || ''), secret)) return json_({ success: false, message: 'Unauthorized' });
      if (body.action === 'getAdmin') return getAdmin_(body.username);
      if (body.action === 'listApplications') return listApplications_();
      if (body.action === 'updateApplication') return updateApplication_(body.applicationNo, body.data || {});
    }

    // Existing public student submission flow remains supported.
    const sheet = getApplicationSheet_();
    const data = body;
    sheet.appendRow([
      new Date(), data.applicationNo, data.studentName, data.fatherName, data.motherName,
      parseDate_(data.dob), data.gender, data.session, data.stream, data.roll, data.bsebRegNo,
      data.category, data.studentClass, parseDate_(data.admissionDate), data.completionYear,
      data.mobile, data.email, data.address, data.purpose, 'Pending'
    ]);
    return json_({ status: 'success' });
  } catch (err) {
    return json_({ status: 'error', success: false, message: String(err.message || 'Service error') });
  }
}

function doGet(e) {
  const appNo = e && e.parameter && e.parameter.app;
  if (!appNo) return json_({ status: 'not_found' });
  const sheet = getApplicationSheet_();
  const values = sheet.getDataRange().getValues();
  const tz = Session.getScriptTimeZone();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][1]) === String(appNo)) return json_({ status: 'success', ...rowToObject_(values[i], tz) });
  }
  return json_({ status: 'not_found' });
}

function getAdmin_(username) {
  if (!username) return json_({ success: false });
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Admins');
  if (!sheet) throw new Error('Admins sheet tab missing');
  const values = sheet.getDataRange().getValues();
  const wanted = String(username).trim().toLowerCase();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim().toLowerCase() === wanted) {
      return json_({ success: true, admin: { username: String(values[i][0]), salt: String(values[i][1]), passwordHash: String(values[i][2]), status: String(values[i][3]) } });
    }
  }
  return json_({ success: false });
}

function listApplications_() {
  const sheet = getApplicationSheet_();
  const values = sheet.getDataRange().getValues();
  const tz = Session.getScriptTimeZone();
  const applications = [];
  for (let i = 1; i < values.length; i++) {
    if (values[i][1]) applications.push(rowToObject_(values[i], tz));
  }
  return json_({ success: true, total: applications.length, applications });
}

function updateApplication_(applicationNo, data) {
  if (!applicationNo) return json_({ success: false, message: 'Application number is required' });
  const sheet = getApplicationSheet_();
  const values = sheet.getDataRange().getValues();
  const fields = ['studentName','fatherName','motherName','dob','gender','session','stream','roll','bsebRegNo','category','studentClass','admissionDate','completionYear','mobile','email','address','purpose','verification'];
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][1]) === String(applicationNo)) {
      const row = i + 1;
      const columns = { studentName:3, fatherName:4, motherName:5, dob:6, gender:7, session:8, stream:9, roll:10, bsebRegNo:11, category:12, studentClass:13, admissionDate:14, completionYear:15, mobile:16, email:17, address:18, purpose:19, verification:20 };
      fields.forEach(key => {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
          let value = data[key];
          if (key === 'dob' || key === 'admissionDate') value = parseDate_(value);
          sheet.getRange(row, columns[key]).setValue(value);
        }
      });
      return json_({ success: true, message: 'Application updated' });
    }
  }
  return json_({ success: false, message: 'Application not found' });
}

function getApplicationSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(APPLICATION_SHEET_NAME) || ss.getSheets().filter(s => s.getName() !== 'Admins')[0];
}
function rowToObject_(r, tz) {
  return {
    applicationNo: r[1], studentName: r[2], fatherName: r[3], motherName: r[4],
    dob: formatDate_(r[5], tz), gender: r[6], session: r[7], stream: r[8], roll: r[9],
    bsebRegNo: r[10], category: r[11], studentClass: r[12], admissionDate: formatDate_(r[13], tz),
    completionYear: r[14], mobile: r[15], email: r[16], address: r[17], purpose: r[18], verification: r[19]
  };
}
function parseDate_(value) {
  if (!value) return '';
  if (value instanceof Date) return value;
  const s = String(value).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));
  m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
  return s;
}
function formatDate_(value, tz) {
  if (!value) return '';
  return value instanceof Date ? Utilities.formatDate(value, tz, 'yyyy-MM-dd') : String(value);
}
function json_(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }
function constantTimeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
