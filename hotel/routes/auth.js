const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET все пользователи (для админа)
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, login, role, name, email, phone, created_at FROM users ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    console.error('Auth GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST логин
router.post('/login', async (req, res) => {
  try {
    const { login, password } = req.body;
    if (!login || !password) {
      return res.status(400).json({ error: 'Введите логин и пароль' });
    }
    
    const [rows] = await pool.query(
      'SELECT id, login, password, role, name, email, phone FROM users WHERE login = ? AND password = ?',
      [login, password]
    );
    
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }
    
    const user = rows[0];
    delete user.password;
    res.json(user);
  } catch (err) {
    console.error('Auth login error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST регистрация
router.post('/register', async (req, res) => {
  try {
    const { login, password, name, email, phone } = req.body;
    
    if (!login || !password || !name) {
      return res.status(400).json({ error: 'Заполните обязательные поля' });
    }
    
    const [existing] = await pool.query('SELECT id FROM users WHERE login = ?', [login]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Этот логин уже занят' });
    }
    
    const [result] = await pool.query(
      `INSERT INTO users (login, password, role, name, email, phone) 
       VALUES (?, ?, 'client', ?, ?, ?)`,
      [login, password, name, email, phone]
    );
    
    res.json({ success: true, userId: result.insertId });
  } catch (err) {
    console.error('Auth register error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT обновление профиля
router.put('/profile', async (req, res) => {
  try {
    const { userId, name, email, phone, password } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'ID пользователя обязателен' });
    }
    
    let query = 'UPDATE users SET name=?, email=?, phone=?';
    const params = [name, email, phone];
    
    if (password) {
      query += ', password=?';
      params.push(password);
    }
    
    query += ' WHERE id=?';
    params.push(userId);
    
    await pool.query(query, params);
    
    // Возвращаем обновлённого пользователя
    const [rows] = await pool.query(
      'SELECT id, login, role, name, email, phone FROM users WHERE id = ?',
      [userId]
    );
    
    res.json(rows[0]);
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;