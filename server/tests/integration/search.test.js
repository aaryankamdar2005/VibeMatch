const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const { overpassCache } = require('../../src/services/overpassService');
const { geocodeCache } = require('../../src/services/geocodeService');

let mongod;
const originalFetch = global.fetch;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  global.fetch = originalFetch;
  overpassCache.clear();
  geocodeCache.clear();
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  global.fetch = originalFetch;
  await mongoose.disconnect();
  await mongod.stop();
});

async function setupOrganizerWithEvent() {
  const reg = await request(app).post('/api/auth/register').send({
    name: 'Asha',
    email: 'asha@example.com',
    password: 'password123',
  });
  const token = reg.body.token;

  await request(app)
    .patch('/api/users/me')
    .set('Authorization', `Bearer ${token}`)
    .send({
      home: {
        addressText: 'Indiranagar',
        location: { type: 'Point', coordinates: [77.64, 12.978] },
      },
      interests: ['coffee', 'food'],
    });

  const ev = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send({ title: 'Search Test Event' });

  return { token, eventId: ev.body.event._id };
}

describe('Search integration (mocked external APIs)', () => {
  test('returns 422 with fewer than 2 confirmed located participants', async () => {
    const { token, eventId } = await setupOrganizerWithEvent();
    const res = await request(app)
      .post(`/api/events/${eventId}/search`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  test('returns 422 when group is too spread out (>60km from center)', async () => {
    const { token, eventId } = await setupOrganizerWithEvent();

    await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Far Guest',
        addressText: 'Mysuru',
        location: { type: 'Point', coordinates: [76.639, 12.295] },
        interests: ['coffee'],
      });

    const res = await request(app)
      .post(`/api/events/${eventId}/search`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  test('runs search pipeline with OSRM and stores results', async () => {
    const { token, eventId } = await setupOrganizerWithEvent();

    await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Guest 1',
        addressText: 'Koramangala',
        location: { type: 'Point', coordinates: [77.62, 12.935] },
        interests: ['coffee'],
      });

    global.fetch = async (url) => {
      if (String(url).includes('overpass-api.de')) {
        return {
          ok: true,
          json: async () => ({
            elements: [
              {
                type: 'node',
                id: 1,
                lat: 12.96,
                lon: 77.63,
                tags: { name: 'Mock Cafe', amenity: 'cafe', opening_hours: '08:00-22:00' },
              },
            ],
          }),
        };
      }
      if (String(url).includes('router.project-osrm.org')) {
        return {
          ok: true,
          json: async () => ({
            code: 'Ok',
            durations: [[600], [660]],
          }),
        };
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    };

    const res = await request(app)
      .post(`/api/events/${eventId}/search`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.results.routingSource).toBe('osrm');
    expect(res.body.results.winnerRef).toBe('node/1');
    expect(res.body.results.candidates[0].name).toBe('Mock Cafe');

    const stored = await request(app)
      .get(`/api/events/${eventId}/results`)
      .set('Authorization', `Bearer ${token}`);
    expect(stored.status).toBe(200);
    expect(stored.body.results.winnerRef).toBe('node/1');
  });

  test('falls back to estimated routing when OSRM fails', async () => {
    const { token, eventId } = await setupOrganizerWithEvent();

    await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Guest 1',
        addressText: 'Koramangala',
        location: { type: 'Point', coordinates: [77.62, 12.935] },
        interests: ['coffee'],
      });

    global.fetch = async (url) => {
      if (String(url).includes('overpass-api.de')) {
        return {
          ok: true,
          json: async () => ({
            elements: [
              {
                type: 'node',
                id: 1,
                lat: 12.96,
                lon: 77.63,
                tags: { name: 'Mock Cafe', amenity: 'cafe' },
              },
            ],
          }),
        };
      }
      if (String(url).includes('router.project-osrm.org')) {
        return { ok: false, status: 503 };
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    };

    const res = await request(app)
      .post(`/api/events/${eventId}/search`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.results.routingSource).toBe('estimated');
    expect(res.body.results.candidates).toHaveLength(1);
  });

  test('returns 502 when Overpass fails', async () => {
    const { token, eventId } = await setupOrganizerWithEvent();

    await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Guest 1',
        addressText: 'Koramangala',
        location: { type: 'Point', coordinates: [77.62, 12.935] },
        interests: ['coffee'],
      });

    global.fetch = async () => ({ ok: false, status: 504 });

    const res = await request(app)
      .post(`/api/events/${eventId}/search`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(502);
  });

  test('falls back to Nominatim POI search when Overpass fails', async () => {
    const { token, eventId } = await setupOrganizerWithEvent();

    await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Guest 1',
        addressText: 'Koramangala',
        location: { type: 'Point', coordinates: [77.62, 12.935] },
        interests: ['coffee'],
      });

    global.fetch = async (url) => {
      if (String(url).includes('overpass-api.de')) {
        return { ok: false, status: 502 };
      }
      if (String(url).includes('nominatim.openstreetmap.org')) {
        return {
          ok: true,
          json: async () => [
            {
              osm_type: 'node',
              osm_id: 99,
              name: 'Fallback Cafe',
              lat: '12.96',
              lon: '77.63',
              extratags: { opening_hours: '09:00-22:00' },
            },
          ],
        };
      }
      if (String(url).includes('router.project-osrm.org')) {
        return { ok: true, json: async () => ({ code: 'Ok', durations: [[500], [520]] }) };
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    };

    const res = await request(app)
      .post(`/api/events/${eventId}/search`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.results.candidates[0].name).toBe('Fallback Cafe');
  });

  test('plan-chat suggests a plan and custom plan overrides profile interests during search', async () => {
    const { token, eventId } = await setupOrganizerWithEvent();

    await request(app)
      .post(`/api/events/${eventId}/participants`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Guest 1',
        addressText: 'Koramangala',
        location: { type: 'Point', coordinates: [77.62, 12.935] },
        interests: ['coffee'],
      });

    const chatRes = await request(app)
      .post(`/api/events/${eventId}/plan-chat`)
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Let us go to mystery rooms' });

    expect(chatRes.status).toBe(200);
    expect(chatRes.body.suggestedPlan.interests).toEqual(['mystery_rooms']);

    const patchRes = await request(app)
      .patch(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ plan: chatRes.body.suggestedPlan });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.event.plan.mode).toBe('custom');

    global.fetch = async (url) => {
      if (String(url).includes('overpass-api.de')) {
        return {
          ok: true,
          json: async () => ({
            elements: [
              {
                type: 'node',
                id: 50,
                lat: 12.96,
                lon: 77.63,
                tags: { name: 'Cafe Only', amenity: 'cafe' },
              },
              {
                type: 'node',
                id: 51,
                lat: 12.961,
                lon: 77.631,
                tags: { name: 'Mystery Rooms', leisure: 'escape_game' },
              },
            ],
          }),
        };
      }
      if (String(url).includes('router.project-osrm.org')) {
        return {
          ok: true,
          json: async () => ({
            code: 'Ok',
            durations: [
              [500, 520],
              [510, 530],
            ],
          }),
        };
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    };

    const searchRes = await request(app)
      .post(`/api/events/${eventId}/search`)
      .set('Authorization', `Bearer ${token}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.results.candidates).toHaveLength(1);
    expect(searchRes.body.results.candidates[0].name).toBe('Mystery Rooms');
    expect(searchRes.body.results.candidates[0].reasons[0]).toContain('Matches event plan:');
  });
});
