import mysql from 'mysql2/promise';
import { createApp } from './app.mjs';

const port = Number(process.env.PORT || 3001); //Dấu hiệu nhận biết Node.js Backend.

// Nhóm kết nối giúp API tái sử dụng các kết nối đến MySQL.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: 'Z',
   allowPublicKeyRetrieval: true            // cho phép lấy khóa công khai từ máy chủ MySQL
});

const app = createApp(pool);
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`API đang chạy ở cổng ${port}`);
});

function shutdown() {
  server.close(() => {
    pool.end().then(() => process.exit(0)).catch(() => process.exit(1));
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
