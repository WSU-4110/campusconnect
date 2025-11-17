// --- Minimal client-side session + redirect wiring ---
// Configure where to go after auth. Adjust to your setup.
// For CRA dev server, this is typically http://localhost:3000/
const APP_ROUTES = {
  home: 'http://localhost:3000/', // listings page (React app root)
  manage: 'http://localhost:3000/manage',
};

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const qp = params.get('redirect');
  if (qp) return qp;
  const stored = localStorage.getItem('cc_post_login_url');
  return stored || APP_ROUTES.home;
}

function goTo(url) {
  try {
    window.location.assign(url);
  } catch (_) {
    window.location.href = url;
  }
}

function setSession(email) {
  localStorage.setItem('cc_auth', '1');
  if (email) localStorage.setItem('cc_user_email', email);
}

document.addEventListener('DOMContentLoaded', () => {
  // Wire up login form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = /** @type {HTMLInputElement} */(document.getElementById('loginEmail')).value.trim();
      const password = /** @type {HTMLInputElement} */(document.getElementById('loginPassword')).value;
      console.log('[Login] submitted', { email, passwordLength: password.length });
      // Placeholder for Firebase Auth signInWithEmailAndPassword
      // TODO: integrate Firebase here
      fakeAuthDelay().then(() => {
        setSession(email);
        const target = getRedirectTarget();
        console.log('[Auth] redirecting to', target);
        goTo(target);
      });
    });
  }

  // Wire up signup form
  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = /** @type {HTMLInputElement} */(document.getElementById('signupEmail')).value.trim();
      const password = /** @type {HTMLInputElement} */(document.getElementById('signupPassword')).value;
      const confirm = /** @type {HTMLInputElement} */(document.getElementById('signupConfirm')).value;

      if (password !== confirm) {
        alert('Passwords do not match.');
        return;
      }

      console.log('[SignUp] submitted', { email, passwordLength: password.length });
      // Placeholder for Firebase Auth createUserWithEmailAndPassword
      // TODO: integrate Firebase here
      fakeAuthDelay().then(() => {
        setSession(email);
        const target = getRedirectTarget();
        console.log('[Auth] redirecting to', target);
        goTo(target);
      });
    });
  }
});

function fakeAuthDelay() {
  return new Promise((resolve) => setTimeout(resolve, 500));
}
