const express = require('express');
const router = express.Router();
const { pool } = require('../db');

router.get('/', async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);

  // 当月按分类汇总
  const [categorySummary] = await pool.execute(
    `SELECT c.name, c.icon, c.type, COALESCE(SUM(t.amount), 0) AS total
     FROM categories c
     LEFT JOIN transactions t ON c.id = t.category_id
       AND DATE_FORMAT(t.date, '%Y-%m') = ?
     GROUP BY c.id, c.name, c.icon, c.type
     ORDER BY c.type, total DESC`,
    [month]
  );

  // 当月收支总计
  const [totals] = await pool.execute(
    `SELECT type, COALESCE(SUM(amount), 0) AS total
     FROM transactions
     WHERE DATE_FORMAT(date, '%Y-%m') = ?
     GROUP BY type`,
    [month]
  );

  let incomeTotal = 0, expenseTotal = 0;
  for (const t of totals) {
    if (t.type === 'income') incomeTotal = Number(t.total);
    else expenseTotal = Number(t.total);
  }

  // 近6个月趋势
  const [monthlyTrend] = await pool.execute(
    `SELECT DATE_FORMAT(date, '%Y-%m') AS month,
       SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
       SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expense
     FROM transactions
     WHERE date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
     GROUP BY DATE_FORMAT(date, '%Y-%m')
     ORDER BY month`
  );

  res.render('report', {
    month,
    categorySummary,
    incomeTotal,
    expenseTotal,
    monthlyTrend,
  });
});

module.exports = router;
