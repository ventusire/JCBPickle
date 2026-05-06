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
      <div style="color:var(--text-muted);font-family:var(--font-display);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;padding:0 14px;margin-bottom:8px">Admin Panel</div>
      ${[
        {id:'dashboard', icon:'📊', label:'Dashboard'},
        {id:'schedule', icon:'📋', label:'Schedule'},
        {id:'payments', icon:'💰', label:'Payments'},
        {id:'manage-bookings', icon:'📅', label:'Bookings'},
        {id:'manage-courts', icon:'🏸', label:'Courts'},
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

State.adminTab = 'dashboard';

function switchAdminTab(tab) {
  State.adminTab = tab;
  document.querySelectorAll('.sidebar-item').forEach(btn => {
    btn.classList.toggle('active', btn.textContent.trim().includes(
      {dashboard:'Dashboard',schedule:'Schedule',payments:'Payments','manage-bookings':'Bookings','manage-courts':'Courts','manage-users':'Users','site-settings':'Settings'}[tab] || ''
    ));
  });
  loadAdminTab(tab);
}

async function loadAdminTab(tab) {
  const el = document.getElementById('admin-content');
  if (!el) return;
  el.innerHTML = `<div class="empty-state"><div class="icon">⏳</div><p>Loading...</p></div>`;

  if (tab === 'dashboard') await renderAdminDashboard(el);
  else if (tab === 'schedule') await renderAdminSchedule(el);
  else if (tab === 'payments') await renderAdminPayments(el);
  else if (tab === 'manage-bookings') await renderAdminBookings(el);
  else if (tab === 'manage-courts') await renderAdminCourts(el);
  else if (tab === 'manage-users') await renderAdminUsers(el);
  else if (tab === 'site-settings') await renderAdminSettings(el);
}

async function renderAdminDashboard(el) {
  try {
    const [stats, bookings] = await Promise.all([API.bookings.stats(), API.bookings.all({ status: 'confirmed' })]);
    _dashboardBookings = bookings;
    const recent = bookings.slice(0, 8);
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--text);margin-bottom:24px">Dashboard</h2>

      <div class="dash-row dash-row-3">
        <div class="stat-card highlight">
          <div class="stat-label">Monthly Revenue</div>
          <div class="stat-value">₱${stats.monthlyRevenue.toLocaleString()}</div>
          <div class="stat-sub" style="color:rgba(255,255,255,0.5)">This month</div>
        </div>
        <div class="stat-card accent-green">
          <div class="stat-label">Monthly Collected</div>
          <div class="stat-value">₱${stats.monthlyPaid.toLocaleString()}</div>
          <div class="stat-sub">Paid this month</div>
        </div>
        <div class="stat-card accent-amber">
          <div class="stat-label">Monthly Pending</div>
          <div class="stat-value">₱${stats.monthlyUnpaid.toLocaleString()}</div>
          <div class="stat-sub">Unpaid this month</div>
        </div>
      </div>

      <div class="dash-row dash-row-2">
        <div class="stat-card accent-green">
          <div class="stat-label">Total Collected (All Time)</div>
          <div class="stat-value">₱${stats.totalPaid.toLocaleString()}</div>
        </div>
        <div class="stat-card accent-amber">
          <div class="stat-label">Total Pending (All Time)</div>
          <div class="stat-value">₱${stats.totalUnpaid.toLocaleString()}</div>
        </div>
      </div>

      <div class="dash-row dash-row-4">
        <div class="stat-card compact">
          <div class="stat-label">Today's Bookings</div>
          <div class="stat-value">${stats.todayBookings}</div>
        </div>
        <div class="stat-card compact">
          <div class="stat-label">Total Bookings</div>
          <div class="stat-value">${stats.totalBookings}</div>
        </div>
        <div class="stat-card compact">
          <div class="stat-label">Total Users</div>
          <div class="stat-value">${stats.totalUsers}</div>
        </div>
        <div class="stat-card compact">
          <div class="stat-label">Active Courts</div>
          <div class="stat-value">${stats.activeCourts}</div>
        </div>
      </div>
      <div class="table-wrap">
        <div class="table-header" style="flex-wrap:wrap;gap:8px">
          <span class="table-title">Recent Bookings</span>
          <div style="display:flex;gap:8px;align-items:center">
            <select class="form-select" style="width:auto;font-size:12px;padding:6px 10px" id="dash-payment-filter" onchange="filterDashboardBookings()">
              <option value="">All Payments</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
            <button class="btn btn-ghost" onclick="switchAdminTab('manage-bookings')">View All →</button>
          </div>
        </div>
        <div style="overflow-x:auto">
        <table>
          <thead><tr>
            <th>Customer</th><th>Court</th><th>Date</th><th>Time</th><th>Duration</th><th>Amount</th><th>Payment</th><th>Status</th>
          </tr></thead>
          <tbody id="dash-bookings-body">${renderDashboardRows(recent)}</tbody>
        </table>
        </div>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load dashboard'); }
}

let _dashboardBookings = [];

function renderDashboardRows(bookings) {
  if (!bookings.length) return `<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted)">No bookings found</td></tr>`;
  return bookings.map(b => {
    const paid = (b.paymentStatus || 'unpaid') === 'paid';
    const methodBadge = paid && b.paymentMethod ? `<span class="badge badge-${esc(b.paymentMethod)}" style="margin-left:4px">${esc(b.paymentMethod)}</span>` : '';
    return `<tr>
    <td><strong>${esc(b.userName)}</strong><br><span style="color:var(--text-muted);font-size:12px">${esc(b.userEmail)}</span></td>
    <td>${esc(b.courtName)}</td>
    <td>${formatDate(b.date)}</td>
    <td>${formatBookingTime(b)}</td>
    <td>${getBookingSlotCount(b)} hr${getBookingSlotCount(b) > 1 ? 's' : ''}</td>
    <td style="font-weight:600">₱${b.price}</td>
    <td>
      ${paid
        ? `<span class="badge badge-confirmed" style="cursor:pointer" onclick="togglePayment('${b.id}','paid','dashboard')">✓ Paid</span>${methodBadge}`
        : `<div id="pay-dash-${b.id}">
            <span class="badge badge-cancelled" style="cursor:pointer" onclick="showPayMethodSelect('${b.id}','dashboard')">Unpaid</span>
          </div>`}
    </td>
    <td><span class="badge badge-${esc(b.status)}">${esc(b.status)}</span></td>
  </tr>`}).join('');
}

function filterDashboardBookings() {
  const payment = document.getElementById('dash-payment-filter').value;
  let filtered = _dashboardBookings;
  if (payment) filtered = filtered.filter(b => (b.paymentStatus || 'unpaid') === payment);
  document.getElementById('dash-bookings-body').innerHTML = renderDashboardRows(filtered.slice(0, 8));
}

let scheduleDate = toDateStr(new Date());
let scheduleSelectedSlots = [];
let scheduleSelectedCourt = null;
let _scheduleCourts = [];
let _scheduleUsers = [];
let _scheduleBookings = [];

function changeScheduleDate(delta) {
  const d = new Date(scheduleDate + 'T12:00:00');
  d.setDate(d.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  scheduleDate = `${y}-${m}-${day}`;
  scheduleSelectedSlots = [];
  scheduleSelectedCourt = null;
  const el = document.getElementById('admin-content');
  if (el) renderAdminSchedule(el);
}

function goToToday() {
  const d = new Date();
  scheduleDate = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  scheduleSelectedSlots = [];
  scheduleSelectedCourt = null;
  const el = document.getElementById('admin-content');
  if (el) renderAdminSchedule(el);
}

function jumpScheduleDate(val) {
  if (!val) return;
  scheduleDate = val;
  scheduleSelectedSlots = [];
  scheduleSelectedCourt = null;
  const el = document.getElementById('admin-content');
  if (el) renderAdminSchedule(el);
}

function toggleScheduleSlot(courtId, slot) {
  if (scheduleSelectedCourt && scheduleSelectedCourt !== courtId) {
    scheduleSelectedSlots = [];
  }
  scheduleSelectedCourt = courtId;
  const idx = scheduleSelectedSlots.indexOf(slot);
  if (idx >= 0) {
    scheduleSelectedSlots.splice(idx, 1);
    if (scheduleSelectedSlots.length === 0) scheduleSelectedCourt = null;
  } else {
    scheduleSelectedSlots.push(slot);
    scheduleSelectedSlots.sort();
  }
  updateScheduleCells();
  updateScheduleBookingPanel();
}

function clearScheduleSelection() {
  scheduleSelectedSlots = [];
  scheduleSelectedCourt = null;
  updateScheduleCells();
  updateScheduleBookingPanel();
}

function updateScheduleCells() {
  document.querySelectorAll('.schedule-cell.available, .schedule-cell.selected').forEach(cell => {
    const cid = cell.dataset.courtId;
    const slot = cell.dataset.slot;
    if (!cid || !slot) return;
    const isSelected = scheduleSelectedCourt === cid && scheduleSelectedSlots.includes(slot);
    cell.classList.toggle('selected', isSelected);
    cell.classList.toggle('available', !isSelected);
  });
}

function updateScheduleBookingPanel() {
  const panel = document.getElementById('schedule-booking-panel');
  if (!panel) return;
  if (scheduleSelectedSlots.length === 0) {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  const court = _scheduleCourts.find(c => c.id === scheduleSelectedCourt);
  const courtName = court ? court.name : '';
  const price = court ? court.pricePerHour * scheduleSelectedSlots.length : 0;
  const slotsDisplay = scheduleSelectedSlots.map(s => formatTime(s)).join(', ');

  document.getElementById('sched-book-court').textContent = courtName;
  document.getElementById('sched-book-date').textContent = formatDate(scheduleDate);
  document.getElementById('sched-book-slots').textContent = `${slotsDisplay} (${scheduleSelectedSlots.length} hr${scheduleSelectedSlots.length > 1 ? 's' : ''})`;
  document.getElementById('sched-book-price').textContent = `₱${price}`;
}

async function submitScheduleBooking() {
  const userId = document.getElementById('sched-book-user').value;
  const notes = document.getElementById('sched-book-notes').value;
  const alertEl = document.getElementById('sched-book-alert');
  alertEl.innerHTML = '';

  if (!userId) { alertEl.innerHTML = alert_html('Please select a customer'); return; }
  if (scheduleSelectedSlots.length === 0) { alertEl.innerHTML = alert_html('No time slots selected'); return; }

  try {
    await API.bookings.create({
      courtId: scheduleSelectedCourt,
      date: scheduleDate,
      timeSlots: scheduleSelectedSlots,
      notes,
      userId
    });
    scheduleSelectedSlots = [];
    scheduleSelectedCourt = null;
    const el = document.getElementById('admin-content');
    if (el) renderAdminSchedule(el);
  } catch(e) {
    alertEl.innerHTML = alert_html(e.message);
  }
}

async function renderAdminSchedule(el) {
  try {
    const [courts, bookings, users] = await Promise.all([
      API.courts.all(),
      API.bookings.all({ date: scheduleDate }),
      API.users.list()
    ]);
    _scheduleCourts = courts;
    _scheduleUsers = users.filter(u => u.role !== 'admin');
    const activeCourts = courts.filter(c => c.status === 'active');
    const confirmedBookings = bookings.filter(b => b.status === 'confirmed');
    _scheduleBookings = confirmedBookings;

    const settings = State.settings || {};
    const slotDur = settings.slotDuration || 60;
    const [openH, openM] = (settings.openTime || '06:00').split(':').map(Number);
    const [closeH, closeM] = (settings.closeTime || '22:00').split(':').map(Number);
    let openMin = openH * 60 + openM;
    let closeMin = closeH * 60 + closeM;
    if (closeMin <= openMin) closeMin = 24 * 60;

    const slots = [];
    for (let m = openMin; m + slotDur <= closeMin; m += slotDur) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      slots.push(`${hh}:${mm}`);
    }

    const bookingMap = {};
    confirmedBookings.forEach(b => {
      const slotList = (b.timeSlots && b.timeSlots.length) ? b.timeSlots : (b.timeSlot ? [b.timeSlot] : []);
      slotList.forEach(s => {
        const key = `${b.courtId}_${s}`;
        bookingMap[key] = b;
      });
    });

    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--text);margin-bottom:24px">Court Schedule</h2>
      <div class="schedule-date-nav">
        <button class="btn btn-ghost" style="height:40px" onclick="changeScheduleDate(-1)">← Prev</button>
        <div class="schedule-date-display" style="text-align:center">
          <input type="date" class="form-input" value="${scheduleDate}" onchange="jumpScheduleDate(this.value)" style="text-align:center;font-weight:700;font-size:16px;max-width:220px;height:40px" />
          <div><button class="btn btn-green" style="font-size:11px;padding:4px 14px;margin-top:6px" onclick="goToToday()">Today</button></div>
        </div>
        <button class="btn btn-ghost" style="height:40px" onclick="changeScheduleDate(1)">Next →</button>
      </div>
      <div class="schedule-legend">
        <span class="schedule-legend-item"><span class="schedule-legend-dot available"></span> Available</span>
        <span class="schedule-legend-item"><span class="schedule-legend-dot unpaid"></span> Unpaid</span>
        <span class="schedule-legend-item"><span class="schedule-legend-dot paid"></span> Paid</span>
        <span class="schedule-legend-item"><span class="schedule-legend-dot selected"></span> Selected</span>
      </div>
      <div id="schedule-detail-panel" class="booking-panel hidden" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
          <h3 style="font-family:var(--font-display);font-weight:700;color:var(--text);margin:0">Booking Details</h3>
          <button class="btn btn-ghost" style="font-size:12px;padding:6px 12px" onclick="closeScheduleDetail()">✕ Close</button>
        </div>
        <div id="schedule-detail-content"></div>
      </div>
      <div id="schedule-booking-panel" class="booking-panel hidden" style="margin-bottom:20px">
        <h3 style="font-family:var(--font-display);font-weight:700;color:var(--text);margin-bottom:16px">Add Booking</h3>
        <div id="sched-book-alert"></div>
        <div class="profile-grid" style="margin-bottom:16px">
          <div class="form-group">
            <label class="form-label">Court</label>
            <div id="sched-book-court" style="font-weight:700;padding:8px 0">—</div>
          </div>
          <div class="form-group">
            <label class="form-label">Date</label>
            <div id="sched-book-date" style="font-weight:700;padding:8px 0">—</div>
          </div>
          <div class="form-group">
            <label class="form-label">Time Slots</label>
            <div id="sched-book-slots" style="font-weight:700;padding:8px 0">—</div>
          </div>
          <div class="form-group">
            <label class="form-label">Total Price</label>
            <div id="sched-book-price" style="font-weight:700;color:var(--green);padding:8px 0">—</div>
          </div>
        </div>
        <div class="profile-grid" style="margin-bottom:16px">
          <div class="form-group">
            <label class="form-label">Customer</label>
            <select class="form-select" id="sched-book-user">
              <option value="">Select a customer...</option>
              ${_scheduleUsers.map(u => `<option value="${u.id}">${u.name} (${u.email})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Notes (optional)</label>
            <input class="form-input" id="sched-book-notes" placeholder="Booking notes..." />
          </div>
        </div>
        <div style="display:flex;gap:12px">
          <button class="btn btn-green" onclick="submitScheduleBooking()">Confirm Booking</button>
          <button class="btn btn-ghost" onclick="clearScheduleSelection()">Cancel</button>
        </div>
      </div>
      <div style="font-size:13px;color:var(--text-muted);margin-bottom:12px">Click available slots to select them, then fill in the booking form above.</div>
      <div class="schedule-wrap">
        <div class="schedule-grid" style="grid-template-columns: 90px repeat(${activeCourts.length}, 1fr);">
          <div class="schedule-header schedule-corner">Time</div>
          ${activeCourts.map(c => `<div class="schedule-header">${c.name}</div>`).join('')}
          ${slots.map(slot => {
            const timeLabel = formatTime(slot);
            return `<div class="schedule-time-label">${timeLabel}</div>` +
              activeCourts.map(c => {
                const key = `${c.id}_${slot}`;
                const b = bookingMap[key];
                if (b) {
                  const paid = (b.paymentStatus || 'unpaid') === 'paid';
                  return `<div class="schedule-cell booked ${paid ? 'paid' : 'unpaid'}" title="${esc(b.userName)} — ${formatBookingTime(b)} — ₱${b.price} — ${paid ? '✓ Paid' : '✗ Unpaid'}${b.notes ? '\nNotes: ' + esc(b.notes) : ''}" onclick="showScheduleBookingDetail('${b.id}')">
                    <div class="schedule-cell-name">${esc(b.userName)}</div>
                    <div class="schedule-cell-payment ${paid ? 'paid' : ''}">${paid ? '✓ Paid' : 'Unpaid'}</div>
                  </div>`;
                }
                const isSelected = scheduleSelectedCourt === c.id && scheduleSelectedSlots.includes(slot);
                return `<div class="schedule-cell ${isSelected ? 'selected' : 'available'}" data-court-id="${c.id}" data-slot="${slot}" onclick="toggleScheduleSlot('${c.id}','${slot}')"></div>`;
              }).join('');
          }).join('')}
        </div>
      </div>
      ${confirmedBookings.length === 0 && scheduleSelectedSlots.length === 0 ? `<div style="text-align:center;padding:24px;color:var(--text-muted)">No bookings for this date</div>` : ''}
    `;
  } catch(e) { el.innerHTML = alert_html('Failed to load schedule'); }
}

async function renderAdminBookings(el) {
  try {
    const bookings = await API.bookings.all();
    _adminBookingsAll = bookings;
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px">
        <h2 style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--text)">All Bookings</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <select class="form-select" style="width:auto" onchange="filterAdminBookings()" id="booking-filter">
            <option value="">All Status</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select class="form-select" style="width:auto" onchange="filterAdminBookings()" id="payment-filter">
            <option value="">All Payments</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
          </select>
        </div>
      </div>
      <div class="table-wrap">
        <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Customer</th><th>Court</th><th>Date</th><th>Time</th><th>Duration</th><th>Price</th><th>Payment</th><th>Notes</th><th>Booked On</th><th>Status</th><th>Action</th></tr></thead>
          <tbody id="bookings-table-body">${renderBookingsRows(bookings)}</tbody>
        </table>
        </div>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load'); }
}

function renderBookingsRows(bookings) {
  if (!bookings.length) return `<tr><td colspan="11" style="text-align:center;padding:40px;color:var(--text-muted)">No bookings found</td></tr>`;
  return bookings.map(b => {
    const paid = (b.paymentStatus || 'unpaid') === 'paid';
    const methodBadge = paid && b.paymentMethod ? `<span class="badge badge-${esc(b.paymentMethod)}" style="margin-left:4px">${esc(b.paymentMethod)}</span>` : '';
    return `<tr>
    <td><strong>${esc(b.userName)}</strong><br><span style="color:var(--text-muted);font-size:12px">${esc(b.userEmail)}</span></td>
    <td>${esc(b.courtName)}</td>
    <td>${formatDate(b.date)}</td>
    <td>${formatBookingTime(b)}</td>
    <td>${getBookingSlotCount(b)} hr${getBookingSlotCount(b) > 1 ? 's' : ''}</td>
    <td style="font-weight:700">₱${b.price}</td>
    <td>
      ${paid
        ? `<span class="badge badge-confirmed" style="cursor:pointer" onclick="togglePayment('${b.id}','paid','bookings')">✓ Paid</span>${methodBadge}`
        : `<div id="pay-book-${b.id}">
            <span class="badge badge-cancelled" style="cursor:pointer" onclick="showPayMethodSelect('${b.id}','bookings')">Unpaid</span>
          </div>`}
    </td>
    <td style="color:var(--text-muted);font-size:12px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(b.notes || '')}">${esc(b.notes) || '—'}</td>
    <td style="color:var(--text-muted);font-size:12px">${formatDateTime(b.createdAt)}</td>
    <td><span class="badge badge-${esc(b.status)}">${esc(b.status)}</span></td>
    <td>
      ${b.status !== 'cancelled' ? `<button class="btn btn-ghost" style="font-size:12px;padding:6px 12px" onclick="adminCancelBooking('${b.id}')">Cancel</button>` : '—'}
    </td>
  </tr>`}).join('');
}

let _adminBookingsAll = [];
function filterAdminBookings() {
  const status = document.getElementById('booking-filter').value;
  const payment = document.getElementById('payment-filter').value;
  let filtered = _adminBookingsAll;
  if (status) filtered = filtered.filter(b => b.status === status);
  if (payment) filtered = filtered.filter(b => (b.paymentStatus || 'unpaid') === payment);
  document.getElementById('bookings-table-body').innerHTML = renderBookingsRows(filtered);
}

async function adminCancelBooking(id) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await API.bookings.updateStatus(id, 'cancelled');
    loadAdminTab('manage-bookings');
  } catch(e) { alert(e.message); }
}

async function togglePayment(id, current, source, method) {
  const newStatus = current === 'paid' ? 'unpaid' : 'paid';
  try {
    await API.bookings.updatePayment(id, newStatus, newStatus === 'paid' ? (method || null) : null);
    if (source === 'dashboard') loadAdminTab('dashboard');
    else if (source === 'bookings') loadAdminTab('manage-bookings');
    else if (source === 'payments') loadAdminTab('payments');
    else if (source === 'schedule') { const el = document.getElementById('admin-content'); if (el) renderAdminSchedule(el); }
  } catch(e) { alert(e.message); }
}

const _payMethodByBooking = {};

async function renderAdminCourts(el) {
  try {
    const courts = await API.courts.all();
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
        <h2 style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--text)">Courts</h2>
        <button class="btn btn-green" onclick="showAddCourtForm()">+ Add Court</button>
      </div>
      <div id="add-court-form" class="booking-panel hidden" style="margin-bottom:24px">
        <h3 style="font-family:var(--font-display);font-weight:700;color:var(--text);margin-bottom:16px">Add New Court</h3>
        <div id="court-form-alert"></div>
        <div class="profile-grid">
          <div class="form-group"><label class="form-label">Court Name</label><input class="form-input" id="c-name" placeholder="Court E" /></div>
          <div class="form-group"><label class="form-label">Type</label><select class="form-select" id="c-type"><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></div>
          <div class="form-group"><label class="form-label">Price per Hour (₱)</label><input class="form-input" type="number" id="c-price" value="250" /></div>
        </div>
        <div class="form-group"><label class="form-label">Description</label><input class="form-input" id="c-desc" placeholder="Court description..." /></div>
        <div style="display:flex;gap:12px">
          <button class="btn btn-green" onclick="addCourt()">Add Court</button>
          <button class="btn btn-ghost" onclick="document.getElementById('add-court-form').classList.add('hidden')">Cancel</button>
        </div>
      </div>
      <div id="edit-court-form" class="booking-panel hidden" style="margin-bottom:24px">
        <h3 style="font-family:var(--font-display);font-weight:700;color:var(--text);margin-bottom:16px">Edit Court</h3>
        <div id="edit-court-alert"></div>
        <input type="hidden" id="ec-id" />
        <div class="profile-grid">
          <div class="form-group"><label class="form-label">Court Name</label><input class="form-input" id="ec-name" /></div>
          <div class="form-group"><label class="form-label">Type</label><select class="form-select" id="ec-type"><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></div>
          <div class="form-group"><label class="form-label">Price per Hour (₱)</label><input class="form-input" type="number" id="ec-price" /></div>
        </div>
        <div class="form-group"><label class="form-label">Description</label><input class="form-input" id="ec-desc" /></div>
        <div style="display:flex;gap:12px">
          <button class="btn btn-green" onclick="saveEditCourt()">Save Changes</button>
          <button class="btn btn-ghost" onclick="document.getElementById('edit-court-form').classList.add('hidden')">Cancel</button>
        </div>
      </div>
      <div class="table-wrap">
        <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Price/hr (₱)</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${courts.map(c => `<tr>
            <td><strong>${esc(c.name)}</strong><br><span style="color:var(--text-muted);font-size:12px">${esc(c.description)}</span></td>
            <td>${c.type === 'indoor' ? '🏠 Indoor' : '🌤️ Outdoor'}</td>
            <td style="font-weight:700">₱${c.pricePerHour}</td>
            <td><span class="badge badge-${c.status}">${c.status}</span></td>
            <td>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn btn-ghost" style="font-size:12px;padding:6px 12px"
                  onclick="showEditCourt('${c.id}')">Edit</button>
                <button class="btn btn-ghost" style="font-size:12px;padding:6px 12px"
                  onclick="toggleCourtStatus('${c.id}','${c.status === 'active' ? 'inactive' : 'active'}')">
                  ${c.status === 'active' ? 'Deactivate' : 'Activate'}
                </button>
                <button class="btn btn-red" style="font-size:12px;padding:6px 12px" onclick="deleteCourt('${c.id}')">Delete</button>
              </div>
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
    name: document.getElementById('c-name').value.trim(),
    type: document.getElementById('c-type').value,
    pricePerHour: parseFloat(document.getElementById('c-price').value),
    description: document.getElementById('c-desc').value.trim(),
  };
  const alertEl = document.getElementById('court-form-alert');
  if (!data.name) { alertEl.innerHTML = alert_html('Court name required'); return; }
  if (data.name.length > 100) { alertEl.innerHTML = alert_html('Court name is too long (max 100 characters)'); return; }
  if (isNaN(data.pricePerHour) || data.pricePerHour <= 0) { alertEl.innerHTML = alert_html('Price must be a positive number'); return; }
  try {
    await API.courts.create(data);
    loadAdminTab('manage-courts');
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}

async function showEditCourt(id) {
  try {
    const court = await API.courts.get(id);
    document.getElementById('ec-id').value = court.id;
    document.getElementById('ec-name').value = court.name;
    document.getElementById('ec-desc').value = court.description || '';
    document.getElementById('ec-type').value = court.type;
    document.getElementById('ec-price').value = court.pricePerHour;
    document.getElementById('edit-court-alert').innerHTML = '';
    document.getElementById('edit-court-form').classList.remove('hidden');
    document.getElementById('edit-court-form').scrollIntoView({ behavior: 'smooth' });
  } catch(e) { alert('Failed to load court details'); }
}

async function saveEditCourt() {
  const id = document.getElementById('ec-id').value;
  const data = {
    name: document.getElementById('ec-name').value.trim(),
    description: document.getElementById('ec-desc').value.trim(),
    type: document.getElementById('ec-type').value,
    pricePerHour: parseFloat(document.getElementById('ec-price').value),
  };
  const alertEl = document.getElementById('edit-court-alert');
  if (!data.name) { alertEl.innerHTML = alert_html('Court name required'); return; }
  if (data.name.length > 100) { alertEl.innerHTML = alert_html('Court name is too long (max 100 characters)'); return; }
  if (isNaN(data.pricePerHour) || data.pricePerHour <= 0) { alertEl.innerHTML = alert_html('Price must be a positive number'); return; }
  try {
    await API.courts.update(id, data);
    alertEl.innerHTML = alert_html('Court updated!', 'success');
    setTimeout(() => loadAdminTab('manage-courts'), 1000);
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}

async function toggleCourtStatus(id, status) {
  try {
    await API.courts.update(id, { status });
    loadAdminTab('manage-courts');
  } catch(e) { alert(e.message); }
}

async function deleteCourt(id) {
  if (!confirm('Delete this court? This cannot be undone.')) return;
  try {
    await API.courts.delete(id);
    loadAdminTab('manage-courts');
  } catch(e) { alert(e.message); }
}

async function renderAdminUsers(el) {
  try {
    const users = await API.users.list();
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--text);margin-bottom:24px">Users</h2>
      <div class="table-wrap">
        <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>${users.map(u => `<tr>
            <td><strong>${esc(u.name)}</strong></td>
            <td>${esc(u.email)}</td>
            <td>${esc(u.phone) || '—'}</td>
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
  try {
    await API.users.delete(id);
    loadAdminTab('manage-users');
  } catch(e) { alert(e.message); }
}

async function renderAdminSettings(el) {
  try {
    const s = await API.settings.get();
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--text);margin-bottom:24px">Site Settings</h2>
      <div class="booking-panel">
        <div id="settings-alert"></div>
        <div class="profile-grid">
          <div class="form-group"><label class="form-label">Site Name</label><input class="form-input" id="s-name" value="${esc(s.siteName)}" /></div>
          <div class="form-group"><label class="form-label">Contact Email</label><input class="form-input" type="email" id="s-email" value="${esc(s.email)}" /></div>
          <div class="form-group"><label class="form-label">Phone</label><input class="form-input" id="s-phone" value="${esc(s.phone)}" /></div>
          <div class="form-group"><label class="form-label">Address</label><input class="form-input" id="s-address" value="${esc(s.address)}" /></div>
          <div class="form-group"><label class="form-label">Opening Time</label><input class="form-input" type="time" id="s-open" value="${s.openTime}" /></div>
          <div class="form-group"><label class="form-label">Closing Time</label><input class="form-input" type="time" id="s-close" value="${s.closeTime}" /></div>
          <div class="form-group">
            <label class="form-label">Slot Duration (minutes)</label>
            <select class="form-select" id="s-duration">
              ${[30,60,90,120].map(d => `<option value="${d}" ${s.slotDuration == d ? 'selected' : ''}>${d} min</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Default Price/hr (₱)</label><input class="form-input" type="number" id="s-price" value="${s.pricePerHour}" /></div>
          <div class="form-group"><label class="form-label">Max Advance Days</label><input class="form-input" type="number" id="s-maxdays" value="${s.maxAdvanceDays}" /></div>
          <div class="form-group"><label class="form-label">Cancellation Window (hrs)</label><input class="form-input" type="number" id="s-cancel" value="${s.cancellationHours}" /></div>
        </div>
        <button class="btn btn-green" onclick="saveSettings()">Save Settings</button>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load settings'); }
}

async function saveSettings() {
  const data = {
    siteName: document.getElementById('s-name').value.trim(),
    email: document.getElementById('s-email').value.trim(),
    phone: document.getElementById('s-phone').value.trim(),
    address: document.getElementById('s-address').value.trim(),
    openTime: document.getElementById('s-open').value,
    closeTime: document.getElementById('s-close').value,
    slotDuration: parseInt(document.getElementById('s-duration').value),
    pricePerHour: parseFloat(document.getElementById('s-price').value),
    maxAdvanceDays: parseInt(document.getElementById('s-maxdays').value),
    cancellationHours: parseInt(document.getElementById('s-cancel').value),
  };
  const alertEl = document.getElementById('settings-alert');
  if (!data.siteName) { alertEl.innerHTML = alert_html('Site name is required'); return; }
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { alertEl.innerHTML = alert_html('Invalid email format'); return; }
  if (!data.openTime || !data.closeTime) { alertEl.innerHTML = alert_html('Operating hours are required'); return; }
  if (isNaN(data.pricePerHour) || data.pricePerHour <= 0) { alertEl.innerHTML = alert_html('Price must be a positive number'); return; }
  if (isNaN(data.maxAdvanceDays) || data.maxAdvanceDays < 1) { alertEl.innerHTML = alert_html('Max advance days must be at least 1'); return; }
  if (isNaN(data.cancellationHours) || data.cancellationHours < 0) { alertEl.innerHTML = alert_html('Cancellation hours cannot be negative'); return; }
  try {
    await API.settings.update(data);
    State.settings = { ...State.settings, ...data };
    alertEl.innerHTML = alert_html('Settings saved successfully!', 'success');
    setTimeout(() => alertEl.innerHTML = '', 3000);
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}

function showScheduleBookingDetail(bookingId) {
  const b = _scheduleBookings.find(x => x.id === bookingId);
  if (!b) return;
  const panel = document.getElementById('schedule-detail-panel');
  const content = document.getElementById('schedule-detail-content');
  if (!panel || !content) return;

  clearScheduleSelection();
  _payMethodByBooking[b.id] = 'cash';

  const paid = (b.paymentStatus || 'unpaid') === 'paid';
  content.innerHTML = `
    <div id="sched-detail-alert"></div>
    <div class="profile-grid" style="margin-bottom:16px">
      <div class="form-group">
        <label class="form-label">Customer</label>
        <div style="font-weight:700;padding:8px 0">${esc(b.userName)}</div>
        <div style="font-size:12px;color:var(--text-muted)">${esc(b.userEmail)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">Court</label>
        <div style="font-weight:700;padding:8px 0">${esc(b.courtName)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">Date</label>
        <div style="font-weight:700;padding:8px 0">${formatDate(b.date)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">Time</label>
        <div style="font-weight:700;padding:8px 0">${formatBookingTime(b)}</div>
      </div>
      <div class="form-group">
        <label class="form-label">Amount</label>
        <div style="font-weight:700;padding:8px 0">₱${b.price}</div>
      </div>
      <div class="form-group">
        <label class="form-label">Payment</label>
        <div style="padding:8px 0">
          <span class="badge badge-${paid ? 'confirmed' : 'cancelled'}">${paid ? '✓ Paid' : 'Unpaid'}</span>
          ${paid && b.paymentMethod ? `<span class="badge badge-${b.paymentMethod}" style="margin-left:4px">${b.paymentMethod}</span>` : ''}
        </div>
      </div>
    </div>
    ${b.notes ? `<div style="margin-bottom:16px;font-size:13px;color:var(--text-muted)"><strong>Notes:</strong> ${esc(b.notes)}</div>` : ''}
    ${!paid ? `
      <div style="margin-bottom:16px">
        <label class="form-label">Payment Method</label>
        <div class="pay-method-group" id="sched-pay-method">
          <button class="pay-method-btn active" onclick="selectPayMethod(this,'cash','${b.id}')">💵 Cash</button>
          <button class="pay-method-btn" onclick="selectPayMethod(this,'card','${b.id}')">💳 Card</button>
          <button class="pay-method-btn" onclick="selectPayMethod(this,'qr','${b.id}')">📱 QR</button>
        </div>
      </div>` : ''}
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      ${paid
        ? `<button class="btn btn-ghost" onclick="togglePayment('${b.id}','paid','schedule')">Mark as Unpaid</button>`
        : `<button class="btn btn-green" onclick="togglePayment('${b.id}','unpaid','schedule',_payMethodByBooking['${b.id}'] || 'cash')">Mark as Paid</button>`}
      <button class="btn btn-red" onclick="cancelScheduleBooking('${b.id}')">Cancel Booking</button>
    </div>`;

  panel.classList.remove('hidden');
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeScheduleDetail() {
  const panel = document.getElementById('schedule-detail-panel');
  if (panel) panel.classList.add('hidden');
}

async function cancelScheduleBooking(id) {
  if (!confirm('Cancel this booking? This action cannot be undone.')) return;
  const alertEl = document.getElementById('sched-detail-alert');
  try {
    await API.bookings.updateStatus(id, 'cancelled');
    if (alertEl) alertEl.innerHTML = alert_html('Booking cancelled.', 'success');
    setTimeout(() => {
      const el = document.getElementById('admin-content');
      if (el) renderAdminSchedule(el);
    }, 800);
  } catch(e) {
    if (alertEl) alertEl.innerHTML = alert_html(e.message);
  }
}

function selectPayMethod(btn, method, bookingId) {
  if (bookingId) _payMethodByBooking[bookingId] = method;
  btn.closest('.pay-method-group').querySelectorAll('.pay-method-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function showPayMethodSelect(bookingId, source) {
  const prefix = source === 'dashboard' ? 'pay-dash-' : source === 'bookings' ? 'pay-book-' : 'pay-pmt-';
  const el = document.getElementById(prefix + bookingId);
  if (!el) return;
  _payMethodByBooking[bookingId] = 'cash';
  el.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:6px">
      <div class="pay-method-group">
        <button class="pay-method-btn active" onclick="selectPayMethod(this,'cash','${bookingId}')">💵 Cash</button>
        <button class="pay-method-btn" onclick="selectPayMethod(this,'card','${bookingId}')">💳 Card</button>
        <button class="pay-method-btn" onclick="selectPayMethod(this,'qr','${bookingId}')">📱 QR</button>
      </div>
      <button class="btn btn-green" style="font-size:11px;padding:4px 10px" onclick="togglePayment('${bookingId}','unpaid','${source}',_payMethodByBooking['${bookingId}'])">Confirm Paid</button>
    </div>`;
}

// ── Payments Tab ──
let _paymentsBookings = [];

async function renderAdminPayments(el) {
  try {
    const [stats, bookings] = await Promise.all([API.bookings.stats(), API.bookings.all()]);
    const confirmed = bookings.filter(b => b.status === 'confirmed');
    _paymentsBookings = confirmed;

    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--text);margin-bottom:24px">Payment Summary</h2>

      <div class="dash-row dash-row-4">
        <div class="stat-card accent-green">
          <div class="stat-label">Total Collected</div>
          <div class="stat-value">₱${stats.totalPaid.toLocaleString()}</div>
          <div class="stat-sub">All time</div>
        </div>
        <div class="stat-card accent-amber">
          <div class="stat-label">Total Pending</div>
          <div class="stat-value">₱${stats.totalUnpaid.toLocaleString()}</div>
          <div class="stat-sub">All time</div>
        </div>
        <div class="stat-card accent-green">
          <div class="stat-label">Monthly Collected</div>
          <div class="stat-value">₱${stats.monthlyPaid.toLocaleString()}</div>
          <div class="stat-sub">This month</div>
        </div>
        <div class="stat-card accent-amber">
          <div class="stat-label">Monthly Pending</div>
          <div class="stat-value">₱${stats.monthlyUnpaid.toLocaleString()}</div>
          <div class="stat-sub">This month</div>
        </div>
      </div>

      <div class="dash-row dash-row-3">
        <div class="stat-card">
          <div class="stat-label">💵 Cash</div>
          <div class="stat-value" style="color:var(--lime)">₱${stats.paidByCash.toLocaleString()}</div>
          <div class="stat-sub">Monthly: ₱${stats.monthlyByCash.toLocaleString()}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">💳 Card</div>
          <div class="stat-value" style="color:#60a5fa">₱${stats.paidByCard.toLocaleString()}</div>
          <div class="stat-sub">Monthly: ₱${stats.monthlyByCard.toLocaleString()}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">📱 QR</div>
          <div class="stat-value" style="color:#c084fc">₱${stats.paidByQr.toLocaleString()}</div>
          <div class="stat-sub">Monthly: ₱${stats.monthlyByQr.toLocaleString()}</div>
        </div>
      </div>

      <div class="table-wrap">
        <div class="table-header" style="flex-wrap:wrap;gap:8px">
          <span class="table-title">All Payments</span>
          <div style="display:flex;gap:8px;align-items:center">
            <select class="form-select" style="width:auto;font-size:12px;padding:6px 10px" id="pmt-status-filter" onchange="filterPayments()">
              <option value="">All Status</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
            <select class="form-select" style="width:auto;font-size:12px;padding:6px 10px" id="pmt-method-filter" onchange="filterPayments()">
              <option value="">All Methods</option>
              <option value="cash">💵 Cash</option>
              <option value="card">💳 Card</option>
              <option value="qr">📱 QR</option>
            </select>
          </div>
        </div>
        <div style="overflow-x:auto">
        <table>
          <thead><tr>
            <th>Customer</th><th>Court</th><th>Date</th><th>Amount</th><th>Status</th><th>Method</th><th>Paid At</th><th>Action</th>
          </tr></thead>
          <tbody id="pmt-table-body">${renderPaymentRows(confirmed)}</tbody>
        </table>
        </div>
      </div>`;
  } catch(e) { el.innerHTML = alert_html('Failed to load payments'); }
}

function renderPaymentRows(bookings) {
  if (!bookings.length) return `<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted)">No bookings found</td></tr>`;
  return bookings.map(b => {
    const paid = (b.paymentStatus || 'unpaid') === 'paid';
    const methodBadge = paid && b.paymentMethod ? `<span class="badge badge-${esc(b.paymentMethod)}">${esc(b.paymentMethod)}</span>` : '<span style="color:var(--text-muted)">—</span>';
    return `<tr>
      <td><strong>${esc(b.userName)}</strong><br><span style="color:var(--text-muted);font-size:12px">${esc(b.userEmail)}</span></td>
      <td>${esc(b.courtName)}</td>
      <td>${formatDate(b.date)}</td>
      <td style="font-weight:700">₱${b.price}</td>
      <td>
        ${paid
          ? `<span class="badge badge-confirmed" style="cursor:pointer" onclick="togglePayment('${b.id}','paid','payments')">✓ Paid</span>`
          : `<div id="pay-pmt-${b.id}">
              <span class="badge badge-cancelled" style="cursor:pointer" onclick="showPayMethodSelect('${b.id}','payments')">Unpaid</span>
            </div>`}
      </td>
      <td>${methodBadge}</td>
      <td style="color:var(--text-muted);font-size:12px">${paid && b.paidAt ? formatDateTime(b.paidAt) : '—'}</td>
      <td>
        ${paid
          ? `<button class="btn btn-ghost" style="font-size:12px;padding:6px 12px" onclick="togglePayment('${b.id}','paid','payments')">Mark Unpaid</button>`
          : '—'}
      </td>
    </tr>`}).join('');
}

function filterPayments() {
  const status = document.getElementById('pmt-status-filter').value;
  const method = document.getElementById('pmt-method-filter').value;
  let filtered = _paymentsBookings;
  if (status) filtered = filtered.filter(b => (b.paymentStatus || 'unpaid') === status);
  if (method) filtered = filtered.filter(b => b.paymentMethod === method);
  document.getElementById('pmt-table-body').innerHTML = renderPaymentRows(filtered);
}
