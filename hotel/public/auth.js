const Auth = {
  currentUser: null,

  toggleForm(form) {
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    if (form === 'register') {
      loginForm.classList.add('hidden');
      regForm.classList.remove('hidden');
    } else {
      regForm.classList.add('hidden');
      loginForm.classList.remove('hidden');
    }
  },

  async login() {
    const loginInput = document.getElementById('login-username').value.trim();
    const passInput = document.getElementById('login-password').value;
    
    if (!loginInput || !passInput) {
      Storage.showToast('Введите логин и пароль', 'error');
      return;
    }

    try {
      const user = await Storage.login(loginInput, passInput);
      this.currentUser = user;
      sessionStorage.setItem('user', JSON.stringify(user));
      
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('navbar').classList.remove('hidden');
      document.getElementById('user-display').textContent = user.name;
      
      App.route();
      Storage.showToast(`Добро пожаловать, ${user.name}!`, 'success');
    } catch (err) {
      Storage.showToast(err.message || 'Неверный логин или пароль', 'error');
    }
  },

  async register() {
    const name = document.getElementById('reg-name').value.trim();
    const login = document.getElementById('reg-login').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const pass = document.getElementById('reg-password').value;
    const passConfirm = document.getElementById('reg-password-confirm').value;

    if (!name || !login || !pass) {
      Storage.showToast('Заполните обязательные поля (*)', 'error');
      return;
    }
    if (pass.length < 4) {
      Storage.showToast('Пароль должен содержать минимум 4 символа', 'error');
      return;
    }
    if (pass !== passConfirm) {
      Storage.showToast('Пароли не совпадают', 'error');
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(login)) {
      Storage.showToast('Логин: только латиница, цифры, "_"', 'error');
      return;
    }

    try {
      await Storage.register({ login, password: pass, name, email, phone });
      Storage.showToast('✅ Регистрация успешна! Войдите в систему.', 'success');
      this.toggleForm('login');
      ['reg-name','reg-login','reg-email','reg-phone','reg-password','reg-password-confirm']
        .forEach(id => document.getElementById(id).value = '');
    } catch (err) {
      Storage.showToast(err.message || 'Ошибка регистрации', 'error');
    }
  },

  logout() {
    this.currentUser = null;
    sessionStorage.removeItem('user');
    
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('client-view').classList.add('hidden');
    document.getElementById('admin-view').classList.add('hidden');
    document.getElementById('navbar').classList.add('hidden');
    
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    this.toggleForm('login');
    
    Storage.showToast('Вы вышли из системы', 'success');
  },

  async checkSession() {
    const saved = sessionStorage.getItem('user');
    if (saved) {
      try {
        const user = JSON.parse(saved);
        const users = Storage.getData('users');
        const exists = users.find(u => u.id === user.id);
        if (exists) {
          this.currentUser = exists;
          return true;
        }
      } catch (e) {
        sessionStorage.removeItem('user');
      }
    }
    return false;
  }
};