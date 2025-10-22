// Same-origin redirect setup for CRA dev server
const APP_ROUTES = {
  home: '/',
  manage: '/manage',
};

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const qp = params.get('redirect');
  if (qp) return qp;
  const stored = localStorage.getItem('cc_post_login_url');
  return stored || APP_ROUTES.home;
}

function goTo(url) {
  try { window.location.assign(url); } catch (_) { window.location.href = url; }
}

function setSession(email) {
  localStorage.setItem('cc_auth', '1');
  if (email) localStorage.setItem('cc_user_email', email);
}

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      console.log('[Login] submitted', { email, passwordLength: password.length });
      setSession(email);
      const target = getRedirectTarget();
      console.log('[Auth] redirecting to', target);
      goTo(target);
    });
  }

  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('signupEmail').value.trim();
      const password = document.getElementById('signupPassword').value;
      const confirm = document.getElementById('signupConfirm').value;
      if (password !== confirm) { alert('Passwords do not match.'); return; }
      console.log('[SignUp] submitted', { email, passwordLength: password.length });
      setSession(email);
      const target = getRedirectTarget();
      console.log('[Auth] redirecting to', target);
      goTo(target);
    });
  }
});
