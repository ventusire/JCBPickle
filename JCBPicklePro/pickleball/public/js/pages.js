// ── Public Pages ──

// HOME PAGE
function renderHomePage() {
  const s = State.settings;
  return `
  ${renderNavbar()}
  <div class="hero">
    <div class="container">
      <div class="hero-tag">⚡ Premium Courts Available</div>
      <h1>Book Your <span class="accent">Pickleball</span><br>Court Instantly</h1>
      <p>Skip the phone calls. Reserve any court in under 60 seconds and get back to what matters — your game.</p>
      <div class="hero-cta">
        <button class="btn-primary" onclick="navigate('book')">🏓 Book a Court</button>
        <button class="btn-outline" onclick="navigate('courts')">View Courts</button>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><div class="num">4</div><div class="label">Active Courts</div></div>
        <div class="hero-stat"><div class="num">${s.openTime || '6AM'} – ${s.closeTime || '10PM'}</div><div class="label">Daily Hours</div></div>
        <div class="hero-stat"><div class="num">$${s.pricePerHour || 25}</div><div class="label">Starting/hr</div></div>
      </div>
    </div>
  </div>

  <section class="section">
    <div class="container">
      <div class="section-header">
        <div class="section-tag">Our Facilities</div>
        <h2 class="section-title">World-Class Courts</h2>
      </div>
      <div id="home-courts-grid" class="courts-grid">
        <div class="empty-state"><div class="icon">⏳</div><p>Loading courts...</p></div>
      </div>
    </div>
  </section>

  <section class="section" style="background:var(--green)">
    <div class="container">
      <div class="section-header text-center" style="margin-bottom:48px">
        <div class="section-tag">Why PicklePro</div>
        <h2 class="section-title" style="color:white">Everything You Need</h2>
      </div>
      <div class="features-grid">
        ${[
          {icon:'⚡',title:'Instant Booking',desc:'Reserve your court in seconds. No waiting, no phone calls needed.'},
          {icon:'📱',title:'Mobile Friendly',desc:'Book from anywhere on any device, anytime of day.'},
          {icon:'🔄',title:'Easy Cancellation',desc:'Plans change. Cancel up to 24 hours before with no hassle.'},
          {icon:'🏆',title:'Pro-Grade Courts',desc:'Maintained to tournament standards for the best playing experience.'},
          {icon:'💳',title:'Transparent Pricing',desc:'No hidden fees. See exactly what you pay before confirming.'},
          {icon:'📅',title:'Advance Booking',desc:`Book up to ${s.maxAdvanceDays || 14} days in advance to secure your favorite time.`},
        ].map(f => `
          <div class="feature-card" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1)">
            <div class="feature-icon">${f.icon}</div>
            <div class="feature-title" style="color:var(--lime)">${f.title}</div>
            <div class="feature-desc" style="color:rgba(255,255,255,0.6)">${f.desc}</div>
          </div>`).join('')}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container text-center">
      <h2 class="section-title" style="margin-bottom:16px">Ready to Play?</h2>
      <p style="color:var(--text-muted);margin-bottom:32px;font-size:17px">Join hundreds of players booking their courts online.</p>
      <button class="btn-primary" onclick="${State.user ? "navigate('book')" : "openAuthModal('register')"}">
        🏓 Get Started Today
      </button>
    </div>
  </section>

  ${renderFooter()}`;
}

async function loadHomeCourts() {
  try {
    const courts = await API.courts.list();
    const el = document.getElementById('home-courts-grid');
    if (!el) return;
    el.innerHTML = courts.slice(0, 4).map(c => renderCourtCard(c)).join('');
  } catch(e) {}
}

