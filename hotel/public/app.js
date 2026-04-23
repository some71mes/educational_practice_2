const App = {
  availableAmenities: ['WiFi', 'TV', 'Кондиционер', 'Мини-бар', 'Джакузи', 'Кухня', 'Сауна', 'Фен', 'Халат'],
  selectedAmenities: [],

  async init() {
    await Storage.init();
    const hasSession = await Auth.checkSession();
    if (hasSession) {
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('navbar').classList.remove('hidden');
      document.getElementById('user-display').textContent = Auth.currentUser.name;
    }
    Rooms.init();
    this.addRefreshButton();
    this.route();
    this.initAmenitiesFilter();
  },

  initAmenitiesFilter() {
    const container = document.getElementById('amenities-filter-list');
    container.innerHTML = this.availableAmenities.map(amenity => `
      <label class="amenity-checkbox">
        <input type="checkbox" value="${amenity}" onchange="App.toggleAmenityFilter('${amenity}', this.checked)">
        ${amenity}
      </label>
    `).join('');
  },

  toggleAmenityFilter(amenity, checked) {
    if (checked) {
      this.selectedAmenities.push(amenity);
    } else {
      this.selectedAmenities = this.selectedAmenities.filter(a => a !== amenity);
    }
  },

  toggleSearchPanel() {
    const panel = document.getElementById('search-panel');
    const icon = document.getElementById('toggle-search-icon');
    if (panel.classList.contains('collapsed')) {
      panel.classList.remove('collapsed');
      icon.classList.remove('fa-chevron-down');
      icon.classList.add('fa-chevron-up');
    } else {
      panel.classList.add('collapsed');
      icon.classList.remove('fa-chevron-up');
      icon.classList.add('fa-chevron-down');
    }
  },

  addRefreshButton() {
    const btn = document.createElement('button');
    btn.innerHTML = '<i class="fas fa-sync-alt"></i> Обновить';
    btn.className = 'btn-refresh';
    btn.onclick = async () => {
      await Storage.refresh();
      if (Auth.currentUser) this.route();
    };
    document.body.appendChild(btn);
  },

  buildNav() {
    const navTabs = document.getElementById('nav-tabs');
    navTabs.innerHTML = '';
    const user = Auth.currentUser;
    if (!user) return;

    if (user.role === 'admin') {
      navTabs.innerHTML = `
        <button class="nav-btn" data-section="rooms"><i class="fas fa-hotel"></i> Номера</button>
        <button class="nav-btn" data-section="add-room"><i class="fas fa-plus-circle"></i> Добавить номер</button>
        <button class="nav-btn" data-section="bookings"><i class="fas fa-tasks"></i> Заявки <span id="admin-badge" class="nav-badge hidden">0</span></button>
        <button class="nav-btn" data-section="notifications"><i class="fas fa-bell"></i> Уведомления <span id="admin-notif-badge" class="nav-badge hidden">0</span></button>
      `;
    } else {
      navTabs.innerHTML = `
        <button class="nav-btn" data-section="search"><i class="fas fa-search"></i> Поиск</button>
        <button class="nav-btn" data-section="bookings"><i class="fas fa-calendar-check"></i> Мои бронирования</button>
        <button class="nav-btn" data-section="profile"><i class="fas fa-user-circle"></i> Профиль</button>
        <button class="nav-btn" data-section="notifications"><i class="fas fa-bell"></i> Уведомления <span id="client-notif-badge" class="nav-badge hidden">0</span></button>
      `;
    }

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const section = btn.dataset.section;
        if (Auth.currentUser.role === 'admin') {
          Admin.showSection(section);
        } else {
          this.showClientSection(section);
        }
      });
    });
  },

  showClientSection(section) {
    document.querySelectorAll('.client-section').forEach(s => s.classList.add('hidden'));
    const active = {
      'search': 'client-search',
      'bookings': 'client-bookings',
      'profile': 'client-profile',
      'notifications': 'client-notifications'
    }[section];
    
    if (active) {
      document.getElementById(active).classList.remove('hidden');
      if (section === 'search') this.renderRooms();
      if (section === 'bookings') Bookings.renderMyList();
      if (section === 'profile') this.renderProfile();
      if (section === 'notifications') this.renderClientNotifications();
    }
    
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.nav-btn[data-section="${section}"]`)?.classList.add('active');
  },

  renderProfile() {
    const user = Auth.currentUser;
    document.getElementById('profile-name').value = user.name || '';
    document.getElementById('profile-login').value = user.login || '';
    document.getElementById('profile-email').value = user.email || '';
    document.getElementById('profile-phone').value = user.phone || '';
    document.getElementById('profile-password').value = '';
    document.getElementById('profile-password-confirm').value = '';
  },

  async updateProfile() {
    const name = document.getElementById('profile-name').value.trim();
    const email = document.getElementById('profile-email').value.trim();
    const phone = document.getElementById('profile-phone').value.trim();
    const password = document.getElementById('profile-password').value;
    const passwordConfirm = document.getElementById('profile-password-confirm').value;
    
    if (!name) {
      Storage.showToast('Имя обязательно', 'error');
      return;
    }
    
    if (password && password !== passwordConfirm) {
      Storage.showToast('Пароли не совпадают', 'error');
      return;
    }
    
    try {
      const updatedUser = await Storage.updateProfile(
        Auth.currentUser.id,
        { name, email, phone, password: password || undefined }
      );
      
      Auth.currentUser = updatedUser;
      sessionStorage.setItem('user', JSON.stringify(updatedUser));
      document.getElementById('user-display').textContent = updatedUser.name;
      this.renderProfile();
      
      Storage.showToast('Профиль обновлён', 'success');
    } catch (err) {
      Storage.showToast(err.message, 'error');
    }
  },

  async renderClientNotifications() {
    const list = document.getElementById('client-notifications-list');
    const notifs = await Storage.getNotifications(Auth.currentUser.id);
    if (!notifs.length) {
      list.innerHTML = '<p style="text-align:center;padding:40px">Нет уведомлений</p>';
      return;
    }
    list.innerHTML = notifs.map(n => `
      <div class="list-item notification-item ${n.is_read ? '' : 'unread'}">
        <div style="flex:1">
          <strong>${n.title}</strong>
          <p>${n.message}</p>
          <small>${new Date(n.created_at).toLocaleString()}</small>
        </div>
        ${!n.is_read ? `<button onclick="App.markNotifRead(${n.id})" class="btn-mark-read">Прочитано</button>` : ''}
      </div>
    `).join('');
    await Storage.markAllNotificationsRead(Auth.currentUser.id);
    this.updateNotifBadge();
  },

  async markNotifRead(id) {
    await Storage.markNotificationRead(id);
    this.renderClientNotifications();
  },

  async updateNotifBadge() {
    const notifs = await Storage.getNotifications(Auth.currentUser.id);
    const unread = notifs.filter(n => !n.is_read).length;
    const badge = document.getElementById('client-notif-badge');
    if (badge) {
      badge.textContent = unread;
      badge.classList.toggle('hidden', unread === 0);
    }
  },

  route() {
    if (!Auth.currentUser) {
      document.getElementById('login-screen').classList.remove('hidden');
      document.getElementById('client-view').classList.add('hidden');
      document.getElementById('admin-view').classList.add('hidden');
      return;
    }

    this.buildNav();
    document.getElementById('client-view').classList.add('hidden');
    document.getElementById('admin-view').classList.add('hidden');

    if (Auth.currentUser.role === 'admin') {
      document.getElementById('admin-view').classList.remove('hidden');
      Admin.showSection('rooms');
    } else {
      document.getElementById('client-view').classList.remove('hidden');
      this.showClientSection('search');
    }
    this.updateNotifBadge();
    if (Auth.currentUser.role === 'admin') Admin.updateBadges();
  },

  renderRooms() {
    const rooms = Storage.getData('rooms');
    const container = document.getElementById('rooms-list');
    container.innerHTML = '';

    const checkIn = document.getElementById('checkIn').value;
    const checkOut = document.getElementById('checkOut').value;
    const guests = parseInt(document.getElementById('guests').value) || 0;
    const priceFrom = parseFloat(document.getElementById('price-from').value) || 0;
    const priceTo = parseFloat(document.getElementById('price-to').value) || Infinity;
    const sortBy = document.getElementById('sort-by').value;

    let available = rooms.filter(r => r.status === 'Available');
    
    if (guests > 0) {
      available = available.filter(r => r.capacity >= guests);
    }
    
    available = available.filter(r => r.price >= priceFrom && r.price <= priceTo);
    
    if (this.selectedAmenities.length > 0) {
      available = available.filter(r => 
        r.amenities && this.selectedAmenities.every(a => r.amenities.includes(a))
      );
    }
    
    // Сортировка
    switch (sortBy) {
      case 'price-asc': available.sort((a, b) => a.price - b.price); break;
      case 'price-desc': available.sort((a, b) => b.price - a.price); break;
      case 'capacity-asc': available.sort((a, b) => a.capacity - b.capacity); break;
      case 'capacity-desc': available.sort((a, b) => b.capacity - a.capacity); break;
    }

    if (available.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px">Нет доступных номеров</p>';
      return;
    }

    available.forEach(room => {
      const imgSrc = room.photo || 'https://placehold.co/400x300/e0e0e0/666?text=Нет+фото';
      const div = document.createElement('div');
      div.className = 'room-card';
      div.onclick = (e) => { if (!e.target.closest('button')) Rooms.showModal(room); };
      div.innerHTML = `
        <img src="${imgSrc}" alt="Room ${room.number}" class="room-img" 
             onerror="this.src='https://placehold.co/400x300/e0e0e0/666?text=Нет+фото'">
        <h4>Номер ${room.number}</h4>
        <p>${room.description}</p>
        <p><i class="fas fa-ruble-sign"></i> ${room.price} руб./ночь</p>
        <p><i class="fas fa-users"></i> Вместимость: ${room.capacity} чел.</p>
        <div class="amenities-container">${Rooms.renderAmenitiesTags(room.amenities, true)}</div>
        <button onclick="Rooms.showBookingModal(${JSON.stringify(room).replace(/"/g, '&quot;')})">
          <i class="fas fa-calendar-check"></i> Забронировать
        </button>`;
      container.appendChild(div);
    });
  }
};

document.addEventListener('DOMContentLoaded', async () => {
  await App.init();
});