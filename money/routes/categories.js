const express = require('express');
const router = express.Router();
const { pool } = require('../db');

router.get('/', async (req, res) => {
  const [categories] = await pool.execute(
    'SELECT * FROM categories ORDER BY type, id'
  );
  res.render('categories', { categories });
});

router.post('/', async (req, res) => {
  const { name, type, icon } = req.body;
  await pool.execute(
    'INSERT INTO categories (name, type, icon) VALUES (?, ?, ?)',
    [name, type, icon || '📌']
  );
  res.redirect('/categories');
});

router.post('/:id/delete', async (req, res) => {
  try {
    await pool.execute('DELETE FROM categories WHERE id = ?', [req.params.id]);
  } catch (err) {
    console.error('删除分类失败（可能有交易关联）:', err.message);
  }
  res.redirect('/categories');
});

module.exports = router;