// COURTS PAGE
function renderCourtsPage() {
  return `
  ${renderNavbar()}
  <div class="page-header">
    <div class="container">
      <h1>Our Courts</h1>
      <p>Choose from our selection of indoor and outdoor courts</p>
    </div>
  </div>
  <section class="section">
    <div class="container">
      <div id="courts-filter" style="display:flex;gap:12px;margin-bottom:32px;flex-wrap:wrap">
        <button class="btn btn-green" onclick="filterCourts('all')" id="filter-all">All Courts</button>
        <button class="btn btn-ghost" onclick="filterCourts('indoor')" id="filter-indoor">🏠 Indoor</button>
        <button class="btn btn-ghost" onclick="filterCourts('outdoor')" id="filter-outdoor">🌤️ Outdoor</button>
      </div>
      <div id="courts-grid" class="courts-grid">
        <div class="empty-state"><div class="icon">⏳</div><p>Loading courts...</p></div>
      </div>
    </div>
  </section>
  ${renderFooter()}`;
}

let _allCourts = [];
async function loadCourts() {
  try {
    _allCourts = await API.courts.list();
    renderCourtsGrid(_allCourts);
  } catch(e) {}
}

function filterCourts(type) {
  ['all','indoor','outdoor'].forEach(t => {
    const btn = document.getElementById('filter-' + t);
    if (btn) btn.className = t === type ? 'btn btn-green' : 'btn btn-ghost';
  });
  const filtered = type === 'all' ? _allCourts : _allCourts.filter(c => c.type === type);
  renderCourtsGrid(filtered);
}

function renderCourtsGrid(courts) {
  const el = document.getElementById('courts-grid');
  if (!el) return;
  el.innerHTML = courts.length
    ? courts.map(c => renderCourtCard(c)).join('')
    : `<div class="empty-state"><div class="icon">🏓</div><p>No courts found</p></div>`;
}

function renderCourtCard(c) {
  return `
  <div class="court-card fade-in" onclick="navigate('book', {courtId:'${c.id}'})">
    <div class="court-img ${c.type}">
      <span style="position:relative;z-index:1">${c.type === 'indoor' ? '🏠' : '🌤️'}</span>
      <div class="court-badge">${c.type.toUpperCase()}</div>
    </div>
    <div class="court-body">
      <div class="court-name">${c.name}</div>
      <div class="court-desc">${c.description}</div>
      <div class="court-footer">
        <div class="court-price">$${c.pricePerHour}<span>/hr</span></div>
        <button class="btn-book">Book Now →</button>
      </div>
    </div>
  </div>`;
}

// BOOK PAGE
let bookState = { courtId: null, date: null, timeSlot: null, courts: [], viewYear: null, viewMonth: null };

function renderBookPage(params = {}) {
  if (params.courtId) bookState.courtId = params.courtId;
  return `
  ${renderNavbar()}
  <div class="page-header">
    <div class="container">
      <h1>Book a Court</h1>
      <p>Select a court, date, and time to make your reservation</p>
    </div>
  </div>
  <div class="container">
    <div class="booking-layout">
      <div>
        <!-- Step 1: Court -->
        <div class="booking-panel" style="margin-bottom:24px">
          <h2>1. Select Court</h2>
          <div id="court-select-grid" class="courts-grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">
            <div class="empty-state"><div class="icon">⏳</div><p>Loading...</p></div>
          </div>
        </div>

        <!-- Step 2: Date -->
        <div class="booking-panel" style="margin-bottom:24px">
          <h2>2. Select Date</h2>
          <div id="calendar-wrap"></div>
        </div>

        <!-- Step 3: Time -->
        <div class="booking-panel" style="margin-bottom:24px">
          <h2>3. Select Time Slot</h2>
          <div id="slots-wrap">
            <div class="slot-loading">← Select a date first</div>
          </div>
        </div>

        <!-- Notes -->
        <div class="booking-panel">
          <h2>4. Add Notes (Optional)</h2>
          <textarea class="form-textarea" id="booking-notes" placeholder="Any special requirements or notes..."></textarea>
        </div>
      </div>

      <!-- Summary -->
      <div>
        <div class="booking-summary">
          <h3>📋 Booking Summary</h3>
          <div id="summary-content">
            <div class="summary-row"><span class="summary-label">Court</span><span class="summary-val" id="sum-court">—</span></div>
            <div class="summary-row"><span class="summary-label">Date</span><span class="summary-val" id="sum-date">—</span></div>
            <div class="summary-row"><span class="summary-label">Time</span><span class="summary-val" id="sum-time">—</span></div>
            <div class="summary-row summary-total" style="margin-top:12px">
              <span class="summary-label">Total</span><span class="summary-val" id="sum-price">—</span>
            </div>
          </div>
          <div id="booking-alert" style="margin-top:16px"></div>
          <button class="btn btn-lime btn-full" style="margin-top:20px" onclick="confirmBooking()" id="confirm-btn" disabled>
            Confirm Booking
          </button>
          <p style="color:rgba(255,255,255,0.5);font-size:12px;text-align:center;margin-top:12px">
            Free cancellation up to ${State.settings.cancellationHours || 24}h before
          </p>
        </div>
      </div>
    </div>
  </div>
  ${renderFooter()}`;
}

