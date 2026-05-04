// ── Admin Dashboard ──

function renderAdminPage() {
  if (!State.user || State.user.role !== 'admin') {
    return `${renderNavbar()}<div class="container" style="padding:80px 0;text-align:center">
      <h2>Access Denied</h2><p>Admin privileges required.</p></div>${renderFooter()}`;
  }
  return `
  ${renderNavbar()}
  <div class="dashboard-layout">
    <div class="sidebar">
      <div style="color:var(--lime);font-family:var(--font-display);font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:1px;padding:0 16px;margin-bottom:12px">Admin Panel</div>
      ${[
        {id:'dashboard', icon:'📊', label:'Dashboard'},
        {id:'manage-bookings', icon:'📅', label:'Bookings'},
        {id:'manage-courts', icon:'🏓', label:'Courts'},
        {id:'manage-users', icon:'👥', label:'Users'},
        {id:'site-settings', icon:'⚙️', label:'Settings'},
      ].map(item => `
        <button class="sidebar-item ${State.adminTab === item.id ? 'active' : ''}"
          onclick="switchAdminTab('${item.id}')">
          <span class="icon">${item.icon}</span>${item.label}
        </button>`).join('')}
      <div style="margin-top:auto;padding-top:32px">
        <button class="sidebar-item" onclick="navigate('home')"><span class="icon">🌐</span>View Site</button>
      </div>
    </div>
    <div class="admin-content" id="admin-content">
      <div class="empty-state"><div class="icon">⏳</div><p>Loading...</p></div>
    </div>
  </div>`;
}

let State_adminTab = 'dashboard';
State.adminTab = 'dashboard';

function switchAdminTab(tab) {
  State.adminTab = tab;
  document.querySelectorAll('.sidebar-item').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.trim().includes(
      {dashboard:'Dashboard','manage-bookings':'Bookings','manage-courts':'Courts','manage-users':'Users','site-settings':'Settings'}[tab] || ''
    ));
  });
  loadAdminTab(tab);
}

async function loadAdminTab(tab) {
  const el = document.getElementById('admin-content');
  if (!el) return;
  el.innerHTML = `<div class="empty-state"><div class="icon">⏳</div><p>Loading...</p></div>`;

  if (tab === 'dashboard') await renderAdminDashboard(el);
  else if (tab === 'manage-bookings') await renderAdminBookings(el);
  else if (tab === 'manage-courts') await renderAdminCourts(el);
  else if (tab === 'manage-users') await renderAdminUsers(el);
  else if (tab === 'site-settings') await renderAdminSettings(el);
}

