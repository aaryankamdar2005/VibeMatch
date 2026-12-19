const bcrypt = require('bcryptjs');
const { env, validateServerEnv } = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const { ALLOWED_AVATARS } = require('../src/constants/interests');
const User = require('../src/models/User');
const Event = require('../src/models/Event');

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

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
  mumbai: [
    {
      name: 'Aarav Demo',
      email: 'demo1@example.com',
      addressText: 'Bandra West, Mumbai',
      coordinates: [72.8305, 19.0596],
      interests: ['coffee', 'dessert', 'art'],
      budget: 'medium',
    },
    {
      name: 'Diya Demo',
      email: 'demo2@example.com',
      addressText: 'Lower Parel, Mumbai',
      coordinates: [72.8286, 18.9977],
      interests: ['coffee', 'food', 'nightlife'],
      budget: 'high',
    },
    {
      name: 'Rohan Demo',
      email: 'demo3@example.com',
      addressText: 'Dadar Shivaji Park, Mumbai',
      coordinates: [72.8397, 19.027],
      interests: ['street_food', 'nature', 'coffee'],
      budget: 'low',
    },
    {
      name: 'Neha Demo',
      email: 'demo4@example.com',
      addressText: 'Powai Hiranandani, Mumbai',
      coordinates: [72.9095, 19.1197],
      interests: ['food', 'board_games', 'movies'],
      budget: 'medium',
    },
    {
      name: 'Ishaan Demo',
      email: 'demo5@example.com',
      addressText: 'Andheri West, Mumbai',
      coordinates: [72.8265, 19.1364],
      interests: ['coffee', 'arcade', 'sports'],
      budget: 'medium',
    },
    {
      name: 'Tara Demo',
      email: 'demo6@example.com',
      addressText: 'Colaba, Mumbai',
      coordinates: [72.8311, 18.9067],
      interests: ['art', 'books', 'coffee'],
      budget: 'high',
    },
  ],
  delhi: [
    {
      name: 'Ananya Demo',
      email: 'demo1@example.com',
      addressText: 'Connaught Place, New Delhi',
      coordinates: [77.2197, 28.6315],
      interests: ['coffee', 'books', 'art'],
      budget: 'medium',
    },
    {
      name: 'Vikram Demo',
      email: 'demo2@example.com',
      addressText: 'Hauz Khas Village, New Delhi',
      coordinates: [77.1945, 28.5535],
      interests: ['coffee', 'nightlife', 'food'],
      budget: 'high',
    },
    {
      name: 'Sana Demo',
      email: 'demo3@example.com',
      addressText: 'Khan Market, New Delhi',
      coordinates: [77.2266, 28.6001],
      interests: ['dessert', 'food', 'coffee'],
      budget: 'medium',
    },
    {
      name: 'Arjun Demo',
      email: 'demo4@example.com',
      addressText: 'Karol Bagh, New Delhi',
      coordinates: [77.1907, 28.6519],
      interests: ['street_food', 'nature', 'sports'],
      budget: 'low',
    },
  ],
  hyderabad: [
    {
      name: 'Karthik Demo',
      email: 'demo1@example.com',
      addressText: 'Jubilee Hills, Hyderabad',
      coordinates: [78.4071, 17.4326],
      interests: ['coffee', 'food', 'art'],
      budget: 'medium',
    },
    {
      name: 'Priya Demo',
      email: 'demo2@example.com',
      addressText: 'Banjara Hills, Hyderabad',
      coordinates: [78.4483, 17.4156],
      interests: ['coffee', 'dessert', 'movies'],
      budget: 'medium',
    },
    {
      name: 'Nikhil Demo',
      email: 'demo3@example.com',
      addressText: 'Madhapur HITEC City, Hyderabad',
      coordinates: [78.3827, 17.4486],
      interests: ['board_games', 'arcade', 'coffee'],
      budget: 'low',
    },
    {
      name: 'Zoya Demo',
      email: 'demo4@example.com',
      addressText: 'Secunderabad Parade Ground, Hyderabad',
      coordinates: [78.4983, 17.4435],
      interests: ['street_food', 'nature', 'food'],
      budget: 'low',
    },
  ],
  pune: [
    {
      name: 'Tanvi Demo',
      email: 'demo1@example.com',
      addressText: 'Koregaon Park, Pune',
      coordinates: [73.8937, 18.5362],
      interests: ['coffee', 'nature', 'dessert'],
      budget: 'medium',
    },
    {
      name: 'Siddharth Demo',
      email: 'demo2@example.com',
      addressText: 'Shivajinagar FC Road, Pune',
      coordinates: [73.8415, 18.5236],
      interests: ['coffee', 'books', 'street_food'],
      budget: 'low',
    },
    {
      name: 'Isha Demo',
      email: 'demo3@example.com',
      addressText: 'Kothrud, Pune',
      coordinates: [73.8077, 18.5074],
      interests: ['food', 'movies', 'sports'],
      budget: 'medium',
    },
    {
      name: 'Dev Demo',
      email: 'demo4@example.com',
      addressText: 'Viman Nagar, Pune',
      coordinates: [73.9143, 18.5679],
      interests: ['nightlife', 'food', 'board_games'],
      budget: 'high',
    },
  ],
  chennai: [
    {
      name: 'Kavya Demo',
      email: 'demo1@example.com',
      addressText: 'Adyar, Chennai',
      coordinates: [80.2565, 13.0012],
      interests: ['coffee', 'books', 'nature'],
      budget: 'medium',
    },
    {
      name: 'Pranav Demo',
      email: 'demo2@example.com',
      addressText: 'T. Nagar, Chennai',
      coordinates: [80.2337, 13.0418],
      interests: ['food', 'street_food', 'movies'],
      budget: 'low',
    },
    {
      name: 'Shruti Demo',
      email: 'demo3@example.com',
      addressText: 'Mylapore, Chennai',
      coordinates: [80.2676, 13.0339],
      interests: ['art', 'coffee', 'dessert'],
      budget: 'medium',
    },
    {
      name: 'Varun Demo',
      email: 'demo4@example.com',
      addressText: 'Anna Nagar, Chennai',
      coordinates: [80.2088, 13.085],
      interests: ['sports', 'food', 'arcade'],
      budget: 'medium',
    },
  ],
  newyork: [
    {
      name: 'Maya Demo',
      email: 'demo1@example.com',
      addressText: 'SoHo, Manhattan, New York',
      coordinates: [-74.0005, 40.7233],
      interests: ['coffee', 'art', 'dessert'],
      budget: 'high',
    },
    {
      name: 'Liam Demo',
      email: 'demo2@example.com',
      addressText: 'Williamsburg, Brooklyn, New York',
      coordinates: [-73.9571, 40.7128],
      interests: ['coffee', 'nightlife', 'food'],
      budget: 'medium',
    },
    {
      name: 'Noah Demo',
      email: 'demo3@example.com',
      addressText: 'Upper West Side, New York',
      coordinates: [-73.9754, 40.7831],
      interests: ['books', 'nature', 'movies'],
      budget: 'medium',
    },
    {
      name: 'Elena Demo',
      email: 'demo4@example.com',
      addressText: 'Astoria, Queens, New York',
      coordinates: [-73.9249, 40.7644],
      interests: ['street_food', 'food', 'board_games'],
      budget: 'low',
    },
  ],
  sanfrancisco: [
    {
      name: 'Chloe Demo',
      email: 'demo1@example.com',
      addressText: 'Mission District, San Francisco',
      coordinates: [-122.4194, 37.7599],
      interests: ['coffee', 'street_food', 'art'],
      budget: 'medium',
    },
    {
      name: 'Ethan Demo',
      email: 'demo2@example.com',
      addressText: 'Hayes Valley, San Francisco',
      coordinates: [-122.4242, 37.7765],
      interests: ['coffee', 'food', 'books'],
      budget: 'high',
    },
    {
      name: 'Grace Demo',
      email: 'demo3@example.com',
      addressText: 'Marina District, San Francisco',
      coordinates: [-122.4368, 37.8015],
      interests: ['nature', 'dessert', 'sports'],
      budget: 'medium',
    },
    {
      name: 'Lucas Demo',
      email: 'demo4@example.com',
      addressText: 'Inner Sunset, San Francisco',
      coordinates: [-122.4648, 37.7634],
      interests: ['board_games', 'nature', 'food'],
      budget: 'low',
    },
  ],
  tokyo: [
    {
      name: 'Yuki Demo',
      email: 'demo1@example.com',
      addressText: 'Shibuya, Tokyo',
      coordinates: [139.7016, 35.658],
      interests: ['coffee', 'arcade', 'movies'],
      budget: 'medium',
    },
    {
      name: 'Kenji Demo',
      email: 'demo2@example.com',
      addressText: 'Shinjuku, Tokyo',
      coordinates: [139.7003, 35.6938],
      interests: ['food', 'nightlife', 'coffee'],
      budget: 'medium',
    },
    {
      name: 'Hana Demo',
      email: 'demo3@example.com',
      addressText: 'Ueno Park, Tokyo',
      coordinates: [139.7745, 35.7141],
      interests: ['nature', 'art', 'books'],
      budget: 'low',
    },
    {
      name: 'Ren Demo',
      email: 'demo4@example.com',
      addressText: 'Ginza, Tokyo',
      coordinates: [139.7671, 35.6717],
      interests: ['dessert', 'food', 'coffee'],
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

  const rawCity = (env.SEED_CITY || 'bengaluru').toLowerCase().replace(/[\s_-]+/g, '');
  const cityKey = CITY_PRESETS[rawCity] ? rawCity : 'bengaluru';
  if (rawCity && !CITY_PRESETS[rawCity]) {
    console.warn(
      `Unknown SEED_CITY="${env.SEED_CITY}", defaulting to "bengaluru". Supported: ${Object.keys(CITY_PRESETS).join(', ')}`
    );
  }
  const emailPrefix = (process.env.SEED_EMAIL_PREFIX || 'demo').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'demo';
  const preset = CITY_PRESETS[cityKey].map((u, idx) => ({
    ...u,
    email: `${emailPrefix}${idx + 1}@example.com`,
  }));
  const demoEmails = preset.map((u) => u.email);

  // Clean up prior demo users & sample events so the seed script is safe to re-run
  const oldDemoUsers = await User.find({ email: { $in: demoEmails } }).select('_id');
  const oldIds = oldDemoUsers.map((u) => u._id);
  if (oldIds.length > 0) {
    await Event.deleteMany({ organizer: { $in: oldIds } });
    await User.deleteMany({ _id: { $in: oldIds } });
  }

  const passwordHash = await bcrypt.hash('DemoPass123!', 10);
  const avatarPool = shuffle(ALLOWED_AVATARS);

  const createdUsers = await User.insertMany(
    preset.map((u, idx) => ({
      name: u.name,
      email: u.email,
      avatar: avatarPool[idx % avatarPool.length],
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
  const cityLabel = cityKey.charAt(0).toUpperCase() + cityKey.slice(1);
  const sampleEvent = await Event.create({
    title: `${cityLabel} Weekend Hangout`,
    organizer: u1._id,
    scheduledFor: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    status: 'draft',
    participants: [
      {
        user: u1._id,
        name: u1.name,
        avatar: u1.avatar,
        addressText: u1.home.addressText,
        location: u1.home.location,
        interests: u1.interests,
        status: 'confirmed',
      },
      {
        user: u2._id,
        name: u2.name,
        avatar: u2.avatar,
        addressText: u2.home.addressText,
        location: u2.home.location,
        interests: u2.interests,
        status: 'confirmed',
      },
      {
        user: u3._id,
        name: u3.name,
        avatar: u3.avatar,
        addressText: '',
        interests: u3.interests,
        status: 'invited',
      },
      {
        user: null,
        name: 'Sam (Guest)',
        avatar: avatarPool[createdUsers.length % avatarPool.length],
        addressText: preset[3].addressText,
        location: { type: 'Point', coordinates: preset[3].coordinates },
        interests: ['coffee', 'food'],
        status: 'confirmed',
      },
    ],
  });

  console.log(`Seeded ${createdUsers.length} demo users (city=${cityKey}) and event "${sampleEvent.title}"`);
  console.log(
    `Demo login credentials: ${demoEmails[0]} / DemoPass123! (through ${demoEmails[demoEmails.length - 1]})`
  );

  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
