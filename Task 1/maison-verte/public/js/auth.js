document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('loginForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    try {
      const res = await api('/auth/login', { method: 'POST', body: JSON.stringify(data) });
      localStorage.setItem('mv_token', res.token);
      localStorage.setItem('mv_user', JSON.stringify(res.user));
      toast('Welcome back. <strong>Signed in.</strong>');
      setTimeout(() => location.href = '/orders', 1000);
    } catch (err) {
      toast(`Couldn't sign in: ${err.message}`);
    }
  });

  document.getElementById('registerForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    if (form.password.value !== form.confirm.value) {
      toast('Passwords don\'t match.'); return;
    }
    const data = Object.fromEntries(new FormData(form));
    delete data.confirm;
    try {
      const res = await api('/auth/register', { method: 'POST', body: JSON.stringify(data) });
      localStorage.setItem('mv_token', res.token);
      localStorage.setItem('mv_user', JSON.stringify(res.user));
      toast('Welcome to Maison Verte. <strong>Account created.</strong>');
      setTimeout(() => location.href = '/', 1200);
    } catch (err) {
      toast(`Couldn't register: ${err.message}`);
    }
  });
});
