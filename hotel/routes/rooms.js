const express = require('express');
const router = express.Router();
const pool = require('../db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Безопасный парсинг amenities
function safeParseAmenities(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return trimmed.split(',').map(v => v.trim()).filter(Boolean);
  }
  return [];
}

// Настройка multer
const uploadDir = path.join(__dirname, '../uploads/rooms');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1E6)}-${file.originalname}`;
    cb(null, unique);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) cb(null, true);
    else cb(new Error('Только изображения'));
  }
});

// GET все номера
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM rooms ORDER BY number');
    const rooms = rows.map(room => ({
      ...room,
      amenities: safeParseAmenities(room.amenities),
      photo: room.photo_path ? `/uploads/rooms/${path.basename(room.photo_path)}` : null
    }));
    res.json(rooms);
  } catch (err) {
    console.error('Rooms GET error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST добавить номер
router.post('/upload', upload.single('photo'), async (req, res) => {
  try {
    const data = JSON.parse(req.body.data || '{}');
    const photoPath = req.file ? `/uploads/rooms/${req.file.filename}` : null;
    const amenities = Array.isArray(data.amenities) ? data.amenities : [];
    
    await pool.query(
      `INSERT INTO rooms (number, description, price, capacity, status, photo_path, amenities)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.number,
        data.description || '',
        parseFloat(data.price),
        parseInt(data.capacity) || 2,
        'Available',
        photoPath,
        JSON.stringify(amenities)
      ]
    );
    res.json({ success: true, photo: photoPath });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// PUT обновить номер
router.put('/:id', upload.single('photo'), async (req, res) => {
  try {
    const { id } = req.params;
    const data = JSON.parse(req.body.data || '{}');
    const amenities = Array.isArray(data.amenities) ? data.amenities : [];
    
    let query = `UPDATE rooms SET number=?, description=?, price=?, capacity=?, status=?, amenities=?`;
    const params = [
      data.number,
      data.description || '',
      parseFloat(data.price),
      parseInt(data.capacity) || 2,
      data.status || 'Available',
      JSON.stringify(amenities)
    ];
    
    if (req.file) {
      query += ', photo_path=?';
      params.push(`/uploads/rooms/${req.file.filename}`);
      if (data.oldPhotoPath) {
        const oldPath = path.join(__dirname, '../', data.oldPhotoPath);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
    }
    query += ' WHERE id=?';
    params.push(id);
    
    await pool.query(query, params);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE удалить номер
router.delete('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT photo_path FROM rooms WHERE id = ?', [req.params.id]);
    if (rows[0]?.photo_path) {
      const filePath = path.join(__dirname, '../', rows[0].photo_path);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await pool.query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;