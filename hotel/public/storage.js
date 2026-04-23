const Storage = {
  cache: { users: [], rooms: [], bookings: [] },
  API: '/api',

  async init() {
    try {
      await Promise.all([
        this._fetch('auth', 'users'),
        this._fetch('rooms', 'rooms'),
        this._fetch('bookings', 'bookings')
      ]);
      console.log('✅ Данные загружены из БД');
    } catch (e) {
      console.error('❌ Ошибка загрузки:', e);
      this.showToast('Не удалось подключиться к серверу', 'error');
    }
  },

  async _fetch(endpoint, cacheKey) {
    const res = await fetch(`${this.API}/${endpoint}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    this.cache[cacheKey] = data;
    return data;
  },

  getData(key) {
    return this.cache[key] || [];
  },

  async refresh() {
    await this.init();
    this.showToast('Данные обновлены', 'success');
  },

  // USERS
  async login(login, password) {
    const res = await fetch(`${this.API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка входа');
    return data;
  },

  async register(userData) {
    const res = await fetch(`${this.API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка регистрации');
    await this._fetch('auth', 'users');
    return data;
  },

  async updateProfile(userId, profileData) {
    const res = await fetch(`${this.API}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, ...profileData })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка обновления профиля');
    
    // Обновляем кеш пользователей
    const users = this.cache.users;
    const index = users.findIndex(u => u.id === userId);
    if (index !== -1) {
      users[index] = { ...users[index], ...data };
    }
    
    return data;
  },

  // ROOMS
  async addRoom(roomData, photoFile) {
    const formData = new FormData();
    formData.append('data', JSON.stringify(roomData));
    if (photoFile) formData.append('photo', photoFile);
    const res = await fetch(`${this.API}/rooms/upload`, { method: 'POST', body: formData });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Ошибка добавления');
    await this._fetch('rooms', 'rooms');
    return result;
  },

  async updateRoom(id, roomData, photoFile, oldPhotoPath) {
    const formData = new FormData();
    formData.append('data', JSON.stringify({ ...roomData, oldPhotoPath }));
    if (photoFile) formData.append('photo', photoFile);
    const res = await fetch(`${this.API}/rooms/${id}`, { method: 'PUT', body: formData });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Ошибка обновления');
    await this._fetch('rooms', 'rooms');
    return result;
  },

  async deleteRoom(id) {
    const res = await fetch(`${this.API}/rooms/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Ошибка удаления');
    await this._fetch('rooms', 'rooms');
  },

  // BOOKINGS
  async createBooking(bookingData) {
    const res = await fetch(`${this.API}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ошибка бронирования');
    await this._fetch('bookings', 'bookings');
    return data;
  },

  async updateBooking(id, updates) {
    const res = await fetch(`${this.API}/bookings/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Ошибка обновления');
    await this._fetch('bookings', 'bookings');
  },

  async payBooking(bookingId) {
    const res = await fetch(`${this.API}/bookings/${bookingId}/pay`, {
      method: 'PUT'
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Ошибка оплаты');
    }
    await this._fetch('bookings', 'bookings');
  },

  // NOTIFICATIONS
  async getNotifications(userId) {
    const res = await fetch(`${this.API}/notifications/user/${userId}`);
    return await res.json();
  },

  async createNotification(notification) {
    await fetch(`${this.API}/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notification)
    });
  },

  async markNotificationRead(id) {
    await fetch(`${this.API}/notifications/${id}/read`, { method: 'PUT' });
  },

  async markAllNotificationsRead(userId) {
    await fetch(`${this.API}/notifications/user/${userId}/read-all`, { method: 'PUT' });
  },

  // UTILS
  exportAllData() {
    const data = {
      users: this.cache.users,
      rooms: this.cache.rooms,
      bookings: this.cache.bookings,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hotel_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    this.showToast('Экспорт завершён', 'success');
  },

  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
  }
};