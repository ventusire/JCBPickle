// ── Reusable Components ──

function renderNavbar() {
  const user = State.user;
  return `
  <nav class="navbar">
    <div class="navbar-inner">
      <a class="navbar-brand" href="#" onclick="navigate('home')">
        <span class="emoji">🏓</span>
        <span>Pickle<span>Pro</span></span>
      </a>
      <div class="navbar-links">
        <button class="nav-link" onclick="navigate('courts')">Courts</button>
        <button class="nav-link" onclick="navigate('book')">Book Now</button>
        ${user ? `
          <button class="nav-link" onclick="navigate('my-bookings')">My Bookings</button>
          ${user.role === 'admin' ? `<button class="nav-link" onclick="navigate('admin')">Admin</button>` : ''}
          <div class="nav-user">
            <div class="avatar">${user.name[0].toUpperCase()}</div>
            <button class="nav-link" onclick="navigate('profile')">${user.name.split(' ')[0]}</button>
            <button class="nav-link" onclick="handleLogout()">Logout</button>
          </div>
        ` : `<button class="nav-btn" onclick="openAuthModal()">Sign In</button>`}
      </div>
    </div>
  </nav>`;
}

function renderFooter() {
  const s = State.settings;
  return `
  <footer>
    <div class="container">
      <div class="footer-inner">
        <div>
          <div class="footer-brand">🏓 Pickle<span>Pro</span></div>
          <p class="footer-desc">Premium pickleball court booking. Reserve your court in seconds and focus on your game.</p>
        </div>
        <div>
          <div class="footer-title">Quick Links</div>
          <ul class="footer-links">
            <li><a onclick="navigate('home')">Home</a></li>
            <li><a onclick="navigate('courts')">View Courts</a></li>
            <li><a onclick="navigate('book')">Book a Court</a></li>
            <li><a onclick="navigate('my-bookings')">My Bookings</a></li>
          </ul>
        </div>
        <div>
          <div class="footer-title">Contact</div>
          <ul class="footer-links">
            <li><a>📍 ${s.address || '123 Sports Drive'}</a></li>
            <li><a>📞 ${s.phone || '+1 (555) 123-4567'}</a></li>
            <li><a>✉️ ${s.email || 'info@picklepro.com'}</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} ${s.siteName || 'PicklePro Courts'}. All rights reserved.</span>
        <span>Built with 🏓 and passion</span>
      </div>
    </div>
  </footer>`;
}

function renderAuthModal() {
  return `
  <div id="auth-modal" class="modal-overlay hidden">
    <div class="modal">
      <button class="modal-close" onclick="closeAuthModal()">✕</button>
      <div style="text-align:center;font-size:36px;margin-bottom:12px">🏓</div>
      <div class="modal-tabs">
        <button class="modal-tab active" id="tab-login" onclick="switchAuthTab('login')">Sign In</button>
        <button class="modal-tab" id="tab-register" onclick="switchAuthTab('register')">Create Account</button>
      </div>
      <!-- Login Form -->
      <div id="form-login">
        <div id="login-alert"></div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input class="form-input" type="email" id="login-email" placeholder="you@example.com" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input class="form-input" type="password" id="login-password" placeholder="••••••••" />
        </div>
        <button class="btn btn-green btn-full" onclick="handleLogin()" id="login-btn">Sign In</button>
        <p style="text-align:center;margin-top:16px;font-size:13px;color:var(--text-muted)">
          Admin demo: admin@picklepro.com / admin123
        </p>
      </div>
      <!-- Register Form -->
      <div id="form-register" class="hidden">
        <div id="register-alert"></div>
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input class="form-input" type="text" id="reg-name" placeholder="John Doe" />
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input class="form-input" type="email" id="reg-email" placeholder="you@example.com" />
        </div>
        <div class="form-group">
          <label class="form-label">Phone (optional)</label>
          <input class="form-input" type="tel" id="reg-phone" placeholder="+1 (555) 000-0000" />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input class="form-input" type="password" id="reg-password" placeholder="Min 6 characters" />
        </div>
        <button class="btn btn-green btn-full" onclick="handleRegister()" id="register-btn">Create Account</button>
      </div>
    </div>
  </div>`;
}

