// ── Public Pages ──

// HOME PAGE
function renderHomePage() {
  const s = State.settings;
  return `
  ${renderNavbar()}
  <div class="hero">
    <div class="container">
      <div class="hero-tag">⚡ Affordable Courts Available</div>
      <h1>Book Your <span class="accent">Pickleball</span><br>Court Instantly</h1>
      <p>Skip the phone calls. Reserve any court in under 60 seconds and get back to what matters — your game.</p>
      <div class="hero-cta">
        <button class="btn-primary" onclick="navigate('book')"><img src="/img/pickle-icon.svg" alt="" style="width:20px;height:20px" /> Book a Court</button>
        <button class="btn-outline" onclick="navigate('courts')">View Courts</button>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><div class="num" id="home-court-count">—</div><div class="label">Active Courts</div></div>
        <div class="hero-stat"><div class="num">${s.openTime || '6AM'} – ${s.closeTime || '10PM'}</div><div class="label">Daily Hours</div></div>
        <div class="hero-stat"><div class="num">₱${s.pricePerHour || 250}</div><div class="label">Starting/hr</div></div>
      </div>
    </div>
  </div>

  <section class="section">
    <div class="container">
      <div class="section-header">
        <div class="section-tag">Our Facilities</div>
        <h2 class="section-title">Affordable Courts</h2>
      </div>
      <div id="home-courts-grid" class="courts-grid">
        <div class="empty-state"><div class="icon">⏳</div><p>Loading courts...</p></div>
      </div>
    </div>
  </section>

  <section class="section section-dark">
    <div class="container">
      <div class="section-header text-center" style="margin-bottom:40px">
        <div class="section-tag">Why JCB Pickle</div>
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
          <div class="feature-card" style="background:rgba(255,255,255,0.03);border-color:rgba(255,255,255,0.06)">
            <div class="feature-icon">${f.icon}</div>
            <div class="feature-title" style="color:var(--lime)">${f.title}</div>
            <div class="feature-desc" style="color:rgba(255,255,255,0.5)">${f.desc}</div>
          </div>`).join('')}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container text-center">
      <h2 class="section-title" style="margin-bottom:16px">Ready to Play?</h2>
      <p style="color:var(--text-muted);margin-bottom:28px;font-size:15px">Join hundreds of players booking their courts online.</p>
      <button class="btn-primary" onclick="${State.user ? "navigate('book')" : "openAuthModal('register')"}">
        <img src="/img/pickle-icon.svg" alt="" style="width:20px;height:20px" /> Get Started Today
      </button>
    </div>
  </section>

  ${renderFooter()}`;
}

async function loadHomeCourts() {
  try {
    const courts = await API.courts.list();
    const countEl = document.getElementById('home-court-count');
    if (countEl) countEl.textContent = courts.length;
    const el = document.getElementById('home-courts-grid');
    if (!el) return;
    el.innerHTML = courts.map(c => renderCourtCard(c)).join('');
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
    : `<div class="empty-state"><div class="icon"><img src="/img/pickle-icon.svg" alt="" style="width:56px;height:56px" /></div><p>No courts found</p></div>`;
}

function renderCourtCard(c) {
  return `
  <div class="court-card fade-in" onclick="navigate('book', {courtId:'${c.id}'})">
    <div class="court-img ${c.type}">
      <span style="position:relative;z-index:1">${c.type === 'indoor' ? '🏠' : '🌤️'}</span>
      <div class="court-badge">${c.type.toUpperCase()}</div>
    </div>
    <div class="court-body">
      <div class="court-name">${esc(c.name)}</div>
      <div class="court-desc">${esc(c.description)}</div>
      <div class="court-footer">
        <div class="court-price">₱${c.pricePerHour}<span>/hr</span></div>
        <button class="btn-book">Book Now →</button>
      </div>
    </div>
  </div>`;
}

// BOOK PAGE
let bookState = { courtId: null, date: null, selectedSlots: [], courts: [], viewYear: null, viewMonth: null, slots: [] };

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

        <!-- Step 3: Time Slots (multi-select) -->
        <div class="booking-panel" style="margin-bottom:24px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <h2 style="margin-bottom:0">3. Select Time Slots</h2>
            <div id="slot-actions" style="display:flex;gap:8px"></div>
          </div>
          <p style="color:var(--text-muted);font-size:13px;margin-bottom:16px">Click to select one or more slots. Select all available slots to book the whole day.</p>
          <div id="slots-wrap">
            <div class="slot-loading">← Select a date first</div>
          </div>
          <div id="slots-selected-info" style="margin-top:12px"></div>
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
        <div class="court-price">₱${c.pricePerHour}<span>/hr</span></div>
      </div>
    </div>`;
  }).join('');
}

