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

async function createUser(name, email, coords, addressText) {
  const reg = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  await request(app)
    .patch('/api/users/me')
    .set('Authorization', `Bearer ${reg.body.token}`)
    .send({
      home: { addressText, location: { type: 'Point', coordinates: coords } },
      interests: ['coffee'],
    });
  return reg.body;
}

describe('Events integration and authorization', () => {
  test('enforces event access, organizer-only mutations, friend-only invite, privacy, and cap of 8', async () => {
    const asha = await createUser('Asha', 'asha@example.com', [77.64, 12.97], 'Indiranagar');
    const ravi = await createUser('Ravi', 'ravi@example.com', [77.62, 12.93], 'Koramangala');
    const outsider = await createUser('Vikram', 'vikram@example.com', [77.59, 12.97], 'MG Road');

    await request(app)
      .post('/api/friends')
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ email: 'ravi@example.com' });

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ title: 'Weekend Meetup' });
    expect(created.status).toBe(201);
    const eventId = created.body.event._id;
    expect(created.body.event.participants).toHaveLength(1);

    // Non-participant outsider gets 403
    const outsiderGet = await request(app)
      .get(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outsiderGet.status).toBe(403);

    // Adding a non-friend is rejected with 403
    const nonFriendAdd = await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ userId: outsider.user._id });
    expect(nonFriendAdd.status).toBe(403);

    // Adding friend Ravi creates invited entry without exposing coordinates
    const friendAdd = await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({ userId: ravi.user._id });
    expect(friendAdd.status).toBe(201);
    const raviPart = friendAdd.body.event.participants.find((p) => p.user === ravi.user._id);
    expect(raviPart.status).toBe('invited');
    expect(raviPart.location).toBeUndefined();

    // Non-organizer participant cannot update title or delete event
    const raviPatch = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${ravi.token}`)
      .send({ title: 'Renamed' });
    expect(raviPatch.status).toBe(403);

    const raviDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${ravi.token}`);
    expect(raviDelete.status).toBe(403);

    // Ravi confirms -> saved home location becomes active
    const confirm = await request(app)
      .patch(`/api/events/${eventId}/participants/me`)
      .set('Authorization', `Bearer ${ravi.token}`)
      .send({});
    expect(confirm.status).toBe(200);
    const raviConfirmed = confirm.body.event.participants.find((p) => p.user === ravi.user._id);
    expect(raviConfirmed.status).toBe('confirmed');
    expect(raviConfirmed.location.coordinates).toEqual([77.62, 12.93]);

    // Cap of 8 enforced (2 present, add 6 guests, 7th guest rejected with 409)
    for (let i = 1; i <= 6; i += 1) {
      const g = await request(app)
        .post(`/api/events/${eventId}/participants`)
        .set('Authorization', `Bearer ${asha.token}`)
        .send({
          name: `Guest ${i}`,
          addressText: `Street ${i}`,
          location: { type: 'Point', coordinates: [77.6 + i * 0.001, 12.95] },
          interests: ['coffee'],
        });
      expect(g.status).toBe(201);
    }

    const overflow = await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${asha.token}`)
      .send({
        name: 'Guest 7',
        addressText: 'Overflow St',
        location: { type: 'Point', coordinates: [77.61, 12.95] },
        interests: ['coffee'],
      });
    expect(overflow.status).toBe(409);

    // Organizer can delete event
    const del = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${asha.token}`);
    expect(del.status).toBe(200);
  });
});
