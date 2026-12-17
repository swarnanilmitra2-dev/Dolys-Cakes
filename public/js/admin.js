// Keep empty '' for localhost. When deploying to Netlify, put your live backend URL (no trailing slash).
// Example: const API_BASE = 'https://dolys-cakes.up.railway.app';
const API_BASE = '';

const imgUrl = (path) => {
  if (!path) return '';
  return path.startsWith('/uploads/') ? `${API_BASE}${path}` : path;
};

async function checkAuth() {
  try {
    const res = await fetch(`${API_BASE}/api/admin/me`, {
      credentials: 'include'
    });
    const data = await res.json();
    if (data.loggedIn) {
      document.getElementById('login-view').classList.add('hidden');
      document.getElementById('dashboard-view').classList.remove('hidden');
      loadAdminData();
    } else {
      document.getElementById('login-view').classList.remove('hidden');
      document.getElementById('dashboard-view').classList.add('hidden');
    }
  } catch (err) {
    console.error('Auth check error:', err);
  }
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  const res = await fetch(`${API_BASE}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (!res.ok) {
    document.getElementById('login-error').textContent = data.error;
    return;
  }
  checkAuth();
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch(`${API_BASE}/api/admin/logout`, {
    method: 'POST',
    credentials: 'include'
  });
  checkAuth();
});

async function loadAdminData() {
  const res = await fetch(`${API_BASE}/api/storefront`);
  const { settings, cakes } = await res.json();
  const form = document.getElementById('settings-form');
  for (const [k, v] of Object.entries(settings)) {
    if (form.elements[k]) form.elements[k].value = v;
  }
  document.getElementById('admin-cake-list').innerHTML = cakes.map(c => `
    <div class="cake-item">
      <img src="${imgUrl(c.image1)}" alt="${c.name}" />
      <strong>${c.name}</strong>
      <span class="muted">${c.category} • ${c.price}</span>
      <button class="btn-danger" onclick="deleteCake(${c.id})">Delete</button>
    </div>
  `).join('');
}

document.getElementById('cake-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(e.target);
  const res = await fetch(`${API_BASE}/api/admin/cakes`, {
    method: 'POST',
    credentials: 'include',
    body: formData
  });
  const data = await res.json();
  alert(data.message || data.error);
  if (res.ok) {
    e.target.reset();
    loadAdminData();
  }
});

document.getElementById('settings-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target));
  const res = await fetch(`${API_BASE}/api/admin/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  alert(data.message || data.error);
});

document.querySelectorAll('.photo-form').forEach(form => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    formData.append('key', form.dataset.key);
    const res = await fetch(`${API_BASE}/api/admin/site-photo`, {
      method: 'POST',
      credentials: 'include',
      body: formData
    });
    const data = await res.json();
    alert(data.success ? 'Photo updated!' : data.error);
    if (res.ok) form.reset();
  });
});

async function deleteCake(id) {
  if (!confirm('Delete this cake?')) return;
  await fetch(`${API_BASE}/api/admin/cakes/${id}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  loadAdminData();
}

document.getElementById('cred-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const newUsername = document.getElementById('new-username').value;
  const newPassword = document.getElementById('new-password').value;
  const res = await fetch(`${API_BASE}/api/admin/credentials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ newUsername, newPassword })
  });
  const data = await res.json();
  alert(data.message || data.error);
});

checkAuth();