async function renderAdminDashboard(el) {
  try {
    const [stats, bookings] = await Promise.all([API.bookings.stats(), API.bookings.all({ status: 'confirmed' })]);
    const recent = bookings.slice(0, 8);
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:28px;font-weight:800;color:var(--green);margin-bottom:32px">Dashboard</h2>
      <div class="stats-grid">
        <div class="stat-card highlight">
          <div class="stat-label">Monthly Revenue</div>
          <div class="stat-value">$${stats.monthlyRevenue}</div>
          <div class="stat-sub" style="color:rgba(255,255,255,0.5)">This month</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Today's Bookings</div>
          <div class="stat-value">${stats.todayBookings}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Bookings</div>
          <div class="stat-value">${stats.totalBookings}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Users</div>
          <div class="stat-value">${stats.totalUsers}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Active Courts</div>
          <div class="stat-value">${stats.activeCourts}</div>
        </div>
      </div>
      <div class="table-wrap">
        <div class="table-header">
          <span class="table-title">Recent Bookings</span>
          <button class="btn btn-ghost" onclick="switchAdminTab('manage-bookings')">View All →</button>
        </div>
        <div style="overflow-x:auto">
        <table>
          <thead><tr>
            <th>Customer</th><th>Court</th><th>Date</th><th>Time</th><th>Amount</th><th>Status</th>
          </tr></thead>
          <tbody>${recent.map(b => `<tr>
            <td><strong>${b.userName}</strong><br><span style="color:var(--text-muted);font-size:12px">${b.userEmail}</span></td>
            <td>${b.courtName}</td>
            <td>${formatDate(b.date)}</td>
            <td>${formatTime(b.timeSlot)}</td>
            <td style="font-weight:700;color:var(--green)">$${b.price}</td>
            <td><span class="badge badge-${b.status}">${b.status}</span></td>
          </tr>`).join('')}</tbody>
        </table>
        </div>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load dashboard'); }
}

async function renderAdminBookings(el) {
  try {
    const bookings = await API.bookings.all();
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
        <h2 style="font-family:var(--font-display);font-size:28px;font-weight:800;color:var(--green)">All Bookings</h2>
        <div style="display:flex;gap:8px">
          <select class="form-select" style="width:auto" onchange="filterAdminBookings(this.value)" id="booking-filter">
            <option value="">All Status</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>
      <div class="table-wrap">
        <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Customer</th><th>Court</th><th>Date</th><th>Time</th><th>Price</th><th>Booked On</th><th>Status</th><th>Action</th></tr></thead>
          <tbody id="bookings-table-body">${renderBookingsRows(bookings)}</tbody>
        </table>
        </div>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load'); }
}

function renderBookingsRows(bookings) {
  if (!bookings.length) return `<tr><td colspan="8" style="text-align:center;padding:40px;color:var(--text-muted)">No bookings found</td></tr>`;
  return bookings.map(b => `<tr>
    <td><strong>${b.userName}</strong><br><span style="color:var(--text-muted);font-size:12px">${b.userEmail}</span></td>
    <td>${b.courtName}</td>
    <td>${formatDate(b.date)}</td>
    <td>${formatTime(b.timeSlot)}</td>
    <td style="font-weight:700">$${b.price}</td>
    <td style="color:var(--text-muted);font-size:12px">${formatDateTime(b.createdAt)}</td>
    <td><span class="badge badge-${b.status}">${b.status}</span></td>
    <td>
      ${b.status !== 'cancelled' ? `<button class="btn btn-ghost" style="font-size:12px;padding:6px 12px" onclick="adminCancelBooking('${b.id}')">Cancel</button>` : '—'}
    </td>
  </tr>`).join('');
}

let _adminBookingsAll = [];
async function filterAdminBookings(status) {
  const filtered = status ? _adminBookingsAll.filter(b => b.status === status) : _adminBookingsAll;
  document.getElementById('bookings-table-body').innerHTML = renderBookingsRows(filtered);
}

async function adminCancelBooking(id) {
  if (!confirm('Cancel this booking?')) return;
  await API.bookings.updateStatus(id, 'cancelled');
  loadAdminTab('manage-bookings');
}

async function renderAdminCourts(el) {
  try {
    const courts = await API.courts.all();
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
        <h2 style="font-family:var(--font-display);font-size:28px;font-weight:800;color:var(--green)">Courts</h2>
        <button class="btn btn-green" onclick="showAddCourtForm()">+ Add Court</button>
      </div>
      <div id="add-court-form" class="booking-panel hidden" style="margin-bottom:24px">
        <h3 style="font-family:var(--font-display);font-weight:700;color:var(--green);margin-bottom:20px">Add New Court</h3>
        <div id="court-form-alert"></div>
        <div class="profile-grid">
          <div class="form-group"><label class="form-label">Court Name</label><input class="form-input" id="c-name" placeholder="Court E" /></div>
          <div class="form-group"><label class="form-label">Type</label><select class="form-select" id="c-type"><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></div>
          <div class="form-group"><label class="form-label">Price per Hour ($)</label><input class="form-input" type="number" id="c-price" value="25" /></div>
        </div>
        <div class="form-group"><label class="form-label">Description</label><input class="form-input" id="c-desc" placeholder="Court description..." /></div>
        <div style="display:flex;gap:12px">
          <button class="btn btn-green" onclick="addCourt()">Add Court</button>
          <button class="btn btn-ghost" onclick="document.getElementById('add-court-form').classList.add('hidden')">Cancel</button>
        </div>
      </div>
      <div class="table-wrap">
        <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Price/hr</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${courts.map(c => `<tr>
            <td><strong>${c.name}</strong><br><span style="color:var(--text-muted);font-size:12px">${c.description}</span></td>
            <td>${c.type === 'indoor' ? '🏠 Indoor' : '🌤️ Outdoor'}</td>
            <td style="font-weight:700">$${c.pricePerHour}</td>
            <td><span class="badge badge-${c.status}">${c.status}</span></td>
            <td style="display:flex;gap:8px">
              <button class="btn btn-ghost" style="font-size:12px;padding:6px 12px"
                onclick="toggleCourtStatus('${c.id}','${c.status === 'active' ? 'inactive' : 'active'}')">
                ${c.status === 'active' ? 'Deactivate' : 'Activate'}
              </button>
              <button class="btn btn-red" style="font-size:12px;padding:6px 12px" onclick="deleteCourt('${c.id}')">Delete</button>
            </td>
          </tr>`).join('')}</tbody>
        </table>
        </div>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load courts'); }
}

function showAddCourtForm() { document.getElementById('add-court-form')?.classList.remove('hidden'); }

async function addCourt() {
  const data = {
    name: document.getElementById('c-name').value,
    type: document.getElementById('c-type').value,
    pricePerHour: parseFloat(document.getElementById('c-price').value),
    description: document.getElementById('c-desc').value,
  };
  const alertEl = document.getElementById('court-form-alert');
  if (!data.name) { alertEl.innerHTML = alert_html('Court name required'); return; }
  try {
    await API.courts.create(data);
    loadAdminTab('manage-courts');
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}

async function toggleCourtStatus(id, status) {
  await API.courts.update(id, { status });
  loadAdminTab('manage-courts');
}

async function deleteCourt(id) {
  if (!confirm('Delete this court? This cannot be undone.')) return;
  await API.courts.delete(id);
  loadAdminTab('manage-courts');
}

async function renderAdminUsers(el) {
  try {
    const users = await API.users.list();
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:28px;font-weight:800;color:var(--green);margin-bottom:24px">Users</h2>
      <div class="table-wrap">
        <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>${users.map(u => `<tr>
            <td><strong>${u.name}</strong></td>
            <td>${u.email}</td>
            <td>${u.phone || '—'}</td>
            <td><span class="badge badge-${u.role === 'admin' ? 'confirmed' : 'pending'}">${u.role}</span></td>
            <td style="color:var(--text-muted);font-size:12px">${formatDateTime(u.createdAt)}</td>
            <td>${u.role !== 'admin' ? `<button class="btn btn-red" style="font-size:12px;padding:6px 12px" onclick="deleteUser('${u.id}')">Delete</button>` : '—'}</td>
          </tr>`).join('')}</tbody>
        </table>
        </div>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load users'); }
}

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  await API.users.delete(id);
  loadAdminTab('manage-users');
}

async function renderAdminSettings(el) {
  try {
    const s = await API.settings.get();
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:28px;font-weight:800;color:var(--green);margin-bottom:24px">Site Settings</h2>
      <div class="booking-panel">
        <div id="settings-alert"></div>
        <div class="profile-grid">
          <div class="form-group"><label class="form-label">Site Name</label><input class="form-input" id="s-name" value="${s.siteName}" /></div>
          <div class="form-group"><label class="form-label">Contact Email</label><input class="form-input" type="email" id="s-email" value="${s.email}" /></div>
          <div class="form-group"><label class="form-label">Phone</label><input class="form-input" id="s-phone" value="${s.phone}" /></div>
          <div class="form-group"><label class="form-label">Address</label><input class="form-input" id="s-address" value="${s.address}" /></div>
          <div class="form-group"><label class="form-label">Opening Time</label><input class="form-input" type="time" id="s-open" value="${s.openTime}" /></div>
          <div class="form-group"><label class="form-label">Closing Time</label><input class="form-input" type="time" id="s-close" value="${s.closeTime}" /></div>
          <div class="form-group">
            <label class="form-label">Slot Duration (minutes)</label>
            <select class="form-select" id="s-duration">
              ${[30,60,90,120].map(d => `<option value="${d}" ${s.slotDuration == d ? 'selected' : ''}>${d} min</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Default Price/hr ($)</label><input class="form-input" type="number" id="s-price" value="${s.pricePerHour}" /></div>
          <div class="form-group"><label class="form-label">Max Advance Days</label><input class="form-input" type="number" id="s-maxdays" value="${s.maxAdvanceDays}" /></div>
          <div class="form-group"><label class="form-label">Cancellation Window (hrs)</label><input class="form-input" type="number" id="s-cancel" value="${s.cancellationHours}" /></div>
        </div>
        <button class="btn btn-green" onclick="saveSettings()">Save Settings</button>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load settings'); }
}

async function saveSettings() {
  const data = {
    siteName: document.getElementById('s-name').value,
    email: document.getElementById('s-email').value,
    phone: document.getElementById('s-phone').value,
    address: document.getElementById('s-address').value,
    openTime: document.getElementById('s-open').value,
    closeTime: document.getElementById('s-close').value,
    slotDuration: parseInt(document.getElementById('s-duration').value),
    pricePerHour: parseFloat(document.getElementById('s-price').value),
    maxAdvanceDays: parseInt(document.getElementById('s-maxdays').value),
    cancellationHours: parseInt(document.getElementById('s-cancel').value),
  };
  const alertEl = document.getElementById('settings-alert');
  try {
    await API.settings.update(data);
    State.settings = { ...State.settings, ...data };
    alertEl.innerHTML = alert_html('Settings saved successfully!', 'success');
    setTimeout(() => alertEl.innerHTML = '', 3000);
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}
