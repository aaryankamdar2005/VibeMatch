const Event = require('../models/Event');
const { sanitizeUser } = require('./authController');

async function updateMe(req, res) {
  const { name, avatar, home, interests, budget } = req.body;
  const user = req.user;

  if (name !== undefined) user.name = name;
  if (avatar !== undefined) user.avatar = avatar;
  if (home !== undefined) user.home = home;
  if (interests !== undefined) user.interests = interests;
  if (budget !== undefined) user.budget = budget;

  await user.save();

  // Keep user's display avatar/name synced across existing events
  if (avatar !== undefined || name !== undefined) {
    const setFields = {};
    if (avatar !== undefined) setFields['participants.$[p].avatar'] = user.avatar;
    if (name !== undefined) setFields['participants.$[p].name'] = user.name;
    await Event.updateMany(
      { 'participants.user': user._id },
      { $set: setFields },
      { arrayFilters: [{ 'p.user': user._id }] }
    );
  }

  res.status(200).json({
    user: sanitizeUser(user),
  });
}

module.exports = { updateMe };