function selectCourt(id) {
  bookState.courtId = id;
  bookState.selectedSlots = [];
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
  bookState.selectedSlots = [];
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
    bookState.slots = slots;
    renderSlotsGrid();
    renderSlotActions();
  } catch(e) {
    el.innerHTML = `<div class="slot-loading">Failed to load slots</div>`;
  }
}

function renderSlotsGrid() {
  const el = document.getElementById('slots-wrap');
  if (!el || !bookState.slots.length) return;
  el.innerHTML = `<div class="slots-grid">${bookState.slots.map(s => {
    let cls = 'slot';
    if (!s.available) cls += ' booked';
    else if (bookState.selectedSlots.includes(s.time)) cls += ' selected';
    return `<div class="${cls}" ${s.available ? `onclick="toggleSlot('${s.time}')"` : ''}>${s.display}</div>`;
  }).join('')}</div>`;
  renderSelectedInfo();
}

function renderSlotActions() {
  const el = document.getElementById('slot-actions');
  if (!el) return;
  const availableCount = bookState.slots.filter(s => s.available).length;
  if (availableCount === 0) { el.innerHTML = ''; return; }
  const allSelected = bookState.selectedSlots.length === availableCount;
  el.innerHTML = `
    <button class="btn btn-ghost" style="font-size:12px;padding:6px 14px" onclick="selectAllSlots()">
      ${allSelected ? '✓ Whole Day' : '📅 Book Whole Day'}
    </button>
    ${bookState.selectedSlots.length > 0 ? `<button class="btn btn-ghost" style="font-size:12px;padding:6px 14px" onclick="clearSlots()">Clear</button>` : ''}`;
}

function toggleSlot(time) {
  const idx = bookState.selectedSlots.indexOf(time);
  if (idx === -1) {
    bookState.selectedSlots.push(time);
    bookState.selectedSlots.sort();
  } else {
    bookState.selectedSlots.splice(idx, 1);
  }
  renderSlotsGrid();
  renderSlotActions();
  updateSummary();
}

function selectAllSlots() {
  const available = bookState.slots.filter(s => s.available).map(s => s.time);
  if (bookState.selectedSlots.length === available.length) {
    bookState.selectedSlots = [];
  } else {
    bookState.selectedSlots = [...available];
  }
  renderSlotsGrid();
  renderSlotActions();
  updateSummary();
}

function clearSlots() {
  bookState.selectedSlots = [];
  renderSlotsGrid();
  renderSlotActions();
  updateSummary();
}

function renderSelectedInfo() {
  const el = document.getElementById('slots-selected-info');
  if (!el) return;
  const count = bookState.selectedSlots.length;
  if (count === 0) { el.innerHTML = ''; return; }
  const available = bookState.slots.filter(s => s.available).length;
  const isWholeDay = count === available;
  el.innerHTML = `<div style="font-size:13px;color:var(--green);font-weight:600">
    ✓ ${count} slot${count > 1 ? 's' : ''} selected (${count} hr${count > 1 ? 's' : ''})${isWholeDay ? ' — Whole Day' : ''}
  </div>`;
}

