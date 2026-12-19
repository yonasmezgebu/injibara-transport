const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');

// Auto-create table if not exists
const initTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(200) NOT NULL,
      message TEXT NOT NULL,
      is_read TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contact_message_reads (
      message_id INT NOT NULL,
      user_id INT NOT NULL,
      read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (message_id, user_id)
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS contact_message_deletes (
      message_id INT NOT NULL,
      user_id INT NOT NULL,
      deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (message_id, user_id)
    )
  `);
};
initTable().catch(console.error);

// POST /api/contact — public, no auth needed
router.post('/', async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email, and message are required' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)',
      [name, email, message]
    );
    res.status(201).json({ success: true, id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save message' });
  }
});

// GET /api/contact — transport_manager or fleet_officer only
router.get('/', authenticate, async (req, res) => {
  const allowed = ['transport_manager', 'fleet_officer'];
  if (!allowed.includes(req.user.role_name)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const [rows] = await pool.query(
      `SELECT m.*, IF(r.user_id IS NOT NULL, 1, 0) as is_read 
       FROM contact_messages m
       LEFT JOIN contact_message_reads r ON m.id = r.message_id AND r.user_id = ?
       LEFT JOIN contact_message_deletes d ON m.id = d.message_id AND d.user_id = ?
       WHERE d.user_id IS NULL
       ORDER BY m.created_at DESC`,
      [req.user.user_id, req.user.user_id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// GET /api/contact/unread-count — returns count for badge
router.get('/unread-count', authenticate, async (req, res) => {
  const allowed = ['transport_manager', 'fleet_officer'];
  if (!allowed.includes(req.user.role_name)) {
    return res.json({ count: 0 });
  }
  try {
    const [[{ count }]] = await pool.query(
      `SELECT COUNT(*) as count FROM contact_messages m 
       WHERE m.id NOT IN (SELECT message_id FROM contact_message_reads WHERE user_id = ?)
       AND m.id NOT IN (SELECT message_id FROM contact_message_deletes WHERE user_id = ?)`,
      [req.user.user_id, req.user.user_id]
    );
    res.json({ count });
  } catch (err) {
    res.json({ count: 0 });
  }
});

// PATCH /api/contact/:id/read — mark as read
router.patch('/:id/read', authenticate, async (req, res) => {
  const allowed = ['transport_manager', 'fleet_officer'];
  if (!allowed.includes(req.user.role_name)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    await pool.query(
      'INSERT IGNORE INTO contact_message_reads (message_id, user_id) VALUES (?, ?)',
      [req.params.id, req.user.user_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

// PATCH /api/contact/read-all — mark all as read
router.patch('/read-all', authenticate, async (req, res) => {
  const allowed = ['transport_manager', 'fleet_officer'];
  if (!allowed.includes(req.user.role_name)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    await pool.query(
      `INSERT IGNORE INTO contact_message_reads (message_id, user_id)
       SELECT id, ? FROM contact_messages m
       WHERE m.id NOT IN (SELECT message_id FROM contact_message_reads WHERE user_id = ?)
         AND m.id NOT IN (SELECT message_id FROM contact_message_deletes WHERE user_id = ?)`,
      [req.user.user_id, req.user.user_id, req.user.user_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark all as read' });
  }
});

// DELETE /api/contact/:id — delete a message
router.delete('/:id', authenticate, async (req, res) => {
  const allowed = ['transport_manager', 'fleet_officer'];
  if (!allowed.includes(req.user.role_name)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    await pool.query(
      'INSERT IGNORE INTO contact_message_deletes (message_id, user_id) VALUES (?, ?)',
      [req.params.id, req.user.user_id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to hide message' });
  }
});

module.exports = router;
