import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './AuthContext.jsx';
import AuthPage from './Login&Register.jsx';
import Home from './Home.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dang-nhap" element={<AuthPage key="login" mode="login" />} />
          <Route path="/dang-ky" element={<AuthPage key="register" mode="register" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
    // Dùng để quản lý hiển thị cho toàn bộ React.