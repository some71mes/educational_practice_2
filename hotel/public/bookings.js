const Bookings = {
  create(roomId) {
    const rooms = Storage.getData('rooms');
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      Rooms.showBookingModal(room);
    } else {
      Storage.showToast('Номер не найден', 'error');
    }
  },

  async getMyBookings() {
    if (!Auth.currentUser) return [];
    try {
      const res = await fetch(`/api/bookings/client/${Auth.currentUser.id}`);
      if (!res.ok) throw new Error('Ошибка загрузки');
      return await res.json();
    } catch (e) {
      console.error(e);
      return Storage.getData('bookings').filter(b => b.client_id === Auth.currentUser?.id);
    }
  },

  async renderMyList() {
    const myBookings = await this.getMyBookings();
    const rooms = Storage.getData('rooms');
    const container = document.getElementById('my-bookings');
    
    if (myBookings.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px">У вас нет бронирований</p>';
      return;
    }

    myBookings.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    container.innerHTML = '';
    const statusText = {
      'Pending': '⏳ Ожидает',
      'Approved': '✅ Подтверждено',
      'Rejected': '❌ Отклонено',
      'Cancelled': '🚫 Отменено',
      'Paid': '💳 Оплачено'
    };

    myBookings.forEach(b => {
      const room = rooms.find(r => r.id === b.room_id) || { number: '???', description: '' };
      const div = document.createElement('div');
      div.className = 'list-item';
      
      let actionHtml = '';
      if (b.status === 'Approved') {
        actionHtml = `
          <div style="margin-top:10px; width:100%;">
            <button class="btn-pay" onclick="Bookings.pay(${b.id})">
              <i class="fas fa-credit-card"></i> Оплатить
            </button>
          </div>
        `;
      }
      
      let paidInfo = '';
      if (b.paid_at) {
        paidInfo = `<div style="margin-top:5px; color: var(--success);">
          <i class="fas fa-check-circle"></i> Оплачено: ${new Date(b.paid_at).toLocaleString()}
        </div>`;
      }
      
      div.innerHTML = `
        <div style="flex:1">
          <strong><i class="fas fa-door-open"></i> Номер ${room.number}</strong><br>
          <small>${room.description}</small><br>
          <i class="fas fa-calendar"></i> ${b.check_in} — ${b.check_out}<br>
          <i class="fas fa-users"></i> ${b.number_of_guests} гостей<br>
          <i class="fas fa-ruble-sign"></i> ${(b.total_price || 0).toLocaleString('ru-RU')} руб.
          ${paidInfo}
        </div>
        <div class="status-${(b.status || 'pending').toLowerCase()}">
          ${statusText[b.status] || b.status}
        </div>
        ${b.status === 'Rejected' && b.admin_notes ? 
          `<div class="rejection-reason"><i class="fas fa-info-circle"></i> Причина: ${b.admin_notes}</div>` : ''}
        ${actionHtml}
      `;
      container.appendChild(div);
    });
  },

  async pay(bookingId) {
    try {
      await Storage.payBooking(bookingId);
      Storage.showToast('Оплата прошла успешно!', 'success');
      await this.renderMyList();
    } catch (err) {
      Storage.showToast(err.message || 'Ошибка оплаты', 'error');
    }
  }
};