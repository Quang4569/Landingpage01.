import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { randomBytes, createHash } from 'node:crypto';

const COOKIE_NAME = 'aura_auth_demo';
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function isValidPassword(value) {
  return typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value, 'utf8') <= 72;
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function publicUser(user) {
  return { id: user.id, fullName: user.full_name, email: user.email };
}

export function createAuthRouter(pool) {
  const router = express.Router();
  const cookieBase = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/'
  };

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Bạn đã thử nhiều lần. Vui lòng đợi và thử lại sau.' }
  });

  router.use(cookieParser());

  // Đăng ký chỉ tạo tài khoản; người dùng đăng nhập ở bước tiếp theo.
  router.post('/register', authLimiter, async (req, res) => {
    const body = req.body || {};
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = normalizeEmail(body.email);
    const password = body.password;

    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ message: 'Họ tên cần từ 2 đến 100 ký tự.' });
    }
    if (email.length > 254 || !emailPattern.test(email)) {
      return res.status(400).json({ message: 'Vui lòng nhập email hợp lệ.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ message: 'Mật khẩu cần ít nhất 8 ký tự và không được quá dài.' });
    }

    try {
      const passwordHash = await bcrypt.hash(password, 12);
      await pool.execute(
        'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
        [fullName, email, passwordHash]
      );
      return res.status(201).json({ message: 'Tạo tài khoản thành công. Bạn hãy đăng nhập.' });
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'Email này đã có tài khoản. Bạn hãy đăng nhập.' });
      }
      console.error('Không thể tạo tài khoản:', error.code || error.message);
      return res.status(503).json({ message: 'Chưa thể tạo tài khoản. Vui lòng thử lại sau.' });
    }
  });

  router.post('/login', authLimiter, async (req, res) => {
    const body = req.body || {};
    const email = normalizeEmail(body.email);
    const password = body.password;
    if (email.length > 254 || !emailPattern.test(email) || !isValidPassword(password)) {
      return res.status(400).json({ message: 'Vui lòng kiểm tra email và mật khẩu.' });
    }

    try {
      const [rows] = await pool.execute(
        'SELECT id, full_name, email, password_hash FROM users WHERE email = ? LIMIT 1',
        [email]
      );
      const user = rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
      }
      const token = randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
      await pool.execute(
        'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
        [user.id, hashToken(token), expiresAt]
      );
      res.cookie(COOKIE_NAME, token, { ...cookieBase, maxAge: SESSION_DURATION_MS });
      return res.json({ message: 'Đăng nhập thành công.', user: publicUser(user) });
    } catch (error) {
      console.error('Không thể đăng nhập:', error.code || error.message);
      return res.status(503).json({ message: 'Chưa thể đăng nhập. Vui lòng thử lại sau.' });
    }
  });

  router.get('/me', async (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
      return res.json({ user: null });
    }
    try {
      const [rows] = await pool.execute(
        `SELECT users.id, users.full_name, users.email
         FROM sessions INNER JOIN users ON users.id = sessions.user_id
         WHERE sessions.token_hash = ? AND sessions.expires_at > UTC_TIMESTAMP() LIMIT 1`,
        [hashToken(token)]
      );
      if (!rows[0]) {
        res.clearCookie(COOKIE_NAME, cookieBase);
        return res.json({ user: null });
      }
      return res.json({ user: publicUser(rows[0]) });
    } catch (error) {
      console.error('Không thể kiểm tra phiên:', error.code || error.message);
      return res.status(503).json({ message: 'Chưa thể kiểm tra tài khoản. Vui lòng thử lại sau.' });
    }
  });

  router.post('/logout', async (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    try {
      if (typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)) {
        await pool.execute('DELETE FROM sessions WHERE token_hash = ?', [hashToken(token)]);
      }
      res.clearCookie(COOKIE_NAME, cookieBase);
      return res.json({ message: 'Đã đăng xuất.' });
    } catch (error) {
      console.error('Không thể đăng xuất:', error.code || error.message);
      return res.status(503).json({ message: 'Chưa thể đăng xuất. Vui lòng thử lại sau.' });
    }
  });

  return router;
}
