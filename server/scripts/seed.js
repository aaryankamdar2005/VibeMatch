const bcrypt = require('bcryptjs');
const { env, validateServerEnv } = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Event = require('../src/models/Event');

const CITY_PRESETS = {
  bengaluru: [
    {
      name: 'Asha Demo',
      email: 'demo1@example.com',
      addressText: 'Indiranagar 100ft Rd, Bengaluru',
      coordinates: [77.6408, 12.9784],
      interests: ['coffee', 'books', 'art'],
      budget: 'medium',
    },
    {
      name: 'Ravi Demo',
      email: 'demo2@example.com',
      addressText: 'Koramangala 4th Block, Bengaluru',
      coordinates: [77.6245, 12.9352],
      interests: ['coffee', 'food', 'board_games'],
      budget: 'medium',
    },
    {
      name: 'Meera Demo',
      email: 'demo3@example.com',
      addressText: 'Malleshwaram 8th Cross, Bengaluru',
      coordinates: [77.5713, 13.0031],
      interests: ['nature', 'dessert', 'coffee'],
      budget: 'low',
    },
    {
      name: 'Kabir Demo',
      email: 'demo4@example.com',
      addressText: 'Jayanagar 4th Block, Bengaluru',
      coordinates: [77.5838, 12.9299],
      interests: ['food', 'street_food', 'nightlife'],
      budget: 'high',
    },
  ],
  london: [
    {
      name: 'Alice Demo',
      email: 'demo1@example.com',
      addressText: 'Camden Town, London',
      coordinates: [-0.1426, 51.539],
      interests: ['coffee', 'books', 'art'],
      budget: 'medium',
    },
    {
      name: 'Ben Demo',
      email: 'demo2@example.com',
      addressText: 'Shoreditch, London',
      coordinates: [-0.0754, 51.5246],
      interests: ['coffee', 'food', 'board_games'],
      budget: 'medium',
    },
    {
      name: 'Chloe Demo',
      email: 'demo3@example.com',
      addressText: 'Notting Hill, London',
      coordinates: [-0.2054, 51.5096],
      interests: ['nature', 'dessert', 'coffee'],
      budget: 'low',
    },
    {
      name: 'Dan Demo',
      email: 'demo4@example.com',
      addressText: 'Brixton, London',
      coordinates: [-0.1145, 51.4613],
      interests: ['food', 'street_food', 'nightlife'],
      budget: 'high',
    },
  ],
};

async function runSeed() {
  if (env.isProd) {
    console.error('Refusing to run seed script when NODE_ENV=production');
    process.exit(1);
  }

  validateServerEnv();
  await connectDB(env.MONGO_URI);

  const cityKey = (env.SEED_CITY || 'bengaluru').toLowerCase();
  const preset = CITY_PRESETS[cityKey] || CITY_PRESETS.bengaluru;
  const demoEmails = preset.map((u) => u.email);

  // Clean up prior demo users & sample events so the seed script is safe to re-run
  const oldDemoUsers = await User.find({ email: { $in: demoEmails } }).select('_id');
  const oldIds = oldDemoUsers.map((u) => u._id);
  if (oldIds.length > 0) {
    await Event.deleteMany({ organizer: { $in: oldIds } });
    await User.deleteMany({ _id: { $in: oldIds } });
  }

  const passwordHash = await bcrypt.hash('DemoPass123!', 10);

  const createdUsers = await User.insertMany(
    preset.map((u) => ({
      name: u.name,
      email: u.email,
      passwordHash,
      home: {
        addressText: u.addressText,
        location: { type: 'Point', coordinates: u.coordinates },
      },
      interests: u.interests,
      budget: u.budget,
      friends: [],
    }))
  );

  // Connect all 4 demo users mutually
  const allIds = createdUsers.map((u) => u._id);
  await Promise.all(
    createdUsers.map((u) =>
      User.updateOne(
        { _id: u._id },
        { $set: { friends: allIds.filter((id) => id.toString() !== u._id.toString()) } }
      )
    )
  );

  const [u1, u2, u3] = createdUsers;
  const sampleEvent = await Event.create({
    title: 'Weekend Coffee & Catchup',
    organizer: u1._id,
    scheduledFor: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    status: 'draft',
    participants: [
      {
        user: u1._id,
        name: u1.name,
        addressText: u1.home.addressText,
        location: u1.home.location,
        interests: u1.interests,
        status: 'confirmed',
      },
      {
        user: u2._id,
        name: u2.name,
        addressText: u2.home.addressText,
        location: u2.home.location,
        interests: u2.interests,
        status: 'confirmed',
      },
      {
        user: u3._id,
        name: u3.name,
        addressText: '',
        interests: u3.interests,
        status: 'invited',
      },
      {
        user: null,
        name: 'Sam (Guest)',
        addressText: preset[3].addressText,
        location: { type: 'Point', coordinates: preset[3].coordinates },
        interests: ['coffee', 'food'],
        status: 'confirmed',
      },
    ],
  });

  console.log(`Seeded ${createdUsers.length} demo users (city=${cityKey}) and event "${sampleEvent.title}"`);
  console.log('Demo login credentials: demo1@example.com / DemoPass123! (through demo4@example.com)');

  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
