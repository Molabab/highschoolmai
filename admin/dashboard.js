(async function protectDashboard() {
  try {
    const response = await fetch('/api/admin/me', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) return location.replace('/admin/login.html');
    const data = await response.json();
    document.getElementById('welcome').textContent = `👤 ${data.username}`;
  } catch (_) {
    location.replace('/admin/login.html');
  }
})();

const fields = [
  ['studentName', 'Student Name', 'text'],
  ['fatherName', "Father's Name", 'text'],
  ['motherName', "Mother's Name", 'text'],
  ['dob', 'Date of Birth', 'date'],
  ['gender', 'Gender', 'text'],
  ['session', 'Session', 'text'],
  ['stream', 'Stream', 'text'],
  ['roll', 'Roll Number', 'text'],
  ['bsebRegNo', 'BSEB Registration No.', 'text'],
  ['category', 'Category', 'text'],
  ['studentClass', 'Class', 'text'],
  ['admissionDate', 'Admission Date', 'date'],
  ['completionYear', 'Completion Year', 'text'],
  ['mobile', 'Mobile', 'tel'],
  ['email', 'Email', 'email'],
  ['verification', 'Verification Status', 'text'],
  ['address', 'Address', 'textarea'],
  ['purpose', 'Purpose', 'textarea']
];

let applications = [];
const $ = id => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function getStatusClass(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'pending') return 'pending';
  if (s === 'approved' || s === 'verified' || s === 'completed') return 'approved';
  return '';
}

async function loadApplications() {
  $('listMessage').textContent = 'Loading applications…';
  try {
    const response = await fetch('/api/admin/applications', { credentials: 'same-origin', cache: 'no-store' });
    if (response.status === 401) return location.replace('/admin/login.html');
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Could not load data');

    applications = result.applications || [];
    $('totalCount').textContent = applications.length;
    $('pendingCount').textContent = applications.filter(x => String(x.verification || '').toLowerCase() === 'pending').length;
    $('otherCount').textContent = applications.filter(x => String(x.verification || '').toLowerCase() !== 'pending').length;

    renderRows();
    $('listMessage').textContent = applications.length
      ? `Showing ${applications.length} application(s)`
      : 'No applications found.';
  } catch (err) {
    $('listMessage').textContent = err.message;
  }
}

