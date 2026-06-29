const express = require('express');
const router = express.Router();
const { pool } = require('../db');

router.get('/', async (req, res) => {
  const [accounts] = await pool.execute(
    'SELECT * FROM accounts ORDER BY id'
  );
  res.render('accounts', { accounts });
});

router.post('/', async (req, res) => {
  const { name, balance } = req.body;
  await pool.execute(
    'INSERT INTO accounts (name, balance) VALUES (?, ?)',
    [name, balance || 0]
  );
  res.redirect('/accounts');
});

router.post('/:id/delete', async (req, res) => {
  try {
    await pool.execute('DELETE FROM accounts WHERE id = ?', [req.params.id]);
  } catch (err) {
    console.error('删除账户失败（可能有交易关联）:', err.message);
  }
  res.redirect('/accounts');
});

module.exports = router;
