import express from 'express';
import { createAuthRouter } from './auth.mjs';

const availableModels = new Set(['AURA One', 'AURA City', 'Tư vấn thêm']);

// Truyền pool từ bên ngoài giúp tách phần API và phần kết nối MySQL.
export function createApp(pool) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));
  app.use('/api/auth', createAuthRouter(pool));

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      console.error('Không thể kết nối MySQL:', error.message);
      res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  app.post('/api/registrations', async (req, res) => {
    const body = req.body || {};
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const carModel = typeof body.carModel === 'string' ? body.carModel.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const phoneDigits = phone.replace(/\D/g, '');

    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ message: 'Vui lòng nhập họ tên từ 2 đến 100 ký tự.' });
    }
    if (!/^[\d+()\s.-]+$/.test(phone) || phone.length > 20 || phoneDigits.length < 9 || phoneDigits.length > 13) {
      return res.status(400).json({ message: 'Vui lòng nhập số điện thoại hợp lệ.' });
    }
    if (!availableModels.has(carModel)) {
      return res.status(400).json({ message: 'Vui lòng chọn dòng xe hoặc yêu cầu tư vấn.' });
    }
    if (message.length > 500) {
      return res.status(400).json({ message: 'Lời nhắn tối đa 500 ký tự.' });
    }
    if (body.consent !== true) {
      return res.status(400).json({ message: 'Vui lòng đồng ý để cửa hàng liên hệ với bạn.' });
    }

    try {
      // Dùng placeholders để các giá trị được truyền riêng khỏi câu lệnh SQL.
      const [result] = await pool.execute(
        'INSERT INTO registrations (full_name, phone, car_model, message, consent) VALUES (?, ?, ?, ?, ?)',
        [fullName, phone, carModel, message, 1]
      );
      return res.status(201).json({ message: 'Thông tin của bạn đã được gửi thành công.', id: result.insertId });
    } catch (error) {
      console.error('Không thể lưu đăng ký:', error.message);
      return res.status(503).json({ message: 'Hiện chưa thể lưu thông tin. Vui lòng thử lại sau.' });
    }
  });

  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Dữ liệu gửi lên không hợp lệ.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Dữ liệu gửi lên quá lớn.' });
    console.error('Lỗi API:', error.message);
    return res.status(500).json({ message: 'Đã có lỗi xảy ra. Vui lòng thử lại sau.' });
  });

  return app;
}