// Calendar Component
function renderCalendar(selectedDate, onSelect, minDate = null) {
  const today = new Date();
  const todayStr = toDateStr(today);
  const viewDate = selectedDate ? new Date(selectedDate + 'T12:00:00') : today;
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month).toLocaleString('default', { month: 'long', year: 'numeric' });
  const settings = State.settings;
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + (settings.maxAdvanceDays || 14));

  let cells = '<div class="date-grid">';
  ['Su','Mo','Tu','We','Th','Fr','Sa'].forEach(d => cells += `<div class="date-label">${d}</div>`);
  for (let i = 0; i < firstDay; i++) cells += `<div class="date-cell empty"></div>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isPast = dateStr < todayStr;
    const isFuture = dateStr > toDateStr(maxDate);
    const isToday = dateStr === todayStr;
    const isSelected = dateStr === selectedDate;
    let cls = 'date-cell';
    if (isPast) cls += ' past';
    else if (isFuture) cls += ' disabled';
    if (isToday) cls += ' today';
    if (isSelected) cls += ' selected';
    const clickable = !isPast && !isFuture;
    cells += `<div class="${cls}" ${clickable ? `onclick="${onSelect}('${dateStr}')"` : ''}>${d}</div>`;
  }
  cells += '</div>';

  const prevMonth = new Date(year, month - 1);
  const nextMonth = new Date(year, month + 1);
  return `
    <div class="month-nav">
      <button onclick="${onSelect}_month(${prevMonth.getFullYear()}, ${prevMonth.getMonth()})">‹</button>
      <span class="month-title">${monthName}</span>
      <button onclick="${onSelect}_month(${nextMonth.getFullYear()}, ${nextMonth.getMonth()})">›</button>
    </div>
    ${cells}`;
}

function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function alert_html(msg, type = 'error') {
  return `<div class="alert alert-${type}"><span>${type === 'error' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️'}</span><span>${msg}</span></div>`;
}

// Auth modal handlers
function openAuthModal(tab = 'login') {
  document.getElementById('auth-modal').classList.remove('hidden');
  switchAuthTab(tab);
}
function closeAuthModal() {
  document.getElementById('auth-modal').classList.add('hidden');
}
function switchAuthTab(tab) {
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
}

async function handleLogin() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const alertEl = document.getElementById('login-alert');
  const btn = document.getElementById('login-btn');
  if (!email || !password) { alertEl.innerHTML = alert_html('Please fill all fields'); return; }
  btn.innerHTML = '<span class="spinner"></span>'; btn.disabled = true;
  try {
    const res = await API.auth.login(email, password);
    State.user = res.user;
    closeAuthModal();
    renderApp();
  } catch (e) {
    alertEl.innerHTML = alert_html(e.message);
  } finally { btn.innerHTML = 'Sign In'; btn.disabled = false; }
}

async function handleRegister() {
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const phone = document.getElementById('reg-phone').value;
  const password = document.getElementById('reg-password').value;
  const alertEl = document.getElementById('register-alert');
  const btn = document.getElementById('register-btn');
  if (!name || !email || !password) { alertEl.innerHTML = alert_html('Please fill required fields'); return; }
  if (password.length < 6) { alertEl.innerHTML = alert_html('Password must be at least 6 characters'); return; }
  btn.innerHTML = '<span class="spinner"></span>'; btn.disabled = true;
  try {
    const res = await API.auth.register({ name, email, phone, password });
    State.user = res.user;
    closeAuthModal();
    renderApp();
  } catch (e) {
    alertEl.innerHTML = alert_html(e.message);
  } finally { btn.innerHTML = 'Create Account'; btn.disabled = false; }
}

async function handleLogout() {
  await API.auth.logout();
  State.user = null;
  navigate('home');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(isoStr) {
  return new Date(isoStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}
