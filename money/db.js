const mysql = require('mysql2/promise');
const config = require('./config');

const pool = mysql.createPool(config);

const PRESET_CATEGORIES = [
  // 支出
  { name: '餐饮', type: 'expense', icon: '🍔' },
  { name: '交通', type: 'expense', icon: '🚇' },
  { name: '购物', type: 'expense', icon: '🛒' },
  { name: '娱乐', type: 'expense', icon: '🎮' },
  { name: '居住', type: 'expense', icon: '🏠' },
  { name: '医疗', type: 'expense', icon: '💊' },
  { name: '通讯', type: 'expense', icon: '📱' },
  { name: '服饰', type: 'expense', icon: '👔' },
  { name: '日用', type: 'expense', icon: '🧴' },
  { name: '其他支出', type: 'expense', icon: '💸' },
  // 收入
  { name: '工资', type: 'income', icon: '💰' },
  { name: '兼职', type: 'income', icon: '💼' },
  { name: '理财', type: 'income', icon: '📈' },
  { name: '红包', type: 'income', icon: '🧧' },
  { name: '其他收入', type: 'income', icon: '📥' },
];

async function initDB() {
  const conn = await pool.getConnection();
  try {
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        balance DECIMAL(12,2) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL,
        type ENUM('income','expense') NOT NULL,
        icon VARCHAR(10),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        amount DECIMAL(12,2) NOT NULL,
        type ENUM('income','expense') NOT NULL,
        category_id INT NOT NULL,
        account_id INT NOT NULL,
        date DATE NOT NULL,
        note VARCHAR(200),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id),
        FOREIGN KEY (account_id) REFERENCES accounts(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // 初始化预设分类（幂等，通过 name+type 去重）
    const [existing] = await conn.execute('SELECT COUNT(*) AS cnt FROM categories');
    if (existing[0].cnt === 0) {
      for (const cat of PRESET_CATEGORIES) {
        await conn.execute(
          'INSERT INTO categories (name, type, icon) VALUES (?, ?, ?)',
          [cat.name, cat.type, cat.icon]
        );
      }
    }

    // 初始化默认账户
    const [accts] = await conn.execute('SELECT COUNT(*) AS cnt FROM accounts');
    if (accts[0].cnt === 0) {
      await conn.execute("INSERT INTO accounts (name, balance) VALUES ('现金', 0)");
      await conn.execute("INSERT INTO accounts (name, balance) VALUES ('银行卡', 0)");
      await conn.execute("INSERT INTO accounts (name, balance) VALUES ('支付宝', 0)");
    }

    console.log('数据库初始化完成');
  } finally {
    conn.release();
  }
}

module.exports = { pool, initDB };
