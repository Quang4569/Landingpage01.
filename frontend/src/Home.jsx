import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from './AuthContext.jsx';

const initialForm = {
  fullName: '',
  phone: '',
  carModel: '',
  message: '',
  consent: false
};

function Arrow({ diagonal = false }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {diagonal ? (
        <path d="M5 19 19 5M8 5h11v11" stroke="currentColor" strokeWidth="1.5" />
      ) : (
        <path d="M3 12h17M14 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" />
      )}
    </svg>
  );
}

function Brand({ light = false }) {
  return (
    <a className={`brand ${light ? 'brand-light' : ''}`} href="#dau-trang" aria-label="AURA DRIVE - về đầu trang">
      <svg className="brand-symbol" viewBox="0 0 34 34" fill="none" aria-hidden="true">
        <path d="M3 27.5 17 5l14 22.5M10.3 22h13.4" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span>AURA <small>DRIVE</small></span>
    </a>
  );
}

const values = [
  { number: '01', title: 'Thiết kế tinh giản', detail: 'Đường nét hiện đại, tạo dấu ấn theo cách riêng.' },
  { number: '02', title: 'Không gian linh hoạt', detail: 'Sẵn sàng cho những chuyến đi cùng người bạn yêu.' },
  { number: '03', title: 'Trải nghiệm cá nhân', detail: 'Khám phá lựa chọn phù hợp với nhịp sống của bạn.' }
];

function RegistrationForm() {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setStatus({ type: '', message: '' });

    try {
      const response = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'Chưa thể gửi thông tin. Vui lòng thử lại sau.');
      setForm(initialForm);
      setStatus({ type: 'success', message: 'Cảm ơn bạn! Thông tin của bạn đã được gửi thành công.' });
    } catch (error) {
      const message = error instanceof TypeError
        ? 'Không thể kết nối. Vui lòng kiểm tra kết nối và thử lại.'
        : error.message;
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <form className="registration-form" onSubmit={handleSubmit}>
      <div className="field-row">
        <label className="field">
          <span>Họ và tên <b>*</b></span>
          <input name="fullName" value={form.fullName} onChange={handleChange} placeholder="Nhập họ và tên" autoComplete="name" minLength="2" maxLength="100" required />
        </label>
        <label className="field">
          <span>Số điện thoại <b>*</b></span>
          <input name="phone" value={form.phone} onChange={handleChange} placeholder="Nhập số điện thoại" type="tel" autoComplete="tel" maxLength="20" required />
        </label>
      </div>
      <label className="field">
        <span>Dòng xe quan tâm <b>*</b></span>
        <select name="carModel" value={form.carModel} onChange={handleChange} required>
          <option value="" disabled>Chọn dòng xe bạn quan tâm</option>
          <option value="AURA One">AURA One</option>
          <option value="AURA City">AURA City</option>
          <option value="Tư vấn thêm">Tư vấn thêm</option>
        </select>
      </label>
      <label className="field">
        <span>Lời nhắn</span>
        <textarea name="message" value={form.message} onChange={handleChange} rows="3" maxLength="500" placeholder="Chia sẻ thêm nhu cầu của bạn" />
      </label>
      <label className="consent">
        <input name="consent" type="checkbox" checked={form.consent} onChange={handleChange} required />
        <span>Tôi đồng ý những yêu cầu trên.</span>
      </label>
      <button className="button button-dark form-button" type="submit" disabled={submitting}>
        <span>{submitting ? 'Đang gửi thông tin...' : 'Gửi yêu cầu lái thử'}</span>
      </button>
      <div className={`form-status ${status.type}`} role={status.type === 'error' ? 'alert' : 'status'} aria-live="polite">
        {status.message}
      </div>
    </form>
  );
}

