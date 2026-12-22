// Cơ sở dữ liệu giả chỉ dùng khi kiểm tra API, không dùng trong Docker.
export function createMemoryPool() {
  const users = [];
  const sessions = [];
  const registrations = [];
  let unavailable = false;

  async function execute(sql, values = []) {
    if (unavailable) throw Object.assign(new Error('database unavailable'), { code: 'TEST_DB_DOWN' });
    const query = sql.replace(/\s+/g, ' ').trim();
    if (query.startsWith('INSERT INTO users')) {
      const [fullName, email, passwordHash] = values;
      if (users.some((user) => user.email === email)) {
        throw Object.assign(new Error('duplicate email'), { code: 'ER_DUP_ENTRY' });
      }
      const user = { id: users.length + 1, full_name: fullName, email, password_hash: passwordHash };
      users.push(user);
      return [{ insertId: user.id }];
    }
    if (query.startsWith('SELECT id, full_name, email, password_hash FROM users')) {
      return [users.filter((user) => user.email === values[0])];
    }
    if (query.startsWith('INSERT INTO sessions')) {
      sessions.push({ user_id: values[0], token_hash: values[1], expires_at: values[2] });
      return [{ insertId: sessions.length }];
    }
    if (query.startsWith('SELECT users.id, users.full_name, users.email FROM sessions')) {
      const session = sessions.find((item) => item.token_hash === values[0] && item.expires_at > new Date());
      const user = session && users.find((item) => item.id === session.user_id);
      return [user ? [{ id: user.id, full_name: user.full_name, email: user.email }] : []];
    }
    if (query.startsWith('DELETE FROM sessions')) {
      const index = sessions.findIndex((item) => item.token_hash === values[0]);
      if (index !== -1) sessions.splice(index, 1);
      return [{ affectedRows: index === -1 ? 0 : 1 }];
    }
    if (query.startsWith('INSERT INTO registrations')) {
      registrations.push(values);
      return [{ insertId: registrations.length }];
    }
    throw new Error(`Unexpected SQL in test: ${query}`);
  }

  return {
    users,
    sessions,
    registrations,
    execute,
    query: async () => { if (unavailable) throw new Error('database unavailable'); return [[{ 1: 1 }]]; },
    setUnavailable(value) { unavailable = value; }
  };
}
