const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateProfileSchema } = require('../validators/userValidator');
const { updateMe } = require('../controllers/userController');

const router = express.Router();

router.use(requireAuth);
router.patch('/me', validate(updateProfileSchema), asyncHandler(updateMe));

module.exports = router;
