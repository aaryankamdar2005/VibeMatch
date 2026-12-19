const mongoose = require('mongoose');
const { ALLOWED_INTERESTS, BUDGET_OPTIONS, ALLOWED_AVATARS } = require('../constants/interests');

// GeoJSON Point sub-schema. Kept optional (no default `type`) so users who have not
// set a home address yet do not trigger MongoDB 2dsphere errors on empty coordinates.
const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number], // GeoJSON order: [longitude, latitude]
      required: true,
      validate: {
        validator(coords) {
          return (
            Array.isArray(coords) &&
            coords.length === 2 &&
            Number.isFinite(coords[0]) &&
            Number.isFinite(coords[1]) &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90
          );
        },
        message: 'Coordinates must be [lng, lat] within valid ranges',
      },
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 40,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    avatar: {
      type: String,
      enum: ['', ...ALLOWED_AVATARS],
      default: '',
    },
    home: {
      addressText: {
        type: String,
        trim: true,
        maxlength: 200,
        default: '',
      },
      location: {
        type: geoPointSchema,
        default: undefined,
      },
    },
    interests: {
      type: [String],
      default: [],
      validate: [
        {
          validator(list) {
            return Array.isArray(list) && list.length <= 8;
          },
          message: 'A user can select at most 8 interests',
        },
        {
          validator(list) {
            return list.every((item) => ALLOWED_INTERESTS.includes(item));
          },
          message: 'One or more interests are not supported',
        },
      ],
    },
    budget: {
      type: String,
      enum: BUDGET_OPTIONS,
      default: 'medium',
    },
    friends: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Sparse 2dsphere index allows users without a saved home location to exist cleanly
userSchema.index({ 'home.location': '2dsphere' }, { sparse: true });

/**
 * Strip sensitive and internal fields whenever a User document is serialized to JSON.
 * This acts as a defense-in-depth safeguard even if a query accidentally loads passwordHash
 * (for example, on User.create()).
 */
userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);

module.exports = User;
