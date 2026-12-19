const mongoose = require('mongoose');
const { ALLOWED_INTERESTS } = require('../constants/interests');

const participantLocationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number], // GeoJSON [lng, lat]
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

const participantSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null, // null indicates a guest without an account
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 40,
  },
  avatar: {
    type: String,
    default: '',
  },
  addressText: {
    type: String,
    trim: true,
    maxlength: 200,
    default: '',
  },
  location: {
    type: participantLocationSchema,
    default: undefined,
  },
  interests: {
    type: [String],
    default: [],
    validate: {
      validator(list) {
        return list.every((item) => ALLOWED_INTERESTS.includes(item));
      },
      message: 'One or more participant interests are not supported',
    },
  },
  status: {
    type: String,
    enum: ['invited', 'confirmed'],
    default: 'invited',
  },
});

const candidateSchema = new mongoose.Schema(
  {
    ref: String,
    name: String,
    lat: Number,
    lng: Number,
    categories: [String],
    matched: mongoose.Schema.Types.Mixed,
    travelSeconds: [Number],
    score: Number,
    reasons: [String],
    confidence: Number,
    osmUrl: String,
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    scheduledFor: {
      type: Date,
      default: null,
    },
    plan: {
      mode: {
        type: String,
        enum: ['profiles', 'custom'],
        default: 'profiles',
      },
      label: {
        type: String,
        trim: true,
        maxlength: 80,
        default: '',
      },
      interests: {
        type: [String],
        default: [],
        validate: {
          validator(list) {
            return list.length <= 8 && list.every((item) => ALLOWED_INTERESTS.includes(item));
          },
          message: 'One or more plan interests are not supported',
        },
      },
    },
    participants: {
      type: [participantSchema],
      default: [],
      validate: {
        validator(list) {
          return list.length <= 8;
        },
        message: 'An event can have at most 8 participants including the organizer',
      },
    },
    status: {
      type: String,
      enum: ['draft', 'searching', 'done', 'failed'],
      default: 'draft',
    },
    results: {
      center: {
        lat: Number,
        lng: Number,
      },
      radiusMeters: Number,
      routingSource: {
        type: String,
        enum: ['osrm', 'estimated'],
      },
      candidates: [candidateSchema],
      winnerRef: String,
      computedAt: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Index for quickly listing events where the user is an invited/confirmed participant
eventSchema.index({ 'participants.user': 1 });

eventSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
