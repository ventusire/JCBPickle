// ── Main App Router ──

async function init() {
  try {
    // Load user and settings in parallel
    const [meRes, settingsRes] = await Promise.all([
      API.auth.me(),
      API.settings.get()
    ]);
    State.user = meRes.user;
    State.settings = settingsRes;
  } catch(e) {}

  // Hide loader
  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
    renderApp();
  }, 1200);
}

function navigate(page, params = {}) {
  State.currentPage = page;
  State.navParams = params;
  renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderApp() {
  const app = document.getElementById('app');
  const page = State.currentPage;

  // Render the correct page
  let html = '';
  if (page === 'home') html = renderHomePage();
  else if (page === 'courts') html = renderCourtsPage();
  else if (page === 'book') html = renderBookPage(State.navParams || {});
  else if (page === 'my-bookings') {
    if (!State.user) { openAuthModal(); return; }
    html = renderMyBookingsPage();
  }
  else if (page === 'profile') {
    if (!State.user) { openAuthModal(); return; }
    html = renderProfilePage();
  }
  else if (page === 'admin') {
    if (!State.user || State.user.role !== 'admin') { navigate('home'); return; }
    State.adminTab = State.adminTab || 'dashboard';
    html = renderAdminPage();
  }
  else html = renderHomePage();

  // Auth modal always present
  app.innerHTML = html + renderAuthModal();

  // Trigger post-render data loading
  setTimeout(() => {
    if (page === 'home') loadHomeCourts();
    else if (page === 'courts') loadCourts();
    else if (page === 'book') loadBookPage(State.navParams || {});
    else if (page === 'my-bookings') loadMyBookings();
    else if (page === 'admin') loadAdminTab(State.adminTab);
  }, 0);
}

// Start the app
init();
