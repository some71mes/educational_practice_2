const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET все бронирования
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT b.*, u.name as client_name, u.phone as client_phone, r.number as room_number
      FROM bookings b
      LEFT JOIN users u ON b.client_id = u.id
      LEFT JOIN rooms r ON b.room_id = r.id
      ORDER BY b.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Bookings GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET мои бронирования
router.get('/client/:clientId', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT b.*, r.number as room_number, r.description, r.price
      FROM bookings b
      LEFT JOIN rooms r ON b.room_id = r.id
      WHERE b.client_id = ?
      ORDER BY b.created_at DESC
    `, [req.params.clientId]);
    res.json(rows);
  } catch (err) {
    console.error('Bookings client GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST создать бронирование
router.post('/', async (req, res) => {
  try {
    const { clientId, roomId, checkIn, checkOut, numberOfGuests, totalPrice } = req.body;

    const [room] = await pool.query('SELECT capacity, price, number FROM rooms WHERE id = ? AND status = "Available"', [roomId]);
    if (room.length === 0) {
      return res.status(400).json({ error: 'Номер недоступен' });
    }
    if (numberOfGuests > room[0].capacity) {
      return res.status(400).json({ error: `Максимум ${room[0].capacity} гостей` });
    }

    const [result] = await pool.query(
      `INSERT INTO bookings (client_id, room_id, check_in, check_out, number_of_guests, status, total_price)
       VALUES (?, ?, ?, ?, ?, 'Pending', ?)`,
      [clientId, roomId, checkIn, checkOut, numberOfGuests, totalPrice || 0]
    );

    // Уведомление админам
    const [client] = await pool.query('SELECT name FROM users WHERE id = ?', [clientId]);
    const clientName = client[0]?.name || 'Клиент';
    const [admins] = await pool.query('SELECT id FROM users WHERE role = "admin"');
    for (const admin of admins) {
      await pool.query(
        'INSERT INTO notifications (user_id, type, title, message) VALUES (?, "booking_new", "Новая заявка", ?)',
        [admin.id, `Клиент ${clientName} оставил заявку на номер ${room[0].number}`]
      );
    }

    res.json({ success: true, bookingId: result.insertId });
  } catch (err) {
    console.error('Bookings POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT обновить статус
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes, totalPrice } = req.body;

    await pool.query(
      'UPDATE bookings SET status = ?, admin_notes = ?, total_price = COALESCE(?, total_price) WHERE id = ?',
      [status, adminNotes || '', totalPrice, id]
    );

    // Уведомление клиенту
    const [booking] = await pool.query(
      `SELECT b.client_id, r.number as room_number FROM bookings b JOIN rooms r ON b.room_id = r.id WHERE b.id = ?`,
      [id]
    );
    if (booking.length > 0) {
      const clientId = booking[0].client_id;
      const roomNumber = booking[0].room_number;
      let title, message;
      if (status === 'Approved') {
        title = 'Бронирование подтверждено';
        message = `Ваша заявка на номер ${roomNumber} одобрена.`;
      } else if (status === 'Rejected') {
        title = 'Бронирование отклонено';
        message = `Заявка на номер ${roomNumber} отклонена. Причина: ${adminNotes || 'не указана'}`;
      }
      if (title) {
        await pool.query(
          'INSERT INTO notifications (user_id, type, title, message) VALUES (?, "booking_status", ?, ?)',
          [clientId, title, message]
        );
      }
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Bookings PUT error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT оплатить бронирование
router.put('/:id/pay', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      'UPDATE bookings SET status = ?, paid_at = NOW() WHERE id = ?',
      ['Paid', id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Pay error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE отменить бронирование
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('UPDATE bookings SET status = "Cancelled" WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Bookings DELETE error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;