function updateSummary() {
  const court = bookState.courts.find(c => c.id === bookState.courtId);
  const count = bookState.selectedSlots.length;

  document.getElementById('sum-court').textContent = court ? court.name : '—';
  document.getElementById('sum-date').textContent = bookState.date ? formatDate(bookState.date) : '—';

  if (count > 0 && bookState.slots.length) {
    const sorted = [...bookState.selectedSlots].sort();
    const slotDuration = State.settings.slotDuration || 60;
    const groups = getSlotGroups(sorted, slotDuration);
    const timeText = groups.map(g => {
      const firstSlot = bookState.slots.find(s => s.time === g[0]);
      const lastTime = g[g.length - 1];
      const [lh, lm] = lastTime.split(':').map(Number);
      const endMin = lh * 60 + lm + slotDuration;
      const endDisplay = new Date(2000, 0, 1, Math.floor(endMin / 60), endMin % 60)
        .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      return `${firstSlot.display} – ${endDisplay}`;
    }).join(', ');
    const durLabel = count === 1 ? '1 hr' : `${count} hrs`;
    document.getElementById('sum-time').innerHTML = `${timeText}<br><span style="font-size:12px;opacity:0.7">(${durLabel})</span>`;
  } else {
    document.getElementById('sum-time').textContent = '—';
  }

  const totalPrice = court ? court.pricePerHour * count : 0;
  document.getElementById('sum-price').textContent = count > 0 && court ? `₱${totalPrice}` : '—';

  const btn = document.getElementById('confirm-btn');
  if (btn) btn.disabled = !(bookState.courtId && bookState.date && count > 0);
}

function getSlotGroups(sortedSlots, slotDuration) {
  if (!sortedSlots.length) return [];
  const groups = [[sortedSlots[0]]];
  for (let i = 1; i < sortedSlots.length; i++) {
    const prev = sortedSlots[i - 1];
    const curr = sortedSlots[i];
    const [ph, pm] = prev.split(':').map(Number);
    const [ch, cm] = curr.split(':').map(Number);
    if ((ch * 60 + cm) - (ph * 60 + pm) === slotDuration) {
      groups[groups.length - 1].push(curr);
    } else {
      groups.push([curr]);
    }
  }
  return groups;
}

