import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from './AuthContext.jsx';
import './auth.css';

function Logo() {
  return (
    <Link className="brand brand-light auth-brand" to="/" aria-label="AURA DRIVE - về trang chủ">
      <svg className="brand-symbol" viewBox="0 0 34 34" fill="none" aria-hidden="true">
        <path d="M3 27.5 17 5l14 22.5M10.3 22h13.4" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span>AURA <small>DRIVE</small></span>
    </Link>
  );
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, checking, signIn, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [fields, setFields] = useState({ fullName: '', email: '', password: '', confirmation: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function handleChange(event) {
    setFields((previous) => ({ ...previous, [event.target.name]: event.target.value }));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (isRegister && fields.password !== fields.confirmation) {
      setError('Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setBusy(true);
    try {
      if (isRegister) {
        await register({ fullName: fields.fullName, email: fields.email, password: fields.password });
        navigate('/dang-nhap', {
          replace: true,
          state: { notice: 'Tạo tài khoản thành công. Bạn hãy đăng nhập.' }
        });
      } else {
        await signIn({ email: fields.email, password: fields.password });
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err instanceof TypeError ? 'Không thể kết nối. Vui lòng thử lại sau.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!checking && user) return <Navigate to="/" replace />;

  return (
    <div className="auth-shell">
      <aside className="auth-cover">
        <img src="/aura-road.png" alt="" />
        <div className="auth-cover-shade" />
        <div className="auth-cover-content">
          <Logo />
          <div className="auth-cover-copy">
            <p className="overline hero-overline"><span /> AURA DRIVE</p>
            <h2>Mỗi hành trình<br/><i>một cảm hứng mới.</i></h2>
            <p>Chào mừng bạn đến với không gian dành cho những chuyến đi đáng nhớ.</p>
          </div>
          {/*<span className="auth-cover-foot">HÀNH TRÌNH BẮT ĐẦU TỪ BẠN</span>*/}
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-main-inner">
          <Link className="auth-back" to="/">← <span>Về trang chủ</span></Link>
          <div className="auth-card">
            <p className="overline"><span className="overline-dash" /> AURA DRIVE / TÀI KHOẢN</p>
            <h1>{isRegister ? 'Tạo tài khoản' : 'Chào mừng trở lại'}</h1>
            <p className="auth-intro">
              {isRegister ? 'Bắt đầu hành trình của bạn cùng AURA.' : 'Đăng nhập để tiếp tục hành trình cùng AURA.'}
            </p>

            {location.state?.notice && !isRegister && <div className="auth-notice" role="status">{location.state.notice}</div>}
            <form className="account-form" onSubmit={handleSubmit}>
              {isRegister && (
                <label className="field">
                  <span>Họ và tên <b>*</b></span>
                  <input name="fullName" value={fields.fullName} onChange={handleChange} placeholder="Nhập họ và tên" autoComplete="name" minLength="2" maxLength="100" required />
                </label>
              )}
              <label className="field">
                <span>Email <b>*</b></span>
                <input name="email" type="email" value={fields.email} onChange={handleChange} placeholder="ban@example.com" autoComplete="email" maxLength="254" required />
              </label>
              <label className="field">
                <span>Mật khẩu <b>*</b></span>
                <input name="password" type="password" value={fields.password} onChange={handleChange} placeholder={isRegister ? 'Tối thiểu 8 ký tự' : 'Nhập mật khẩu'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength="8" maxLength="72" required />
                {isRegister && <small className="password-hint">Mật khẩu cần có ít nhất 8 ký tự.</small>}
              </label>
              {isRegister && (
                <label className="field">
                  <span>Nhập lại mật khẩu <b>*</b></span>
                  <input name="confirmation" type="password" value={fields.confirmation} onChange={handleChange} placeholder="Nhập lại mật khẩu" autoComplete="new-password" minLength="8" maxLength="72" required />
                </label>
              )}
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="button button-dark auth-submit" type="submit" disabled={busy || checking}>
                <span>{busy ? 'Đang xử lý...' : isRegister ? 'Đăng ký' : 'Đăng nhập'}</span><span aria-hidden="true">↗</span>
              </button>
            </form>
            <p className="auth-switch">
              {isRegister ? 'Đã có tài khoản?' : 'Bạn chưa có tài khoản?'}{' '}
              <Link to={isRegister ? '/dang-nhap' : '/dang-ky'}>{isRegister ? 'Đăng nhập' : 'Đăng ký ngay'}</Link>
            </p>
          </div>
          <p className="auth-bottom">© AURA DRIVE — LANDING PAGE MẪU</p>
        </div>
      </main>
    </div>
  );
}
