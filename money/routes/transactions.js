const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// 列表页
router.get('/', async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7); // YYYY-MM
  const [categories, accounts, transactions] = await Promise.all([
    pool.execute('SELECT * FROM categories ORDER BY type, id'),
    pool.execute('SELECT * FROM accounts ORDER BY id'),
    pool.execute(
      `SELECT t.*, c.name AS category_name, c.icon, a.name AS account_name
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       JOIN accounts a ON t.account_id = a.id
       WHERE DATE_FORMAT(t.date, '%Y-%m') = ?
       ORDER BY t.date DESC, t.id DESC`,
      [month]
    ),
  ]);

  res.render('transactions', {
    month,
    categories: categories[0],
    accounts: accounts[0],
    transactions: transactions[0],
  });
});

// 新增交易
router.post('/', async (req, res) => {
  const { amount, type, category_id, account_id, date, note } = req.body;
  try {
    await pool.execute(
      'INSERT INTO transactions (amount, type, category_id, account_id, date, note) VALUES (?, ?, ?, ?, ?, ?)',
      [amount, type, category_id, account_id, date, note || '']
    );
    // 更新账户余额
    const sign = type === 'income' ? '+' : '-';
    await pool.execute(
      `UPDATE accounts SET balance = balance ${sign} ? WHERE id = ?`,
      [amount, account_id]
    );
  } catch (err) {
    console.error('新增交易失败:', err.message);
  }
  res.redirect(`/transactions?month=${req.body.month || date.slice(0, 7)}`);
});

// 删除交易
router.post('/:id/delete', async (req, res) => {
  const { id } = req.params;
  const { month } = req.body;
  try {
    // 先还原余额
    const [rows] = await pool.execute('SELECT * FROM transactions WHERE id = ?', [id]);
    if (rows.length > 0) {
      const t = rows[0];
      const sign = t.type === 'income' ? '-' : '+';
      await pool.execute(
        `UPDATE accounts SET balance = balance ${sign} ? WHERE id = ?`,
        [t.amount, t.account_id]
      );
      await pool.execute('DELETE FROM transactions WHERE id = ?', [id]);
    }
  } catch (err) {
    console.error('删除交易失败:', err.message);
  }
  res.redirect(`/transactions?month=${month || ''}`);
});

// 编辑表单（HTMX 返回片段）
router.get('/:id/edit', async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT t.*, c.name AS category_name, a.name AS account_name
     FROM transactions t
     JOIN categories c ON t.category_id = c.id
     JOIN accounts a ON t.account_id = a.id
     WHERE t.id = ?`,
    [req.params.id]
  );
  if (rows.length === 0) return res.status(404).send('Not found');

  const [categories, accounts] = await Promise.all([
    pool.execute('SELECT * FROM categories ORDER BY type, id'),
    pool.execute('SELECT * FROM accounts ORDER BY id'),
  ]);

  res.render('partials/transaction-edit', {
    t: rows[0],
    categories: categories[0],
    accounts: accounts[0],
  });
});

// 更新交易
router.post('/:id/update', async (req, res) => {
  const { id } = req.params;
  const { amount, type, category_id, account_id, date, note, old_amount, old_type, old_account_id, month } = req.body;

  try {
    // 还原旧账户余额
    const signOld = old_type === 'income' ? '-' : '+';
    await pool.execute(
      `UPDATE accounts SET balance = balance ${signOld} ? WHERE id = ?`,
      [old_amount, old_account_id]
    );
    // 更新记录
    await pool.execute(
      'UPDATE transactions SET amount=?, type=?, category_id=?, account_id=?, date=?, note=? WHERE id=?',
      [amount, type, category_id, account_id, date, note || '', id]
    );
    // 更新新账户余额
    const signNew = type === 'income' ? '+' : '-';
    await pool.execute(
      `UPDATE accounts SET balance = balance ${signNew} ? WHERE id = ?`,
      [amount, account_id]
    );
  } catch (err) {
    console.error('更新交易失败:', err.message);
  }
  res.redirect(`/transactions?month=${month}`);
});

module.exports = router;
