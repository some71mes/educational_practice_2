const Admin = {
  updateActiveTab(section) {
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.nav-btn[data-section="${section}"]`)?.classList.add('active');
  },

  showSection(section) {
    ['rooms', 'add-room', 'bookings', 'notifications'].forEach(s => {
      document.getElementById(`admin-${s}`)?.classList.toggle('hidden', s !== section);
    });
    this.updateActiveTab(section);
    if (section === 'bookings') this.renderBookings();
    if (section === 'rooms') Rooms.renderAdminList();
    if (section === 'notifications') this.renderNotifications();
  },

  async renderBookings() {
    try {
      const bookings = await fetch('/api/bookings').then(r => r.json());
      const rooms = Storage.getData('rooms');
      const users = Storage.getData('users');
      const container = document.getElementById('admin-bookings-list');
      
      this.updateBookingsBadge(bookings);
      
      if (bookings.length === 0) {
        container.innerHTML = '<p style="text-align:center;padding:40px">Нет заявок</p>';
        return;
      }

      bookings.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      container.innerHTML = '';
      
      const header = document.createElement('div');
      header.style.cssText = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; flex-wrap:wrap; gap:10px;';
      header.innerHTML = `
        <div>
          <button class="filter-btn active" data-filter="all">Все</button>
          <button class="filter-btn" data-filter="pending">Новые (${bookings.filter(b => b.status === 'Pending').length})</button>
        </div>
        <button class="btn-export" onclick="Storage.exportAllData()"><i class="fas fa-download"></i> Экспорт</button>
      `;
      container.appendChild(header);
      
      const statusText = {
        'Pending': '⏳ Ожидает',
        'Approved': '✅ Подтверждено',
        'Rejected': '❌ Отклонено',
        'Cancelled': '🚫 Отменено',
        'Paid': '💳 Оплачено'
      };

      const renderFiltered = (filter) => {
        const filtered = filter === 'pending' ? bookings.filter(b => b.status === 'Pending') : bookings;
        const existingList = document.getElementById('bookings-list-body');
        if (existingList) existingList.remove();
        
        const listBody = document.createElement('div');
        listBody.id = 'bookings-list-body';
        
        filtered.forEach(b => {
          const room = rooms.find(r => r.id === b.room_id) || {};
          const client = users.find(u => u.id === b.client_id) || { name: 'Неизвестный', phone: '' };
          const div = document.createElement('div');
          div.className = 'list-item';
          
          div.innerHTML = `
            <div style="flex:1">
              <strong><i class="fas fa-user"></i> Клиент:</strong> ${client.name} (${client.phone || 'нет телефона'})<br>
              <strong><i class="fas fa-door-open"></i> Номер:</strong> ${room.number || '—'}<br>
              <strong><i class="fas fa-calendar"></i> Даты:</strong> ${b.check_in} — ${b.check_out}, Гостей: ${b.number_of_guests}<br>
              <strong><i class="fas fa-ruble-sign"></i> Сумма:</strong> ${(b.total_price || 0).toLocaleString('ru-RU')} руб.<br>
              <strong><i class="fas fa-info-circle"></i> Статус:</strong> <span class="status-${b.status.toLowerCase()}">${statusText[b.status] || b.status}</span>
              ${b.paid_at ? `<div style="color: var(--success); margin-top:5px;"><i class="fas fa-check-circle"></i> Оплачено: ${new Date(b.paid_at).toLocaleString()}</div>` : ''}
              ${b.admin_notes && b.admin_notes.trim() ? `<div class="rejection-reason"><i class="fas fa-comment"></i> Примечание: ${b.admin_notes}</div>` : ''}
            </div>
            ${b.status === 'Pending' ? `
            <div>
              <button class="btn-approve" onclick="Admin.processBooking(${b.id}, 'Approved')">
                <i class="fas fa-check"></i> Одобрить
              </button>
              <button class="btn-reject" onclick="Admin.showRejectModal(${b.id})">
                <i class="fas fa-times"></i> Отклонить
              </button>
            </div>` : ''}
          `;
          listBody.appendChild(div);
        });
        container.appendChild(listBody);
        
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        header.querySelector(`[data-filter="${filter}"]`).classList.add('active');
      };
      
      header.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => renderFiltered(btn.dataset.filter));
      });
      
      renderFiltered('all');
      
    } catch (err) {
      console.error(err);
      document.getElementById('admin-bookings-list').innerHTML = '<p style="color:red">Ошибка загрузки заявок</p>';
    }
  },

  updateBookingsBadge(bookings) {
    const pending = bookings.filter(b => b.status === 'Pending').length;
    const badge = document.getElementById('admin-badge');
    if (badge) {
      badge.textContent = pending;
      badge.classList.toggle('hidden', pending === 0);
    }
  },

  async renderNotifications() {
    const container = document.getElementById('admin-notifications-list');
    const notifs = await Storage.getNotifications(Auth.currentUser.id);
    if (!notifs.length) {
      container.innerHTML = '<p style="text-align:center;padding:40px">Нет уведомлений</p>';
      return;
    }
    container.innerHTML = notifs.map(n => `
      <div class="list-item notification-item ${n.is_read ? '' : 'unread'}">
        <div style="flex:1">
          <strong>${n.title}</strong>
          <p>${n.message}</p>
          <small>${new Date(n.created_at).toLocaleString()}</small>
        </div>
        ${!n.is_read ? `<button onclick="Admin.markNotifRead(${n.id})" class="btn-mark-read">Прочитано</button>` : ''}
      </div>
    `).join('');
    await Storage.markAllNotificationsRead(Auth.currentUser.id);
    this.updateNotifBadge();
  },

  async markNotifRead(id) {
    await Storage.markNotificationRead(id);
    this.renderNotifications();
  },

  async updateNotifBadge() {
    const notifs = await Storage.getNotifications(Auth.currentUser.id);
    const unread = notifs.filter(n => !n.is_read).length;
    const badge = document.getElementById('admin-notif-badge');
    if (badge) {
      badge.textContent = unread;
      badge.classList.toggle('hidden', unread === 0);
    }
  },

  async updateBadges() {
    const bookings = await fetch('/api/bookings').then(r => r.json());
    this.updateBookingsBadge(bookings);
    this.updateNotifBadge();
  },

  showRejectModal(bookingId) {
    const reason = prompt('Причина отказа:');
    if (reason?.trim()) {
      this.processBooking(bookingId, 'Rejected', reason);
    }
  },

  async processBooking(bookingId, status, reason = '') {
    try {
      await Storage.updateBooking(bookingId, { status, adminNotes: reason });
      this.renderBookings();
      Storage.showToast(`Заявка ${status === 'Approved' ? 'одобрена' : 'отклонена'}`, 'success');
    } catch (err) {
      Storage.showToast(err.message, 'error');
    }
  }
};