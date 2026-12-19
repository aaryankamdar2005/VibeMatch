const User = require('../models/User');
const AppError = require('../utils/AppError');

/**
 * Shape a friend record without exposing coordinates (home.location).
 * Privacy rule: saved coordinates are only revealed inside confirmed shared events.
 */
function formatFriendSummary(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    avatar: userDoc.avatar || '',
    addressText: userDoc.home?.addressText || '',
  };
}

async function listFriends(req, res) {
  const current = await User.findById(req.user._id)
    .populate({
      path: 'friends',
      select: 'name email avatar home.addressText',
    })
    .lean();

  const friends = (current?.friends || []).map(formatFriendSummary);
  res.status(200).json({ friends });
}

async function addFriend(req, res) {
  const { email } = req.body;

  if (email === req.user.email) {
    throw new AppError(400, 'You cannot add yourself as a friend');
  }

  const target = await User.findOne({ email }).select('name email avatar home.addressText friends');
  if (!target) {
    throw new AppError(404, 'No user found with that email');
  }

  const alreadyFriends = req.user.friends.some(
    (friendId) => friendId.toString() === target._id.toString()
  );
  if (alreadyFriends) {
    throw new AppError(409, 'This user is already in your friends list');
  }

  // Mutual friendship: update both sides atomically with $addToSet
  await Promise.all([
    User.updateOne({ _id: req.user._id }, { $addToSet: { friends: target._id } }),
    User.updateOne({ _id: target._id }, { $addToSet: { friends: req.user._id } }),
  ]);

  res.status(201).json({
    friend: formatFriendSummary(target),
  });
}

async function removeFriend(req, res) {
  const { userId } = req.params;

  if (userId === req.user._id.toString()) {
    throw new AppError(400, 'Cannot remove yourself');
  }

  const isFriend = req.user.friends.some((id) => id.toString() === userId);
  if (!isFriend) {
    throw new AppError(404, 'Friend not found in your friends list');
  }

  // Remove from both users so friendships never become one-sided
  await Promise.all([
    User.updateOne({ _id: req.user._id }, { $pull: { friends: userId } }),
    User.updateOne({ _id: userId }, { $pull: { friends: req.user._id } }),
  ]);

  res.status(200).json({
    message: 'Friend removed',
    removedId: userId,
  });
}

module.exports = {
  listFriends,
  addFriend,
  removeFriend,
};