async function loadBookPage(params = {}) {
  try {
    bookState.courts = await API.courts.list();
    const today = new Date();
    bookState.viewYear = today.getFullYear();
    bookState.viewMonth = today.getMonth();
    renderCourtSelectGrid();
    renderBookCalendar();
    if (params.courtId) {
      bookState.courtId = params.courtId;
      renderCourtSelectGrid();
    }
    updateSummary();
  } catch(e) {}
}

function renderCourtSelectGrid() {
  const el = document.getElementById('court-select-grid');
  if (!el) return;
  el.innerHTML = bookState.courts.map(c => {
    const sel = bookState.courtId === c.id;
    return `
    <div class="court-card ${sel ? 'selected' : ''}" onclick="selectCourt('${c.id}')"
      style="${sel ? 'border-color:var(--lime);box-shadow:0 0 0 2px var(--lime)' : ''}">
      <div class="court-img ${c.type}" style="height:120px">
        <span style="position:relative;z-index:1">${c.type === 'indoor' ? '🏠' : '🌤️'}</span>
      </div>
      <div class="court-body">
        <div class="court-name" style="font-size:16px">${c.name}</div>
        <div class="court-price">$${c.pricePerHour}<span>/hr</span></div>
      </div>
    </div>`;
  }).join('');
}

function selectCourt(id) {
  bookState.courtId = id;
  bookState.timeSlot = null;
  renderCourtSelectGrid();
  if (bookState.date) loadSlots();
  updateSummary();
}