function AccountMenu() {
  const { user, checking, signOut } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    setError('');
    try {
      await signOut();
    } catch {
      setError('Chưa thể đăng xuất. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="account-nav">
      {checking ? <span className="account-loading">Đang tải...</span> : user ? (
        <>
          <span className="account-name" title={user.fullName}>Chào, {user.fullName}</span>
          <button className="account-logout" type="button" onClick={handleLogout} disabled={busy}>Đăng xuất</button>
        </>
      ) : (
        <>
          <Link className="account-login" to="/dang-nhap">Đăng nhập</Link>
          <Link className="account-signup" to="/dang-ky">Đăng ký</Link>
        </>
      )}
      {error && <span className="account-error" role="alert">{error}</span>}
    </div>
  );
}

export default function Home() {
  return (
    <div id="dau-trang" className="site">
      <header className="site-header">
        <div className="header-inner container">
          <Brand />
          <nav className="main-nav" aria-label="Điều hướng chính">
            <a href="#gioi-thieu">Về AURA</a>
            <a href="#dong-xe">Dòng xe</a>
            <a href="#trai-nghiem">Trải nghiệm</a>
            <a href="#lien-he">Lái thử</a>
          </nav>
          <AccountMenu />
        </div>
      </header>
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <img className="hero-image" src="/aura-road.png" alt="" />
          <div className="hero-shade" />
          <div className="hero-content container">
            <p className="overline hero-overline"><span /> CHÀO MỪNG ĐẾN VỚI AURA DRIVE</p>
            <h1 id="hero-title">Mỗi hành trình<br /><i>một cảm hứng mới.</i></h1>
            <p className="hero-description">Từ những con phố quen đến những chân trời mới, mỗi chuyến đi đều xứng đáng trở nên đặc biệt.</p>
            <div className="hero-actions">
              <a href="#dong-xe" className="button button-light">Khám phá dòng xe <Arrow diagonal /></a>
              <a href="#lien-he" className="hero-text-link">Đăng ký lái thử <Arrow /></a>
            </div>
          </div>
          <div className="hero-bottom container">
            {/*<span className="hero-slide"><span /><span>TỔNG QUAN</span></span>*/}     
            {/*<span className="hero-bottom-copy">HÀNH TRÌNH BẮT ĐẦU TỪ BẠN</span>*/}
            {/*<a href="#gioi-thieu" className="scroll-cue">CUỘN ĐỂ KHÁM PHÁ <span>↓</span></a>*/}
          </div>
        </section>

        <section id="gioi-thieu" className="intro section-padding">
          <div className="container">
            <div className="section-heading">
              <p className="overline"><span className="overline-dash" /> KHỞI ĐẦU THEO CÁCH RIÊNG</p>
              <div className="heading-grid">
                <h2>Không chỉ là một chuyến đi.<br /><i>Đó là hành trình của bạn.</i></h2>
                <p>Chúng tôi tin rằng điều đáng nhớ nhất không chỉ là đích đến, mà còn là cảm giác trên mỗi cung đường.</p>
              </div>
            </div>
            <div className="value-grid">
              {values.map((item) => (
                <article className="value-card" key={item.number}>
                  <span className="value-number">{item.number} /</span>
                  <div><h3>{item.title}</h3><p>{item.detail}</p></div>
                  <Arrow diagonal />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="dong-xe" className="feature-section section-padding">
          <div className="container feature-layout">
            <div className="feature-copy">
              <p className="overline"><span className="overline-dash" /> KHÁM PHÁ AURA</p>
              <h2>Thiết kế cho<br /><i>những điều phía trước.</i></h2>
              <p>Một vẻ ngoài chỉn chu, một không gian dễ chịu và sự tự do để bạn tận hưởng từng khoảnh khắc trên đường.</p>
              <div className="model-tag"><span>AURA ONE</span><small>YOUR JOURNEY, REIMAGINED</small></div>
              <a href="#lien-he" className="inline-link">Tìm hiểu &amp; tư vấn <Arrow diagonal /></a>
            </div>
            <div className="feature-image-wrap">
              <img src="/aura-road.png" alt="Mẫu xe AURA minh họa trên cung đường ven biển" loading="lazy" />
              <div className="image-caption"><span>01 / BỘ SƯU TẬP</span><span>AURA DRIVE</span></div>
            </div>
          </div>
        </section>

        <section id="trai-nghiem" className="journey-section">
          <div className="container journey-content">
            <p className="overline light-overline"><span className="overline-dash" /> YOUR NEXT JOURNEY</p>
            <h2>Đi xa hơn.<br /><i>Cảm nhận nhiều hơn.</i></h2>
            <p>Mỗi hành trình là một câu chuyện. Hãy để AURA đồng hành cùng những câu chuyện tiếp theo của bạn.</p>
            <a href="#lien-he" className="button button-outline">Bắt đầu hành trình <Arrow diagonal /></a>
          </div>
          <span className="journey-giant" aria-hidden="true">AURA</span>
        </section>

        <section id="lien-he" className="contact-section section-padding">
          <div className="container contact-layout">
            <div className="contact-copy">
              <p className="overline"><span className="overline-dash" /> KẾT NỐI CÙNG AURA</p>
              <h2>Sẵn sàng cho chuyến đi tiếp theo?</h2>
              <p>Để lại thông tin và dòng xe quan tâm để gửi yêu cầu lái thử cùng AURA.</p>
            </div>
            <div className="form-card">
              <div className="form-heading"><span>ĐĂNG KÝ LÁI THỬ</span><span>AURA DRIVE</span></div>
              <h2>Hãy để lại lời nhắn.</h2>
              <p className="form-intro">Các mục đánh dấu <b>*</b> là bắt buộc.</p>
              <RegistrationForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-main">
            <div><Brand light /><p>Hành trình theo cách của bạn.</p></div>
            <div className="footer-nav"><a href="#gioi-thieu">Về AURA</a><a href="#dong-xe">Dòng xe</a><a href="#lien-he">Liên hệ</a></div>
          </div>
          <div className="footer-bottom"><span>©AURA DRIVE</span></div>
        </div>
      </footer>
    </div>
  );
}
