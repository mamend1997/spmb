(function () {
  const header = document.querySelector('.site-header-inner');
  const desktopNav = document.querySelector('.site-nav');
  if (!header || !desktopNav) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mobile-menu-button';
  button.setAttribute('aria-label', 'Buka menu navigasi');
  button.setAttribute('aria-controls', 'mobile-navigation-drawer');
  button.setAttribute('aria-expanded', 'false');
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  header.appendChild(button);

  const overlay = document.createElement('div');
  overlay.className = 'mobile-nav-overlay';
  overlay.hidden = true;

  const drawer = document.createElement('aside');
  drawer.id = 'mobile-navigation-drawer';
  drawer.className = 'mobile-nav-drawer';
  drawer.setAttribute('aria-label', 'Menu navigasi');
  drawer.setAttribute('aria-hidden', 'true');

  const drawerHeader = document.createElement('div');
  drawerHeader.className = 'mobile-nav-drawer-header';
  drawerHeader.innerHTML = '<strong>Menu Utama</strong>';

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'mobile-nav-close';
  closeButton.setAttribute('aria-label', 'Tutup menu');
  closeButton.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  drawerHeader.appendChild(closeButton);

  const drawerNav = document.createElement('nav');
  drawerNav.className = 'mobile-nav-links';
  drawerNav.setAttribute('aria-label', 'Navigasi utama seluler');

  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
  desktopNav.querySelectorAll('a').forEach(function (sourceLink) {
    const link = sourceLink.cloneNode(true);
    link.removeAttribute('aria-current');
    const sourcePath = sourceLink.pathname.replace(/\/+$/, '') || '/';
    if (sourcePath === currentPath) {
      link.setAttribute('aria-current', 'page');
    }
    drawerNav.appendChild(link);
  });

  drawer.appendChild(drawerHeader);
  drawer.appendChild(drawerNav);
  document.body.append(overlay, drawer);

  let previousFocusedElement = null;

  function openDrawer() {
    previousFocusedElement = document.activeElement;
    overlay.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    button.setAttribute('aria-expanded', 'true');
    document.body.classList.add('mobile-nav-open');
    window.requestAnimationFrame(function () {
      overlay.classList.add('is-open');
      drawer.classList.add('is-open');
      closeButton.focus();
    });
  }

  function closeDrawer() {
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('mobile-nav-open');
    window.setTimeout(function () {
      overlay.hidden = true;
    }, 280);
    if (previousFocusedElement) previousFocusedElement.focus();
  }

  button.addEventListener('click', openDrawer);
  closeButton.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  drawerNav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeDrawer);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth >= 768 && drawer.classList.contains('is-open')) closeDrawer();
  });
})();
