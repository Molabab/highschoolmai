const form = document.getElementById('loginForm');
const message = document.getElementById('message');
const button = document.getElementById('loginButton');

(async function checkExistingSession() {
  try {
    const r = await fetch('/api/admin/me', { credentials: 'same-origin' });
    if (r.ok) location.replace('/admin/dashboard.html');
  } catch (_) { /* login form remains available */ }
})();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = '';
  button.disabled = true;
  button.textContent = 'Checking…';
  try {
    const response = await fetch('/api/admin/login', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: document.getElementById('username').value.trim(),
        password: document.getElementById('password').value
      })
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || 'Login failed');
    location.replace('/admin/dashboard.html');
  } catch (error) {
    message.textContent = error.message || 'Unable to login. Please try again.';
    button.disabled = false;
    button.textContent = 'Login securely';
  }
});
