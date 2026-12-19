const { sanitizeUser } = require('./authController');

async function updateMe(req, res) {
  const { name, home, interests, budget } = req.body;
  const user = req.user;

  if (name !== undefined) user.name = name;
  if (home !== undefined) user.home = home;
  if (interests !== undefined) user.interests = interests;
  if (budget !== undefined) user.budget = budget;

  await user.save();

  res.status(200).json({
    user: sanitizeUser(user),
  });
}

module.exports = { updateMe };
