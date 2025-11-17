const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Place = sequelize.define('Place', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  // External IDs
  googlePlaceId: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  yelpId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  foursquareId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Basic Information
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
    // Example: 'cafe', 'restaurant', 'bar', 'museum', 'park'
  },
  subcategories: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  // Location
  address: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  state: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  country: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  postalCode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  latitude: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  longitude: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  // Contact Information
  phone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  website: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Operating Hours (JSON format)
  openingHours: {
    type: DataTypes.JSON,
    allowNull: true,
    // Example: { "monday": "9:00-18:00", "tuesday": "9:00-18:00", ... }
  },
  // Ratings & Reviews
  averageRating: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  totalReviews: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  // Scores (calculated by AI)
  cleanlinessScore: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  foodQualityScore: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  serviceScore: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  atmosphereScore: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  studyFriendlinessScore: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  dateVibeScore: {
    type: DataTypes.FLOAT,
    defaultValue: 0,
  },
  // Price range (1-4, $ to $$$$)
  priceLevel: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1,
      max: 4,
    },
  },
  // Features
  hasWifi: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  hasOutdoorSeating: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  hasParking: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  wheelchairAccessible: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  allowsPets: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  acceptsReservations: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  // Real-time data
  currentCrowdLevel: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'very_high'),
    defaultValue: 'low',
  },
  currentNoiseLevel: {
    type: DataTypes.ENUM('quiet', 'moderate', 'loud', 'very_loud'),
    defaultValue: 'moderate',
  },
  lastCrowdUpdate: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  // Popularity metrics
  viewCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  bookmarkCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  shareCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  // Images
  photos: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  coverPhoto: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // AI-generated content
  aiSummary: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  aiTags: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  // Status
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'places',
  timestamps: true,
  indexes: [
    {
      type: 'SPATIAL',
      fields: ['latitude', 'longitude'],
    },
    {
      fields: ['city'],
    },
    {
      fields: ['category'],
    },
    {
      fields: ['googlePlaceId'],
    },
  ],
});

module.exports = Place;
