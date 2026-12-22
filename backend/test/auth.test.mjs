import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.mjs';
import { createMemoryPool } from './memory-pool.mjs';

async function withApi(run) {
  const pool = createMemoryPool();
  const server = createApp(pool).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api/auth`;
  try { await run(base, pool); }
  finally { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

async function post(base, path, body, cookie) {
  return fetch(`${base}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body)
  });
}

const person = { fullName: 'Nguyễn Văn An', email: 'AN@example.com', password: 'Matkhau123' };

test('đăng ký, đăng nhập, duy trì phiên và đăng xuất', async () => {
  await withApi(async (base, pool) => {
    let response = await post(base, 'register', person);
    assert.equal(response.status, 201);
    assert.equal(pool.users[0].email, 'an@example.com');
    assert.notEqual(pool.users[0].password_hash, person.password);
    assert.equal(await bcrypt.compare(person.password, pool.users[0].password_hash), true);

    response = await post(base, 'login', { email: person.email, password: person.password });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.deepEqual(result.user, { id: 1, fullName: person.fullName, email: 'an@example.com' });
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    const cookie = setCookie.split(';')[0];
    assert.equal(pool.sessions.length, 1);
    assert.notEqual(pool.sessions[0].token_hash, cookie.split('=')[1]);

    response = await fetch(`${base}/me`, { headers: { Cookie: cookie } });
    assert.deepEqual((await response.json()).user, result.user);

    response = await post(base, 'logout', {}, cookie);
    assert.equal(response.status, 200);
    assert.equal(pool.sessions.length, 0);
    response = await fetch(`${base}/me`, { headers: { Cookie: cookie } });
    assert.equal((await response.json()).user, null);
  });
});

test('từ chối dữ liệu không hợp lệ, email trùng và mật khẩu không đúng', async () => {
  await withApi(async (base, pool) => {
    assert.equal((await post(base, 'register', { ...person, fullName: ' ' })).status, 400);
    assert.equal((await post(base, 'register', { ...person, email: 'sai' })).status, 400);
    assert.equal((await post(base, 'register', { ...person, password: '123' })).status, 400);
    assert.equal((await post(base, 'register', { ...person, password: 'ậ'.repeat(30) })).status, 400);
    assert.equal(pool.users.length, 0);
    assert.equal((await post(base, 'register', person)).status, 201);
    assert.equal((await post(base, 'register', { ...person, email: 'an@example.com' })).status, 409);
    assert.equal((await post(base, 'login', { email: person.email, password: 'matkhausa1' })).status, 401);
    assert.equal(pool.sessions.length, 0);
  });
});

test('không giữ phiên khi phiên hết hạn và báo lỗi khi cơ sở dữ liệu ngừng', async () => {
  await withApi(async (base, pool) => {
    await post(base, 'register', person);
    const login = await post(base, 'login', { email: person.email, password: person.password });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    pool.sessions[0].expires_at = new Date(0);
    let response = await fetch(`${base}/me`, { headers: { Cookie: cookie } });
    assert.equal((await response.json()).user, null);
    pool.setUnavailable(true);
    response = await post(base, 'login', { email: person.email, password: person.password });
    assert.equal(response.status, 503);
  });
});
