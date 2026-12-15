const authView = document.querySelector('#auth-view');
const appView = document.querySelector('#app-view');
const authForm = document.querySelector('#auth-form');
const authMessage = document.querySelector('#auth-message');
const nameField = document.querySelector('#name-field');
const loginTab = document.querySelector('#login-tab');
const registerTab = document.querySelector('#register-tab');
const authSubmit = document.querySelector('#auth-submit');
const passwordInput = document.querySelector('#password');
let mode = 'login';
let token = localStorage.getItem('shortlink_token');
let currentUser = null;

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path, { ...options, headers });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || 'Something went wrong');
  return body;
}

function setAuthMode(nextMode) {
  mode = nextMode;
  loginTab.classList.toggle('active', mode === 'login');
  registerTab.classList.toggle('active', mode === 'register');
  nameField.classList.toggle('hidden', mode === 'login');
  document.querySelector('#name').required = mode === 'register';
  passwordInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  authSubmit.textContent = mode === 'login' ? 'Sign in' : 'Create account';
  authMessage.textContent = '';
}

loginTab.addEventListener('click', () => setAuthMode('login'));
registerTab.addEventListener('click', () => setAuthMode('register'));

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authMessage.textContent = 'Please wait...';
  const email = document.querySelector('#email').value.trim();
  const password = passwordInput.value;
  const name = document.querySelector('#name').value.trim();

  try {
    const body = mode === 'register'
      ? await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) })
      : await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    token = body.data.token;
    currentUser = body.data.user;
    localStorage.setItem('shortlink_token', token);
    await showApp();
  } catch (error) {
    authMessage.textContent = error.message;
  }
});

async function showApp() {
  const response = await api('/api/auth/me');
  currentUser = response.data;
  document.querySelector('#profile-name').textContent = currentUser.name;
  authView.classList.add('hidden');
  appView.classList.remove('hidden');
  await refreshLinks();
}

document.querySelector('#logout-button').addEventListener('click', () => {
  token = null;
  currentUser = null;
  localStorage.removeItem('shortlink_token');
  appView.classList.add('hidden');
  authView.classList.remove('hidden');
  authForm.reset();
  setAuthMode('login');
});

document.querySelector('#create-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = document.querySelector('#create-message');
  message.style.color = '#64748b';
  message.textContent = 'Creating short link...';
  const payload = {
    originalUrl: document.querySelector('#original-url').value.trim(),
  };
  const customCode = document.querySelector('#custom-code').value.trim();
  if (customCode) payload.customCode = customCode;

  try {
    await api('/api/urls', { method: 'POST', body: JSON.stringify(payload) });
    message.style.color = '#16a34a';
    message.textContent = 'Short link created.';
    event.target.reset();
    await refreshLinks();
  } catch (error) {
    message.style.color = '#dc2626';
    message.textContent = error.message;
  }
});

async function refreshLinks() {
  const list = document.querySelector('#links-list');
  list.innerHTML = '<div class="empty">Loading links...</div>';
  try {
    const response = await api('/api/urls?limit=100');
    const items = response.data.items;
    if (!items.length) {
      list.innerHTML = '<div class="empty">You do not have any short links yet.</div>';
      return;
    }

    list.innerHTML = '';
    items.forEach((link) => {
      const row = document.createElement('article');
      row.className = 'link-row';
      row.innerHTML = `
        <div>
          <strong><a href="${escapeHtml(link.shortUrl)}" target="_blank" rel="noopener">${escapeHtml(link.shortUrl)}</a></strong>
          <p>${escapeHtml(link.originalUrl)} · ${link.clicks} click${link.clicks === 1 ? '' : 's'} · ${link.isActive ? 'Active' : 'Disabled'}</p>
        </div>
        <div class="link-actions">
          <button class="secondary copy-button" type="button">Copy</button>
          <button class="secondary delete-button" type="button">Delete</button>
        </div>`;
      row.querySelector('.copy-button').addEventListener('click', async () => {
        await navigator.clipboard.writeText(link.shortUrl);
        row.querySelector('.copy-button').textContent = 'Copied';
      });
      row.querySelector('.delete-button').addEventListener('click', async () => {
        if (!confirm('Delete this short link?')) return;
        await api(`/api/urls/${link.id}`, { method: 'DELETE' });
        await refreshLinks();
      });
      list.appendChild(row);
    });
  } catch (error) {
    list.innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

document.querySelector('#refresh-button').addEventListener('click', refreshLinks);

if (token) {
  showApp().catch(() => {
    token = null;
    localStorage.removeItem('shortlink_token');
  });
}