async function confirmBooking() {
  if (!State.user) { openAuthModal(); return; }
  const btn = document.getElementById('confirm-btn');
  const alertEl = document.getElementById('booking-alert');
  btn.innerHTML = '<span class="spinner"></span>'; btn.disabled = true;
  try {
    const notes = document.getElementById('booking-notes')?.value || '';
    await API.bookings.create({
      courtId: bookState.courtId,
      date: bookState.date,
      timeSlots: [...bookState.selectedSlots].sort(),
      notes
    });
    alertEl.innerHTML = alert_html('🎉 Booking confirmed! See you on the court.', 'success');
    bookState.date = null; bookState.selectedSlots = [];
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
          <div class="icon"><img src="/img/pickle-icon.svg" alt="" style="width:56px;height:56px" /></div>
          <p>No bookings yet. <a href="#" onclick="navigate('book')" style="color:var(--green);font-weight:600">Book a court</a></p>
        </div>`;
      return;
    }
    el.innerHTML = `<div class="bookings-list fade-in">${bookings.map(b => `
      <div class="booking-item">
        <div>
          <div class="booking-court">${esc(b.courtName)}</div>
          <div class="booking-meta">
            <span class="booking-meta-item"><span class="meta-icon">📅</span>${formatDate(b.date)}</span>
            <span class="booking-meta-item"><span class="meta-icon">🕐</span>${formatBookingTime(b)}</span>
            <span class="booking-meta-item"><span class="meta-icon">💵</span>₱${b.price}${getBookingSlotCount(b) > 1 ? ` (${getBookingSlotCount(b)} hrs)` : '/hr'}</span>
          </div>
          ${b.notes ? `<div style="margin-top:8px;font-size:13px;color:var(--text-muted)">📝 ${esc(b.notes)}</div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
          <span class="badge badge-${b.status}">${b.status}</span>
          <span class="badge badge-${(b.paymentStatus || 'unpaid') === 'paid' ? 'confirmed' : 'cancelled'}">${(b.paymentStatus || 'unpaid') === 'paid' ? '✓ Paid' : 'Unpaid'}</span>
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

function getBookingSlotCount(b) {
  if (b.timeSlots && b.timeSlots.length) return b.timeSlots.length;
  return b.duration || 1;
}

function formatBookingTime(b) {
  if (b.timeSlots && b.timeSlots.length) {
    const slotDur = State.settings.slotDuration || 60;
    const sorted = [...b.timeSlots].sort();
    const groups = [];
    let groupStart = sorted[0];
    let groupEnd = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      const [ph, pm] = groupEnd.split(':').map(Number);
      const expectedNext = `${String(Math.floor((ph * 60 + pm + slotDur) / 60)).padStart(2, '0')}:${String((pm + slotDur) % 60).padStart(2, '0')}`;
      if (sorted[i] === expectedNext) {
        groupEnd = sorted[i];
      } else {
        groups.push({ start: groupStart, end: groupEnd });
        groupStart = sorted[i];
        groupEnd = sorted[i];
      }
    }
    groups.push({ start: groupStart, end: groupEnd });

    const formatRange = (g) => {
      const startStr = formatTime(g.start);
      const [eh, em] = g.end.split(':').map(Number);
      const endMin = eh * 60 + em + slotDur;
      const endStr = new Date(2000, 0, 1, Math.floor(endMin / 60), endMin % 60)
        .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      return g.start === g.end ? startStr : `${startStr} – ${endStr}`;
    };

    const count = sorted.length;
    const rangeStr = groups.map(formatRange).join(', ');
    return count === 1 ? rangeStr : `${rangeStr} (${count} hrs)`;
  }
  const start = formatTime(b.timeSlot);
  const dur = b.duration || 1;
  if (dur === 1) return start;
  return `${start} (${dur} hrs)`;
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
        <div class="profile-avatar">${esc(u.name[0].toUpperCase())}</div>
        <div>
          <div style="font-family:var(--font-display);font-size:24px;font-weight:800;color:var(--green)">${esc(u.name)}</div>
          <div style="color:var(--text-muted)">${esc(u.email)}</div>
          ${u.role === 'admin' ? `<span class="badge badge-confirmed" style="margin-top:4px">Admin</span>` : ''}
        </div>
      </div>

      <div class="booking-panel" style="margin-bottom:24px">
        <h2>Update Profile</h2>
        <div id="profile-alert"></div>
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input class="form-input" type="text" id="pf-name" value="${esc(u.name)}" />
        </div>
        <div class="form-group">
          <label class="form-label">Phone</label>
          <input class="form-input" type="tel" id="pf-phone" value="${esc(u.phone || '')}" placeholder="+1 (555) 000-0000" />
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
  const name = document.getElementById('pf-name').value.trim();
  const phone = document.getElementById('pf-phone').value.trim();
  const alertEl = document.getElementById('profile-alert');
  if (!name) { alertEl.innerHTML = alert_html('Name is required'); return; }
  if (name.length > 100) { alertEl.innerHTML = alert_html('Name is too long (max 100 characters)'); return; }
  try {
    const res = await API.users.updateProfile({ name, phone });
    if (res.user) State.user = res.user;
    alertEl.innerHTML = alert_html('Profile updated!', 'success');
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}

async function savePassword() {
  const current = document.getElementById('pw-current').value;
  const pw = document.getElementById('pw-new').value;
  const confirm = document.getElementById('pw-confirm').value;
  const alertEl = document.getElementById('pw-alert');
  if (!current) { alertEl.innerHTML = alert_html('Please enter your current password'); return; }
  if (!pw) { alertEl.innerHTML = alert_html('Please enter a new password'); return; }
  if (pw !== confirm) { alertEl.innerHTML = alert_html('Passwords do not match'); return; }
  if (pw.length < 6) { alertEl.innerHTML = alert_html('Minimum 6 characters'); return; }
  if (pw.length > 128) { alertEl.innerHTML = alert_html('Password is too long'); return; }
  try {
    await API.users.updatePassword({ currentPassword: current, newPassword: pw });
    alertEl.innerHTML = alert_html('Password updated!', 'success');
    ['pw-current','pw-new','pw-confirm'].forEach(id => document.getElementById(id).value = '');
  } catch(e) { alertEl.innerHTML = alert_html(e.message); }
}
