(async function protectDashboard() {
  try {
    const response = await fetch('/api/admin/me', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) return location.replace('/admin/login.html');
    const data = await response.json();
    document.getElementById('welcome').textContent = `Signed in as ${data.username}.`;
  } catch (_) { location.replace('/admin/login.html'); }
})();

const fields = [
  ['studentName','Student Name','text'],['fatherName',"Father's Name",'text'],['motherName',"Mother's Name",'text'],
  ['dob','Date of Birth','date'],['gender','Gender','text'],['session','Session','text'],['stream','Stream','text'],
  ['roll','Roll Number','text'],['bsebRegNo','BSEB Registration No.','text'],['category','Category','text'],
  ['studentClass','Class','text'],['admissionDate','Admission Date','date'],['completionYear','Completion Year','text'],
  ['mobile','Mobile','tel'],['email','Email','email'],['address','Address','textarea'],['purpose','Purpose','textarea'],['verification','Verification Status','text']
];
let applications = [];
const $ = id => document.getElementById(id);

async function loadApplications() {
  $('listMessage').textContent = 'Loading applications…';
  try {
    const response = await fetch('/api/admin/applications', { credentials:'same-origin', cache:'no-store' });
    if (response.status === 401) return location.replace('/admin/login.html');
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Could not load data');
    applications = result.applications || [];
    $('totalCount').textContent = applications.length;
    $('pendingCount').textContent = applications.filter(x => String(x.verification || '').toLowerCase() === 'pending').length;
    $('otherCount').textContent = applications.filter(x => String(x.verification || '').toLowerCase() !== 'pending').length;
    renderRows();
    $('listMessage').textContent = applications.length ? `${applications.length} application(s) found.` : 'No applications found.';
  } catch (err) { $('listMessage').textContent = err.message; }
}

function renderRows() {
  const query = $('searchInput').value.trim().toLowerCase();
  const rows = applications.filter(x => [x.applicationNo,x.studentName,x.fatherName,x.mobile,x.roll].some(v => String(v || '').toLowerCase().includes(query)));
  $('applicationRows').innerHTML = rows.map((x) => `<tr><td>${escapeHtml(x.applicationNo)}</td><td>${escapeHtml(x.studentName)}</td><td>${escapeHtml(x.fatherName)}</td><td>${escapeHtml(x.mobile)}</td><td>${escapeHtml(x.verification)}</td><td><div class="actions"><button class="secondary" data-view="${encodeURIComponent(x.applicationNo)}">View</button><button class="print" data-cert="${encodeURIComponent(x.applicationNo)}">Certificate</button></div></td></tr>`).join('');
  if (!rows.length) $('applicationRows').innerHTML = '<tr><td colspan="6" class="empty">No matching applications.</td></tr>';
}
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function openEditor(record) {
  $('editAppNo').textContent = record.applicationNo;
  $('formFields').innerHTML = fields.map(([key,label,type]) => `<label>${label}${type === 'textarea' ? `<textarea name="${key}">${escapeHtml(record[key] || '')}</textarea>` : `<input name="${key}" type="${type}" value="${escapeHtml(record[key] || '')}">`}</label>`).join('');
  $('editPanel').classList.add('open'); $('editMessage').textContent = '';
  $('editPanel').scrollIntoView({behavior:'smooth',block:'start'});
}
$('applicationRows').addEventListener('click', e => {
  const view = e.target.closest('[data-view]'); const cert = e.target.closest('[data-cert]');
  if (view) { const no = decodeURIComponent(view.dataset.view); const item = applications.find(x => String(x.applicationNo) === no); if (item) openEditor(item); }
  if (cert) { const no = decodeURIComponent(cert.dataset.cert); window.open(`/student/crt/bonafide-certificate.html?app=${encodeURIComponent(no)}`, '_blank', 'noopener'); }
});
$('studentForm').addEventListener('submit', async e => {
  e.preventDefault();
  const button = $('updateButton'); button.disabled = true; $('editMessage').textContent = 'Updating Google Sheet…';
  const data = Object.fromEntries(new FormData(e.currentTarget).entries());
  try {
    const response = await fetch('/api/admin/update-application', { method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'}, body:JSON.stringify({applicationNo:$('editAppNo').textContent,data}) });
    if (response.status === 401) return location.replace('/admin/login.html');
    const result = await response.json(); if (!response.ok || !result.success) throw new Error(result.message || 'Update failed');
    $('editMessage').textContent = 'Updated successfully in Google Sheet.'; await loadApplications();
  } catch (err) { $('editMessage').textContent = err.message; }
  finally { button.disabled = false; }
});
$('closeEdit').addEventListener('click', () => $('editPanel').classList.remove('open'));
$('searchInput').addEventListener('input', renderRows);
$('refreshButton').addEventListener('click', loadApplications);
$('logoutButton').addEventListener('click', async () => { try { await fetch('/api/admin/logout',{method:'POST',credentials:'same-origin'}); } finally { location.replace('/admin/login.html'); } });
loadApplications();
