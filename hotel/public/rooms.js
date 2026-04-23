const Rooms = {
  tempPhotoData: null,
  currentEditRoom: null,
  isEditMode: false,
  availableAmenities: ['WiFi', 'TV', 'Кондиционер', 'Мини-бар', 'Джакузи', 'Кухня', 'Сауна', 'Фен', 'Халат'],

  init() {
    const fileInput = document.getElementById('new-room-photo');
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          if (file.size > 5 * 1024 * 1024) {
            Storage.showToast('Размер фото не должен превышать 5 МБ', 'error');
            fileInput.value = '';
            document.getElementById('file-name').textContent = 'Файл не выбран';
            return;
          }
          document.getElementById('file-name').textContent = file.name;
          this.tempPhotoData = file;
        } else {
          document.getElementById('file-name').textContent = 'Файл не выбран';
          this.tempPhotoData = null;
        }
      });
    }
    this.createModal();
  },

  createModal() {
    if (document.getElementById('roomModal')) return;
    const modalHTML = `
      <div id="roomModal" class="modal">
        <div class="modal-content">
          <div class="modal-header">
            <h2><i class="fas fa-hotel"></i> <span id="modalTitle">Информация о номере</span></h2>
            <button class="close-modal" onclick="Rooms.closeModal()">&times;</button>
          </div>
          <div class="modal-body" id="modalBody"></div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHTML);
  },

  closeModal() {
    document.getElementById('roomModal').classList.remove('active');
    this.currentEditRoom = null;
    this.isEditMode = false;
    this.tempPhotoData = null;
  },

  // Универсальный показ модалки: для админа – просмотр/редактирование, для клиента – бронирование
  showModal(room, forBooking = false) {
    this.currentEditRoom = { ...room };
    this.isEditMode = false;
    if (forBooking || (Auth.currentUser && Auth.currentUser.role === 'client')) {
      this.renderBookingForm();
    } else {
      this.renderModalView();
    }
    document.getElementById('roomModal').classList.add('active');
  },

  // Показ модалки именно для бронирования (вызывается из кнопки на карточке)
  showBookingModal(room) {
    this.showModal(room, true);
  },

  // Рендер формы бронирования для клиента
  renderBookingForm() {
    const modalTitle = document.getElementById('modalTitle');
    modalTitle.innerHTML = '<i class="fas fa-calendar-check"></i> Бронирование номера';
    const room = this.currentEditRoom;
    const imgSrc = room.photo || 'https://placehold.co/600x400/e0e0e0/666?text=Нет+фото';

    document.getElementById('modalBody').innerHTML = `
      <div class="room-view">
        <img src="${imgSrc}" alt="Room ${room.number}" class="room-view-image" 
             onerror="this.src='https://placehold.co/600x400/e0e0e0/666?text=Нет+фото'">
        <div class="room-view-details">
          <div class="detail-item"><label><i class="fas fa-hashtag"></i> Номер</label><span>${room.number}</span></div>
          <div class="detail-item"><label><i class="fas fa-align-left"></i> Описание</label><span>${room.description || 'Нет описания'}</span></div>
          <div class="detail-item"><label><i class="fas fa-ruble-sign"></i> Цена</label><span>${room.price} руб./ночь</span></div>
          <div class="detail-item"><label><i class="fas fa-users"></i> Вместимость</label><span>${room.capacity} чел.</span></div>
          <div class="detail-item"><label><i class="fas fa-wifi"></i> Удобства</label>
            <div class="amenities-list">
              ${this.renderAmenitiesTags(room.amenities)}
            </div>
          </div>
        </div>
        <div class="booking-form">
          <h4><i class="fas fa-calendar-alt"></i> Выберите даты</h4>
          <div class="form-row">
            <div class="form-field">
              <label>Дата заезда</label>
              <input type="date" id="booking-checkin" min="${new Date().toISOString().split('T')[0]}">
            </div>
            <div class="form-field">
              <label>Дата выезда</label>
              <input type="date" id="booking-checkout">
            </div>
            <div class="form-field">
              <label>Количество гостей</label>
              <input type="number" id="booking-guests" min="1" max="${room.capacity}" value="1">
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn-primary" onclick="Rooms.confirmBooking()">
              <i class="fas fa-check-circle"></i> Забронировать
            </button>
            <button class="btn-cancel" onclick="Rooms.closeModal()">
              <i class="fas fa-times"></i> Отмена
            </button>
          </div>
        </div>
      </div>`;
  },

  async confirmBooking() {
    const checkIn = document.getElementById('booking-checkin').value;
    const checkOut = document.getElementById('booking-checkout').value;
    const guests = parseInt(document.getElementById('booking-guests').value);
    const room = this.currentEditRoom;

    if (!checkIn || !checkOut || !guests) {
      Storage.showToast('Укажите даты и количество гостей', 'error');
      return;
    }
    if (new Date(checkIn) >= new Date(checkOut)) {
      Storage.showToast('Дата выезда должна быть позже заезда', 'error');
      return;
    }
    if (guests > room.capacity) {
      Storage.showToast(`Максимум ${room.capacity} гостей`, 'error');
      return;
    }

    const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000*60*60*24));
    const totalPrice = room.price * nights;

    if (!confirm(`Подтвердить бронирование?\n\nНомер: ${room.number}\nДаты: ${checkIn} — ${checkOut}\nГостей: ${guests}\nСумма: ${totalPrice} руб.`)) {
      return;
    }

    try {
      await Storage.createBooking({
        clientId: Auth.currentUser.id,
        roomId: room.id,
        checkIn,
        checkOut,
        numberOfGuests: guests,
        totalPrice
      });
      Storage.showToast('Заявка отправлена!', 'success');
      this.closeModal();
      Bookings.renderMyList(); // обновить список бронирований
    } catch (err) {
      Storage.showToast(err.message || 'Ошибка бронирования', 'error');
    }
  },

  // Административная часть (просмотр, редактирование, удаление)
  renderModalView() {
    const modalBody = document.getElementById('modalBody');
    const modalTitle = document.getElementById('modalTitle');
    
    if (!this.isEditMode) {
      modalTitle.innerHTML = '<i class="fas fa-eye"></i> Просмотр номера';
      const room = this.currentEditRoom;
      const imgSrc = room.photo || 'https://placehold.co/600x400/e0e0e0/666?text=Нет+фото';
      
      let adminButtons = '';
      if (Auth.currentUser && Auth.currentUser.role === 'admin') {
        adminButtons = `
          <button class="btn-edit" onclick="Rooms.enableEditMode()"><i class="fas fa-edit"></i> Редактировать</button>
          <button class="btn-delete" onclick="Rooms.deleteRoom()"><i class="fas fa-trash"></i> Удалить</button>
        `;
      }
      
      modalBody.innerHTML = `
        <div class="room-view">
          <img src="${imgSrc}" alt="Room ${room.number}" class="room-view-image" 
               onerror="this.src='https://placehold.co/600x400/e0e0e0/666?text=Нет+фото'">
          <div class="room-view-details">
            <div class="detail-item"><label><i class="fas fa-hashtag"></i> Номер</label><span>${room.number}</span></div>
            <div class="detail-item"><label><i class="fas fa-align-left"></i> Описание</label><span>${room.description || 'Нет описания'}</span></div>
            <div class="detail-item"><label><i class="fas fa-ruble-sign"></i> Цена</label><span>${room.price} руб./ночь</span></div>
            <div class="detail-item"><label><i class="fas fa-users"></i> Вместимость</label><span>${room.capacity} чел.</span></div>
            <div class="detail-item"><label><i class="fas ${room.status === 'Available' ? 'fa-check-circle' : 'fa-wrench'}"></i> Статус</label>
              <span class="status-${room.status.toLowerCase()}">${room.status === 'Available' ? 'Доступен' : 'На обслуживании'}</span></div>
            <div class="detail-item"><label><i class="fas fa-wifi"></i> Удобства</label>
              <div class="amenities-list">
                ${this.renderAmenitiesTags(room.amenities)}
              </div></div>
          </div>
          <div class="modal-actions">
            ${adminButtons}
            <button class="btn-cancel" onclick="Rooms.closeModal()"><i class="fas fa-times"></i> Закрыть</button>
          </div>
        </div>`;
    } else {
      this.renderEditForm();
    }
  },

  enableEditMode() {
    this.isEditMode = true;
    this.renderModalView();
  },

  renderEditForm() {
    const modalTitle = document.getElementById('modalTitle');
    modalTitle.innerHTML = '<i class="fas fa-edit"></i> Редактирование номера';
    const room = this.currentEditRoom;
    
    document.getElementById('modalBody').innerHTML = `
      <form class="edit-room-form" id="editRoomForm">
        <div class="form-row">
          <div class="form-field">
            <label><i class="fas fa-hashtag"></i> Номер *</label>
            <input type="text" id="edit-number" value="${room.number}" required>
          </div>
          <div class="form-field">
            <label><i class="fas fa-ruble-sign"></i> Цена *</label>
            <input type="number" id="edit-price" value="${room.price}" required>
          </div>
          <div class="form-field">
            <label><i class="fas fa-users"></i> Вместимость *</label>
            <input type="number" id="edit-capacity" value="${room.capacity}" required>
          </div>
        </div>
        <div class="form-field">
          <label><i class="fas fa-align-left"></i> Описание</label>
          <textarea id="edit-description" rows="3">${room.description || ''}</textarea>
        </div>
        <div class="form-field">
          <label><i class="fas fa-toggle-on"></i> Статус</label>
          <select id="edit-status">
            <option value="Available" ${room.status === 'Available' ? 'selected' : ''}>Доступен</option>
            <option value="Maintenance" ${room.status === 'Maintenance' ? 'selected' : ''}>На обслуживании</option>
          </select>
        </div>
        <div class="form-field">
          <label><i class="fas fa-wifi"></i> Удобства</label>
          <div class="amenities-editor" id="amenities-editor">
            ${this.availableAmenities.map(amenity => `
              <div class="amenity-checkbox">
                <input type="checkbox" id="amenity-${amenity}" value="${amenity}" 
                  ${room.amenities?.includes(amenity) ? 'checked' : ''}>
                <label for="amenity-${amenity}">${amenity}</label>
              </div>`).join('')}
          </div>
          <div class="add-amenity">
            <input type="text" id="new-amenity" placeholder="Новое удобство">
            <button type="button" onclick="Rooms.addCustomAmenity()">+ Добавить</button>
          </div>
        </div>
        <div class="form-field">
          <label><i class="fas fa-image"></i> Фото</label>
          <input type="file" id="edit-photo" accept="image/*">
          ${room.photo ? `<p style="font-size:0.85rem;color:#666">Текущее фото: ${room.photo}</p>` : ''}
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-save" onclick="Rooms.saveEdit()"><i class="fas fa-save"></i> Сохранить</button>
          <button type="button" class="btn-cancel" onclick="Rooms.cancelEdit()"><i class="fas fa-undo"></i> Отмена</button>
        </div>
      </form>`;
  },

  addCustomAmenity() {
    const input = document.getElementById('new-amenity');
    const amenity = input.value.trim();
    if (amenity && !this.availableAmenities.includes(amenity)) {
      this.availableAmenities.push(amenity);
      const container = document.getElementById('amenities-editor');
      const checkbox = document.createElement('div');
      checkbox.className = 'amenity-checkbox';
      checkbox.innerHTML = `
        <input type="checkbox" id="amenity-${amenity}" value="${amenity}" checked>
        <label for="amenity-${amenity}">${amenity}</label>`;
      container.appendChild(checkbox);
      input.value = '';
      Storage.showToast(`Удобство "${amenity}" добавлено`, 'success');
    } else if (amenity) {
      Storage.showToast('Такое удобство уже существует', 'error');
    }
  },

  async saveEdit() {
    const number = document.getElementById('edit-number').value.trim();
    const price = document.getElementById('edit-price').value;
    const capacity = document.getElementById('edit-capacity').value;
    const description = document.getElementById('edit-description').value.trim();
    const status = document.getElementById('edit-status').value;
    
    if (!number || !price) {
      Storage.showToast('Заполните номер и цену', 'error');
      return;
    }
    
    const amenities = [];
    this.availableAmenities.forEach(amenity => {
      const checkbox = document.getElementById(`amenity-${amenity}`);
      if (checkbox?.checked) amenities.push(amenity);
    });
    
    const photoInput = document.getElementById('edit-photo');
    const photoFile = photoInput.files[0] || null;
    
    try {
      await Storage.updateRoom(
        this.currentEditRoom.id,
        { number, description, price: parseFloat(price), capacity: parseInt(capacity), status, amenities },
        photoFile,
        this.currentEditRoom.photo_path || this.currentEditRoom.photo
      );
      
      Storage.showToast('Номер обновлён', 'success');
      this.isEditMode = false;
      this.renderModalView();
      this.renderAdminList();
      if (Auth.currentUser?.role === 'client') App.renderRooms();
    } catch (err) {
      Storage.showToast(err.message || 'Ошибка сохранения', 'error');
    }
  },

  cancelEdit() {
    this.isEditMode = false;
    this.renderModalView();
  },

  async deleteRoom() {
    if (!confirm(`Удалить номер ${this.currentEditRoom.number}?`)) return;
    try {
      await Storage.deleteRoom(this.currentEditRoom.id);
      Storage.showToast('Номер удалён', 'success');
      this.closeModal();
      this.renderAdminList();
      if (Auth.currentUser?.role === 'client') App.renderRooms();
    } catch (err) {
      Storage.showToast(err.message || 'Ошибка удаления', 'error');
    }
  },

  renderAdminList() {
    const rooms = Storage.getData('rooms');
    const container = document.getElementById('admin-rooms-list');
    container.innerHTML = '';

    if (rooms.length === 0) {
      container.innerHTML = '<p style="text-align:center;padding:40px">Нет добавленных номеров</p>';
      return;
    }

    rooms.forEach(room => {
      const imgSrc = room.photo || 'https://placehold.co/400x300/e0e0e0/666?text=Нет+фото';
      const div = document.createElement('div');
      div.className = 'room-card';
      div.onclick = (e) => { if (!e.target.closest('button')) this.showModal(room); };
      div.innerHTML = `
        <img src="${imgSrc}" alt="Room ${room.number}" class="room-img" 
             onerror="this.src='https://placehold.co/400x300/e0e0e0/666?text=Нет+фото'">
        <h4>Номер ${room.number}</h4>
        <p>${room.description || 'Без описания'}</p>
        <p><i class="fas fa-ruble-sign"></i> ${room.price} руб.</p>
        <p><i class="fas fa-users"></i> Вместимость: ${room.capacity}</p>
        <p class="status-${room.status.toLowerCase()}">
          <i class="fas ${room.status === 'Available' ? 'fa-check-circle' : 'fa-wrench'}"></i> 
          ${room.status === 'Available' ? 'Доступен' : 'На обслуживании'}
        </p>
        <div class="amenities-container">
          ${this.renderAmenitiesTags(room.amenities, true)}
        </div>
        <button onclick="Rooms.toggleStatus(${room.id})">
          <i class="fas ${room.status === 'Available' ? 'fa-wrench' : 'fa-check'}"></i> 
          Сменить статус
        </button>`;
      container.appendChild(div);
    });
  },

  async addRoom() {
    const num = document.getElementById('new-room-num').value.trim();
    const desc = document.getElementById('new-room-desc').value.trim();
    const price = document.getElementById('new-room-price').value;
    const cap = document.getElementById('new-room-cap').value;

    if (!num || !price) {
      Storage.showToast('Заполните номер и цену', 'error');
      return;
    }

    try {
      await Storage.addRoom(
        { number: num, description: desc || 'Новый номер', price: parseFloat(price), capacity: parseInt(cap) || 2, amenities: ['WiFi', 'TV'] },
        this.tempPhotoData
      );
      
      ['new-room-num','new-room-desc','new-room-price','new-room-cap','new-room-photo'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      document.getElementById('file-name').textContent = 'Файл не выбран';
      this.tempPhotoData = null;
      
      this.renderAdminList();
      Storage.showToast('Номер добавлен', 'success');
    } catch (err) {
      Storage.showToast(err.message || 'Ошибка добавления', 'error');
    }
  },

  async toggleStatus(id) {
    const rooms = Storage.getData('rooms');
    const room = rooms.find(r => r.id === id);
    if (!room) return;
    
    try {
      await Storage.updateRoom(id, {
        ...room,
        status: room.status === 'Available' ? 'Maintenance' : 'Available'
      });
      this.renderAdminList();
      Storage.showToast(`Статус номера ${room.number} изменён`, 'success');
    } catch (err) {
      Storage.showToast(err.message || 'Ошибка обновления', 'error');
    }
  },

  // Вспомогательный метод для рендеринга тегов удобств
  renderAmenitiesTags(amenities, withContainer = false) {
    if (!amenities || amenities.length === 0) {
      return '<span class="no-amenities">Нет удобств</span>';
    }
    const tags = amenities.map(a => `<span class="amenity-tag">${a}</span>`).join('');
    if (withContainer) {
      return `<div class="amenities-list">${tags}</div>`;
    }
    return tags;
  }
};