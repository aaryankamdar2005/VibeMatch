const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { addFriendSchema, removeFriendSchema } = require('../validators/userValidator');
const { listFriends, addFriend, removeFriend } = require('../controllers/friendController');

const router = express.Router();

router.use(requireAuth);
router.get('/', asyncHandler(listFriends));
router.post('/', validate(addFriendSchema), asyncHandler(addFriend));
router.delete('/:userId', validate(removeFriendSchema), asyncHandler(removeFriend));

module.exports = router;
