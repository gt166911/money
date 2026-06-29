const express = require('express');
const path = require('path');
const { initDB } = require('./db');

const transactionsRouter = require('./routes/transactions');
const categoriesRouter = require('./routes/categories');
const accountsRouter = require('./routes/accounts');
const reportRouter = require('./routes/report');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// 模板引擎
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 路由
app.use('/transactions', transactionsRouter);
app.use('/categories', categoriesRouter);
app.use('/accounts', accountsRouter);
app.use('/report', reportRouter);

// 首页重定向
app.get('/', (req, res) => res.redirect('/transactions'));

// 启动
async function start() {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log(`服务已启动: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('启动失败:', err.message);
    process.exit(1);
  }
}

start();
