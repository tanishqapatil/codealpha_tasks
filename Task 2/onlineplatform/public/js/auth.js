/* ============================================================
   PLUME — Auth UI
   Runs on every page: checks session, renders nav auth state
   ============================================================ */

(async () => {
  const { el, avatarEl } = utils;
  const navAuth = document.getElementById('navAuth');
  if (!navAuth) return;

  let currentUser = null;

  try {
    const res = await api.me();
    if (res.user) currentUser = res.user;
  } catch (_) {}

  window.__plumeUser = currentUser;
  window.dispatchEvent(new CustomEvent('plume:auth', { detail: currentUser }));

  if (currentUser) {
    // Logged-in state
    const wrap = el('div', { className: 'nav-user' });
    const profileLink = el('a', { href: `/profile.html?u=${currentUser.username}` }, [
      avatarEl(currentUser, 'avatar-sm'),
    ]);
    profileLink.querySelector('.avatar, .avatar-placeholder')?.classList.add('nav-avatar');

    const logoutBtn = el('button', {
      className: 'btn-logout',
      textContent: 'Sign out',
      onClick: async () => {
        await api.logout();
        window.location.reload();
      },
    });

    wrap.appendChild(profileLink);
    wrap.appendChild(logoutBtn);
    navAuth.appendChild(wrap);
  } else {
    // Logged-out state
    const wrap = el('div', { className: 'nav-auth-links' });
    wrap.appendChild(el('a', { href: '/login.html', textContent: 'Sign in' }));
    wrap.appendChild(el('a', { href: '/register.html', className: 'btn-nav-primary', textContent: 'Join' }));
    navAuth.appendChild(wrap);
  }
})();
