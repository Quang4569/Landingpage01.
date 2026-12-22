import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

async function authRequest(path, body) {
  const response = await fetch(`/api/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.');
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/me', { credentials: 'same-origin', signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Không thể kiểm tra tài khoản.');
        return response.json();
      })
      .then((data) => setUser(data.user))
      .catch((error) => {
        if (error.name !== 'AbortError') setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });
    return () => controller.abort();
  }, []);

  async function signIn(values) {
    const data = await authRequest('login', values);
    setUser(data.user);
  }

  async function register(values) {
    await authRequest('register', values);
  }

  async function signOut() {
    await authRequest('logout', {});
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, checking, signIn, signOut, register }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth cần nằm trong AuthProvider');
  return value;
}
