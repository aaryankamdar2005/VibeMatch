const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const { env } = require('../../src/config/env');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Auth integration', () => {
  test('registers user, hides passwordHash, and rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'Asha@Example.com',
      password: 'password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('asha@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Asha Duplicate',
      email: 'asha@example.com',
      password: 'password123',
    });
    expect(dup.status).toBe(409);
  });

  test('login succeeds with valid credentials and gives identical generic error for wrong password or missing user', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'password123',
    });

    const ok = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'password123',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    expect(ok.body.user.passwordHash).toBeUndefined();

    const wrongPw = await request(app).post('/api/auth/login').send({
      email: 'asha@example.com',
      password: 'wrongpassword',
    });
    const missingUser = await request(app).post('/api/auth/login').send({
      email: 'missing@example.com',
      password: 'wrongpassword',
    });

    expect(wrongPw.status).toBe(401);
    expect(missingUser.status).toBe(401);
    expect(wrongPw.body.error.message).toBe(missingUser.body.error.message);
  });

  test('protected /api/auth/me requires valid non-expired token', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'password123',
    });

    const valid = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(valid.status).toBe(200);
    expect(valid.body.user.passwordHash).toBeUndefined();

    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);

    const expired = jwt.sign({ sub: reg.body.user._id }, env.JWT_SECRET, { expiresIn: -10 });
    const expRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expired}`);
    expect(expRes.status).toBe(401);
  });
});
