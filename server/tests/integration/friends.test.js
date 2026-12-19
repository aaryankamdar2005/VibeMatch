const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');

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

async function registerWithHome(name, email, coordinates, addressText) {
  const reg = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  await request(app)
    .patch('/api/users/me')
    .set('Authorization', `Bearer ${reg.body.token}`)
    .send({
      home: { addressText, location: { type: 'Point', coordinates } },
    });
  return reg.body;
}

describe('Friends integration', () => {
  test('mutual add, rejects self and duplicates, hides coordinates, and removes both sides', async () => {
    const asha = await registerWithHome('Asha', 'asha@example.com', [77.64, 12.97], 'Indiranagar');
    const ravi = await registerWithHome('Ravi', 'ravi@example.com', [77.62, 12.93], 'Koramangala');

    // Reject self
    const selfRes = await request(app)
      .post('/api/friends')
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ email: 'asha@example.com' });
    expect(selfRes.status).toBe(400);

    // Add friend
    const addRes = await request(app)
      .post('/api/friends')
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ email: 'ravi@example.com' });
    expect(addRes.status).toBe(201);
    expect(addRes.body.friend.addressText).toBe('Koramangala');
    expect(addRes.body.friend.location).toBeUndefined();
    expect(addRes.body.friend.home).toBeUndefined();

    // Reject duplicate
    const dupRes = await request(app)
      .post('/api/friends')
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ email: 'ravi@example.com' });
    expect(dupRes.status).toBe(409);

    // Both sides show each other without coordinates
    const ashaFriends = await request(app)
      .get('/api/friends')
      .set('Authorization', `Bearer ${asha.token}`);
    const raviFriends = await request(app)
      .get('/api/friends')
      .set('Authorization', `Bearer ${ravi.token}`);

    expect(ashaFriends.body.friends).toHaveLength(1);
    expect(raviFriends.body.friends).toHaveLength(1);
    expect(ashaFriends.body.friends[0].location).toBeUndefined();
    expect(raviFriends.body.friends[0].addressText).toBe('Indiranagar');

    // Remove deletes both sides
    const delRes = await request(app)
      .delete(`/api/friends/${ravi.user._id}`)
      .set('Authorization', `Bearer ${asha.token}`);
    expect(delRes.status).toBe(200);

    const ashaAfter = await request(app)
      .get('/api/friends')
      .set('Authorization', `Bearer ${asha.token}`);
    const raviAfter = await request(app)
      .get('/api/friends')
      .set('Authorization', `Bearer ${ravi.token}`);
    expect(ashaAfter.body.friends).toHaveLength(0);
    expect(raviAfter.body.friends).toHaveLength(0);
  });
});
