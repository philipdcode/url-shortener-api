process.env.JWT_SECRET = 'test_secret_only_for_automated_tests';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/User');

let mongo;
let aliceToken;
let bobToken;
let adminToken;
let link;

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const register = (name, email) =>
  request(app).post('/api/auth/register').send({ name, email, password: 'Passw0rd123' });

beforeAll(async () => {
  // Use a dedicated test database when provided; otherwise create an ephemeral database.
  if (process.env.MONGO_TEST_URI) {
    await mongoose.connect(process.env.MONGO_TEST_URI);
  } else {
    mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
    await mongoose.connect(mongo.getUri());
  }
}, 600000); // the first run downloads MongoDB, which can take a while

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

describe('Authentication', () => {
  test('registers a user without returning the password', async () => {
    const res = await register('Alice', 'alice@example.com');
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('user');
    expect(res.body.data.user.password).toBeUndefined();
    aliceToken = res.body.data.token;
    bobToken = (await register('Bob', 'bob@example.com')).body.data.token;
  });

  test('rejects a duplicate email', async () => {
    expect((await register('Alice', 'alice@example.com')).status).toBe(409);
  });

  test('rejects invalid input', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('does not let someone register as admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@example.com', password: 'Passw0rd123', role: 'admin' });
    expect(res.status).toBe(400);
  });

  test('logs in, and rejects a wrong password', async () => {
    const good = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'Passw0rd123' });
    const bad = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrong' });
    expect(good.status).toBe(200);
    expect(good.body.data.token).toBeDefined();
    expect(bad.status).toBe(401);
  });

  test('protects private routes', async () => {
    expect((await request(app).get('/api/urls')).status).toBe(401);
    expect((await request(app).get('/api/urls').set(auth('fake'))).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set(auth(aliceToken))).status).toBe(200);
  });
});

describe('Links', () => {
  const create = (data, token = aliceToken) => request(app).post('/api/urls').set(auth(token)).send(data);

  test('creates a short link', async () => {
    const res = await create({ originalUrl: 'https://example.com/page' });
    expect(res.status).toBe(201);
    expect(res.body.data.shortCode).toHaveLength(7);
    link = res.body.data;
  });

  test('enforces the business rules', async () => {
    expect((await create({ originalUrl: 'javascript:alert(1)' })).status).toBe(400);
    expect((await create({ originalUrl: `${env.baseUrl}/abc` })).status).toBe(400);
    expect((await create({ originalUrl: 'https://example.com', customCode: 'health' })).status).toBe(400);
    expect((await create({ originalUrl: 'https://example.com', expiresAt: '2000-01-01' })).status).toBe(400);
    expect((await create({ originalUrl: 'https://example.com', customCode: 'my-link' })).status).toBe(201);
    expect((await create({ originalUrl: 'https://example.com', customCode: 'my-link' })).status).toBe(409);
  });

  test('lists with search and pagination', async () => {
    const res = await request(app).get('/api/urls?search=page&page=1&limit=1').set(auth(aliceToken));
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.pagination.totalRecords).toBe(1);
  });

  test('redirects and counts the click', async () => {
    const res = await request(app).get(`/${link.shortCode}`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('https://example.com/page');

    const stats = await request(app).get(`/api/urls/${link.id}/stats`).set(auth(aliceToken));
    expect(stats.body.data.totalClicks).toBe(1);
    expect(stats.body.data.recentClicks).toHaveLength(1);
    expect(stats.body.data.clicksPerDay[0].clicks).toBe(1);
  });

  test('stops another user from reading, editing or deleting my link', async () => {
    const path = `/api/urls/${link.id}`;
    expect((await request(app).get(path).set(auth(bobToken))).status).toBe(403);
    expect((await request(app).patch(path).set(auth(bobToken)).send({ isActive: false })).status).toBe(403);
    expect((await request(app).delete(path).set(auth(bobToken))).status).toBe(403);
  });

  test('lets the owner disable a link', async () => {
    const res = await request(app).patch(`/api/urls/${link.id}`).set(auth(aliceToken)).send({ isActive: false });
    expect(res.status).toBe(200);
    expect((await request(app).get(`/${link.shortCode}`)).status).toBe(410);
  });

  test('returns clear errors for bad IDs and unknown links', async () => {
    expect((await request(app).get('/api/urls/123').set(auth(aliceToken))).status).toBe(400);
    expect((await request(app).get('/api/urls/000000000000000000000000').set(auth(aliceToken))).status).toBe(404);
    expect((await request(app).get('/nothing-here')).status).toBe(404);
  });
});

describe('Admin', () => {
  test('blocks normal users', async () => {
    expect((await request(app).get('/api/admin/users').set(auth(aliceToken))).status).toBe(403);
  });

  test('lets an admin disable a link that the owner cannot re-enable', async () => {
    adminToken = (await register('Admin', 'admin@example.com')).body.data.token;
    await User.updateOne({ email: 'admin@example.com' }, { $set: { role: 'admin' } });

    expect((await request(app).get('/api/admin/users').set(auth(adminToken))).status).toBe(200);
    expect((await request(app).get('/api/admin/urls').set(auth(adminToken))).status).toBe(200);

    const blocked = await request(app)
      .patch(`/api/admin/urls/${link.id}/status`)
      .set(auth(adminToken))
      .send({ isActive: false });
    expect(blocked.status).toBe(200);

    const retry = await request(app).patch(`/api/urls/${link.id}`).set(auth(aliceToken)).send({ isActive: true });
    expect(retry.status).toBe(403);
  });

  test('owner can delete a link', async () => {
    expect((await request(app).delete(`/api/urls/${link.id}`).set(auth(aliceToken))).status).toBe(200);
    expect((await request(app).get(`/${link.shortCode}`)).status).toBe(404);
  });
});
