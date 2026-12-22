import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.mjs';

async function withApi(pool, run) {
  const server = createApp(pool).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
  }
}

const validBody = {
  fullName: 'Nguyễn Văn An',
  phone: '0901234567',
  carModel: 'AURA One',
  message: 'Tôi muốn tư vấn.',
  consent: true
};

async function send(base, body) {
  return fetch(`${base}/api/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

test('lưu đăng ký hợp lệ bằng câu lệnh SQL có tham số', async () => {
  const calls = [];
  const pool = { execute: async (...args) => { calls.push(args); return [{ insertId: 7 }]; } };
  await withApi(pool, async (base) => {
    const response = await send(base, { ...validBody, fullName: '  Nguyễn Văn An  ' });
    assert.equal(response.status, 201);
    assert.equal((await response.json()).id, 7);
    assert.match(calls[0][0], /VALUES \(\?, \?, \?, \?, \?\)/);
    assert.deepEqual(calls[0][1], ['Nguyễn Văn An', '0901234567', 'AURA One', 'Tôi muốn tư vấn.', 1]);
  });
});

test('từ chối dữ liệu sai hoặc thiếu đồng ý mà không ghi vào MySQL', async () => {
  let writes = 0;
  const pool = { execute: async () => { writes++; return [{ insertId: 1 }]; } };
  await withApi(pool, async (base) => {
    for (const bad of [
      { ...validBody, fullName: 'A' },
      { ...validBody, phone: 'abc' },
      { ...validBody, carModel: 'không có' },
      { ...validBody, message: 'a'.repeat(501) },
      { ...validBody, consent: false }
    ]) {
      assert.equal((await send(base, bad)).status, 400);
    }
    assert.equal(writes, 0);
  });
});

test('báo lỗi khi không thể lưu dữ liệu', async () => {
  const pool = { execute: async () => { throw new Error('database unavailable'); } };
  await withApi(pool, async (base) => {
    const response = await send(base, validBody);
    assert.equal(response.status, 503);
    assert.match((await response.json()).message, /thử lại/);
  });
});

test('kiểm tra trạng thái phụ thuộc vào kết nối cơ sở dữ liệu', async () => {
  await withApi({ query: async () => [[{ 1: 1 }]] }, async (base) => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).database, 'connected');
  });
  await withApi({ query: async () => { throw new Error('offline'); } }, async (base) => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 503);
    assert.equal((await response.json()).database, 'disconnected');
  });
});