function renderBookCalendar() {
  const el = document.getElementById('calendar-wrap');
  if (!el) return;
  const today = new Date();
  const year = bookState.viewYear || today.getFullYear();
  const month = bookState.viewMonth !== null ? bookState.viewMonth : today.getMonth();
  const todayStr = toDateStr(today);
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + (State.settings.maxAdvanceDays || 14));
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month).toLocaleString('default', { month: 'long', year: 'numeric' });

  let cells = '<div class="date-grid">';
  ['Su','Mo','Tu','We','Th','Fr','Sa'].forEach(d => cells += `<div class="date-label">${d}</div>`);
  for (let i = 0; i < firstDay; i++) cells += `<div class="date-cell empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isPast = dateStr < todayStr;
    const isFuture = dateStr > toDateStr(maxDate);
    const isToday = dateStr === todayStr;
    const isSelected = dateStr === bookState.date;
    let cls = 'date-cell';
    if (isPast || isFuture) cls += ' past';
    if (isToday) cls += ' today';
    if (isSelected) cls += ' selected';
    const clickable = !isPast && !isFuture;
    cells += `<div class="${cls}" ${clickable ? `onclick="selectDate('${dateStr}')"` : ''}>${d}</div>`;
  }
  cells += '</div>';

  const prevM = new Date(year, month - 1);
  const nextM = new Date(year, month + 1);
  el.innerHTML = `
    <div class="month-nav">
      <button onclick="changeMonth(${prevM.getFullYear()}, ${prevM.getMonth()})">‹</button>
      <span class="month-title">${monthName}</span>
      <button onclick="changeMonth(${nextM.getFullYear()}, ${nextM.getMonth()})">›</button>
    </div>
    ${cells}`;
}

function changeMonth(y, m) {
  bookState.viewYear = y;
  bookState.viewMonth = m;
  renderBookCalendar();
}

function selectDate(dateStr) {
  bookState.date = dateStr;
  bookState.timeSlot = null;
  renderBookCalendar();
  updateSummary();
  if (bookState.courtId) loadSlots();
  else document.getElementById('slots-wrap').innerHTML = `<div class="slot-loading">← Select a court first</div>`;
}

async function loadSlots() {
  const el = document.getElementById('slots-wrap');
  if (!el) return;
  el.innerHTML = `<div class="slot-loading">⏳ Loading available slots...</div>`;
  try {
    const slots = await API.courts.availability(bookState.courtId, bookState.date);
    el.innerHTML = `<div class="slots-grid">${slots.map(s => {
      let cls = 'slot';
      if (!s.available) cls += ' booked';
      if (s.time === bookState.timeSlot) cls += ' selected';
      return `<div class="${cls}" ${s.available ? `onclick="selectSlot('${s.time}','${s.display}')"` : ''}>${s.display}</div>`;
    }).join('')}</div>`;
  } catch(e) {
    el.innerHTML = `<div class="slot-loading">Failed to load slots</div>`;
  }
}

function selectSlot(time, display) {
  bookState.timeSlot = time;
  bookState.timeDisplay = display;
  document.querySelectorAll('.slot').forEach(el => el.classList.remove('selected'));
  event.target.classList.add('selected');
  updateSummary();
}

function updateSummary() {
  const court = bookState.courts.find(c => c.id === bookState.courtId);
  document.getElementById('sum-court').textContent = court ? court.name : '—';
  document.getElementById('sum-date').textContent = bookState.date ? formatDate(bookState.date) : '—';
  document.getElementById('sum-time').textContent = bookState.timeSlot ? bookState.timeDisplay : '—';
  document.getElementById('sum-price').textContent = court ? `$${court.pricePerHour}` : '—';
  const btn = document.getElementById('confirm-btn');
  if (btn) btn.disabled = !(bookState.courtId && bookState.date && bookState.timeSlot);
}

async function confirmBooking() {
  if (!State.user) { openAuthModal(); return; }
  const btn = document.getElementById('confirm-btn');
  const alertEl = document.getElementById('booking-alert');
  btn.innerHTML = '<span class="spinner"></span>'; btn.disabled = true;
  try {
    const notes = document.getElementById('booking-notes')?.value || '';
    await API.bookings.create({ courtId: bookState.courtId, date: bookState.date, timeSlot: bookState.timeSlot, notes });
    alertEl.innerHTML = alert_html('🎉 Booking confirmed! See you on the court.', 'success');
    bookState.date = null; bookState.timeSlot = null;
    setTimeout(() => navigate('my-bookings'), 2000);
  } catch(e) {
    alertEl.innerHTML = alert_html(e.message);
    btn.innerHTML = 'Confirm Booking'; btn.disabled = false;
  }
}

// MY BOOKINGS PAGE
function renderMyBookingsPage() {
  return `
  ${renderNavbar()}
  <div class="page-header">
    <div class="container">
      <h1>My Bookings</h1>
      <p>View and manage your court reservations</p>
    </div>
  </div>
  <section class="section">
    <div class="container">
      <div id="bookings-list">
        <div class="empty-state"><div class="icon">⏳</div><p>Loading bookings...</p></div>
      </div>
    </div>
  </section>
  ${renderFooter()}`;
}

async function loadMyBookings() {
  const el = document.getElementById('bookings-list');
  if (!el) return;
  try {
    const bookings = await API.bookings.my();
    if (!bookings.length) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="icon">🏓</div>
          <p>No bookings yet. <a href="#" onclick="navigate('book')" style="color:var(--green);font-weight:600">Book a court</a></p>
        </div>`;
      return;
    }
    el.innerHTML = `<div class="bookings-list fade-in">${bookings.map(b => `
      <div class="booking-item">
        <div>
          <div class="booking-court">${b.courtName}</div>
          <div class="booking-meta">
            <span class="booking-meta-item"><span class="meta-icon">📅</span>${formatDate(b.date)}</span>
            <span class="booking-meta-item"><span class="meta-icon">🕐</span>${formatTime(b.timeSlot)}</span>
            <span class="booking-meta-item"><span class="meta-icon">💵</span>$${b.price}/hr</span>
          </div>
          ${b.notes ? `<div style="margin-top:8px;font-size:13px;color:var(--text-muted)">📝 ${b.notes}</div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:12px">
          <span class="badge badge-${b.status}">${b.status}</span>
          ${b.status === 'confirmed' ? `
            <button class="btn btn-ghost" style="font-size:12px;padding:8px 14px" onclick="cancelBooking('${b.id}')">
              Cancel
            </button>` : ''}
        </div>
      </div>`).join('')}</div>`;
  } catch(e) {
    el.innerHTML = alert_html('Failed to load bookings');
  }
}

async function cancelBooking(id) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await API.bookings.cancel(id);
    loadMyBookings();
  } catch(e) {
    alert(e.message);
  }
}

// PROFILE PAGE
function renderProfilePage() {
  const u = State.user;
  return `
  ${renderNavbar()}
  <div class="page-header">
    <div class="container">
      <h1>My Profile</h1>
      <p>Manage your account settings</p>
    </div>
  </div>
  <section class="section">
    <div class="container" style="max-width:700px">
      <div class="profile-header">
        <div class="profile-avatar">${u.name[0].toUpperCase()}</div>
        <div>
          <div style="font-family:var(--font-display);font-size:24px;font-weight:800;color:var(--green)">${u.name}</div>
          <div style="color:var(--text-muted)">${u.email}</div>
          ${u.role === 'admin' ? `<span class="badge badge-confirmed" style="margin-top:4px">Admin</span>` : ''}
        </div>
      </div>

      <div class="booking-panel" style="margin-bottom:24px">
        <h2>Update Profile</h2>
        <div id="profile-alert"></div>
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input class="form-input" type="text" id="pf-name" value="${u.name}" />
        </div>
        <div class="form-group">
          <label class="form-label">Phone</label>
          <input class="form-input" type="tel" id="pf-phone" value="" placeholder="+1 (555) 000-0000" />
        </div>
        <button class="btn btn-green" onclick="saveProfile()">Save Changes</button>
      </div>

      <div class="booking-panel">
        <h2>Change Password</h2>
        <div id="pw-alert"></div>
        <div class="form-group">
          <label class="form-label">Current Password</label>
          <input class="form-input" type="password" id="pw-current" />
        </div>
        <div class="profile-grid">
          <div class="form-group">
            <label class="form-label">New Password</label>
            <input class="form-input" type="password" id="pw-new" />
          </div>
          <div class="form-group">
            <label class="form-label">Confirm New</label>
            <input class="form-input" type="password" id="pw-confirm" />
          </div>
        </div>
        <button class="btn btn-green" onclick="savePassword()">Update Password</button>
      </div>
    </div>
  </section>
  ${renderFooter()}`;
}

async function saveProfile() {
  const name = document.getElementById('pf-name').value;
  const phone = document.getElementById('pf-phone').value;
  const alertEl = document.getElementById('profile-alert');
  try {
    await API.users.updateProfile({ name, phone });
    alertEl.innerHTML = alert_html('Profile updated!', 'success');
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}

async function savePassword() {
  const current = document.getElementById('pw-current').value;
  const pw = document.getElementById('pw-new').value;
  const confirm = document.getElementById('pw-confirm').value;
  const alertEl = document.getElementById('pw-alert');
  if (pw !== confirm) { alertEl.innerHTML = alert_html('Passwords do not match'); return; }
  if (pw.length < 6) { alertEl.innerHTML = alert_html('Minimum 6 characters'); return; }
  try {
    await API.users.updatePassword({ currentPassword: current, newPassword: pw });
    alertEl.innerHTML = alert_html('Password updated!', 'success');
    ['pw-current','pw-new','pw-confirm'].forEach(id => document.getElementById(id).value = '');
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}