function renderRows() {
  const query = $('searchInput').value.trim().toLowerCase();
  const rows = applications.filter(x =>
    [x.applicationNo, x.studentName, x.fatherName, x.mobile, x.roll]
      .some(v => String(v || '').toLowerCase().includes(query))
  );

  if (!rows.length) {
    $('applicationRows').innerHTML = '<tr><td colspan="6" class="empty">No matching applications found.</td></tr>';
    return;
  }

  $('applicationRows').innerHTML = rows.map(x => {
    const badgeClass = getStatusClass(x.verification);
    const statusText = x.verification || 'Pending';
    return `
      <tr>
        <td><span class="app-no-pill">${escapeHtml(x.applicationNo)}</span></td>
        <td><strong>${escapeHtml(x.studentName)}</strong></td>
        <td>${escapeHtml(x.fatherName)}</td>
        <td>${escapeHtml(x.mobile)}</td>
        <td><span class="status-badge ${badgeClass}">${escapeHtml(statusText)}</span></td>
        <td>
          <div class="actions">
            <button class="btn secondary" data-view="${encodeURIComponent(x.applicationNo)}">View / Edit</button>
            <button class="btn print" data-cert="${encodeURIComponent(x.applicationNo)}">Certificate</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openEditor(record) {
  $('editAppNo').textContent = record.applicationNo;
  $('formFields').innerHTML = fields.map(([key, label, type]) => `
    <label class="${type === 'textarea' ? 'full-width' : ''}">
      ${label}
      ${type === 'textarea'
        ? `<textarea name="${key}">${escapeHtml(record[key] || '')}</textarea>`
        : `<input name="${key}" type="${type}" value="${escapeHtml(record[key] || '')}">`
      }
    </label>
  `).join('');

  $('editPanel').classList.add('open');
  $('editMessage').textContent = '';
}

$('applicationRows').addEventListener('click', e => {
  const view = e.target.closest('[data-view]');
  const cert = e.target.closest('[data-cert]');
  if (view) {
    const no = decodeURIComponent(view.dataset.view);
    const item = applications.find(x => String(x.applicationNo) === no);
    if (item) openEditor(item);
  }
  if (cert) {
    const no = decodeURIComponent(cert.dataset.cert);
    window.open(`/student/crt/bonafide-certificate.html?app=${encodeURIComponent(no)}`, '_blank', 'noopener');
  }
});

$('studentForm').addEventListener('submit', async e => {
  e.preventDefault();
  const button = $('updateButton');
  button.disabled = true;
  $('editMessage').textContent = 'Updating Google Sheet…';
  const data = Object.fromEntries(new FormData(e.currentTarget).entries());

  try {
    const response = await fetch('/api/admin/update-application', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ applicationNo: $('editAppNo').textContent, data })
    });
    if (response.status === 401) return location.replace('/admin/login.html');
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Update failed');

    $('editMessage').textContent = '✅ Updated successfully in Google Sheet.';
    await loadApplications();
  } catch (err) {
    $('editMessage').textContent = '❌ ' + err.message;
  } finally {
    button.disabled = false;
  }
});

// Close modal on button click or clicking outside box
$('closeEdit').addEventListener('click', () => $('editPanel').classList.remove('open'));
$('editPanel').addEventListener('click', e => {
  if (e.target === $('editPanel')) $('editPanel').classList.remove('open');
});

$('searchInput').addEventListener('input', renderRows);
$('refreshButton').addEventListener('click', loadApplications);
$('logoutButton').addEventListener('click', async () => {
  try {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
  } finally {
    location.replace('/admin/login.html');
  }
});

loadApplications();

// ==========================================
// ADMIN NOTICE BOARD MANAGEMENT
// ==========================================
async function loadAdminNotices() {
  const tbody = $('noticeRows');
  if (!tbody) return;
  try {
    const res = await fetch('/api/admin/notifications', { credentials: 'same-origin', cache: 'no-store' });
    if (res.status === 401) return location.replace('/admin/login.html');
    const data = await res.json();
    const list = data.notifications || [];

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty">No active notices found.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(n => `
      <tr>
        <td><span class="app-no-pill">${escapeHtml(n.date || 'Today')}</span></td>
        <td><strong>${escapeHtml(n.title)}</strong></td>
        <td>${escapeHtml(n.message)}</td>
        <td>
          <button type="button" class="btn logout" data-del-notice="${escapeHtml(n.id)}">🗑 Delete</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty">Error: ${escapeHtml(err.message)}</td></tr>`;
  }
}


if ($('noticeForm')) {
  $('noticeForm').addEventListener('submit', async e => {
    e.preventDefault();

    const btn = $('publishNoticeBtn');
    const msg = $('noticeStatusMsg');

    btn.disabled = true;
    msg.textContent = 'Publishing notice to Google Sheet...';

    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'addNotification',
          data: {
            title: $('noticeTitle').value.trim(),
            message: $('noticeMessage').value.trim(),
            link: $('noticeLink').value.trim()
          }
        })
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || 'Failed to publish');
      }

      $('noticeTitle').value = '';
      $('noticeMessage').value = '';
      $('noticeLink').value = '';

      msg.textContent = '✅ Notice published successfully!';

      await loadAdminNotices();

    } catch (err) {
      msg.textContent = '❌ ' + err.message;
    } finally {
      btn.disabled = false;
    }
  });
}


if ($('noticeRows')) {
  $('noticeRows').addEventListener('click', async e => {
    const delBtn = e.target.closest('[data-del-notice]');
    if (!delBtn) return;
    if (!confirm('क्या आप इस नोटिस को वेबसाइट से हटाना चाहते हैं?')) return;

    const id = delBtn.dataset.delNotice;
    delBtn.disabled = true;
    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'deleteNotification', id })
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message || 'Delete failed');
      $('noticeStatusMsg').textContent = '🗑 Notice removed.';
      await loadAdminNotices();
    } catch (err) {
      $('noticeStatusMsg').textContent = '❌ ' + err.message;
      delBtn.disabled = false;
    }
  });
}

if ($('refreshNoticesBtn')) {
  $('refreshNoticesBtn').addEventListener('click', loadAdminNotices);
}

loadAdminNotices();

