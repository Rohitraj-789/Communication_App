const Auth = (function () {
  let currentUser = null;
  let token = localStorage.getItem('cp_auth_token');

  const authModal = document.getElementById('authModal');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const authTabLogin = document.getElementById('authTabLogin');
  const authTabRegister = document.getElementById('authTabRegister');
  const authErrorMsg = document.getElementById('authErrorMsg');

  const userProfileBtn = document.getElementById('userProfileBtn');
  const userAvatarPill = document.getElementById('userAvatarPill');
  const userNamePill = document.getElementById('userNamePill');
  const closeAuthModal = document.getElementById('closeAuthModal');

  function init() {
    setupEventListeners();
    checkStoredToken();
  }

  function setupEventListeners() {
    userProfileBtn.addEventListener('click', () => {
      if (currentUser) {
        if (confirm(`Logged in as ${currentUser.name} (${currentUser.email}). Do you want to sign out?`)) {
          logout();
        }
      } else {
        openAuthModal();
      }
    });

    closeAuthModal.addEventListener('click', closeAuthModalFunc);

    authTabLogin.addEventListener('click', () => {
      authTabLogin.style.background = 'var(--primary)';
      authTabLogin.style.color = 'white';
      authTabRegister.style.background = 'transparent';
      authTabRegister.style.color = 'var(--text-muted)';
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
      hideError();
    });

    authTabRegister.addEventListener('click', () => {
      authTabRegister.style.background = 'var(--primary)';
      authTabRegister.style.color = 'white';
      authTabLogin.style.background = 'transparent';
      authTabLogin.style.color = 'var(--text-muted)';
      loginForm.style.display = 'none';
      registerForm.style.display = 'block';
      hideError();
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Login failed');

        handleAuthSuccess(data.token, data.user);
      } catch (err) {
        showError(err.message);
      }
    });

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value;
      const email = document.getElementById('regEmail').value;
      const password = document.getElementById('regPassword').value;

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password })
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Registration failed');

        handleAuthSuccess(data.token, data.user);
      } catch (err) {
        showError(err.message);
      }
    });
  }

  async function checkStoredToken() {
    if (!token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        currentUser = data.user;
        updateUserUI();
      } else {
        logout();
      }
    } catch (err) {
      console.warn('Token validation error', err);
    }
  }

  function handleAuthSuccess(newToken, user) {
    token = newToken;
    currentUser = user;
    localStorage.setItem('cp_auth_token', token);
    updateUserUI();
    closeAuthModalFunc();
  }

  function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('cp_auth_token');
    updateUserUI();
  }

  function updateUserUI() {
    if (currentUser) {
      userAvatarPill.textContent = currentUser.name.charAt(0).toUpperCase();
      userAvatarPill.style.backgroundColor = currentUser.avatar_color || '#6366f1';
      userNamePill.textContent = currentUser.name.split(' ')[0];
    } else {
      userAvatarPill.textContent = '?';
      userAvatarPill.style.backgroundColor = '#6366f1';
      userNamePill.textContent = 'Sign In';
    }
  }

  function openAuthModal() {
    authModal.classList.add('active');
  }

  function closeAuthModalFunc() {
    authModal.classList.remove('active');
    hideError();
  }

  function showError(msg) {
    authErrorMsg.textContent = msg;
    authErrorMsg.style.display = 'block';
  }

  function hideError() {
    authErrorMsg.style.display = 'none';
  }

  return {
    init,
    getUser: () => currentUser,
    getToken: () => token,
    openAuthModal
  };
})();

document.addEventListener('DOMContentLoaded', Auth.init);
