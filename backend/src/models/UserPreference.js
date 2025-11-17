const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserPreference = sequelize.define('UserPreference', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  // Personality & Preferences
  personality: {
    type: DataTypes.ENUM('introvert', 'extrovert', 'ambivert'),
    defaultValue: 'ambivert',
  },
  budget: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'luxury'),
    defaultValue: 'medium',
  },
  // Interests (stored as JSON array)
  interests: {
    type: DataTypes.JSON,
    defaultValue: [],
    // Example: ['food', 'nightlife', 'museums', 'nature', 'cafes']
  },
  // Dietary preferences
  dietaryPreferences: {
    type: DataTypes.JSON,
    defaultValue: [],
    // Example: ['vegetarian', 'vegan', 'halal', 'kosher', 'gluten-free']
  },
  // Favorite ambiance
  favoriteAmbiance: {
    type: DataTypes.JSON,
    defaultValue: [],
    // Example: ['quiet', 'cozy', 'lively', 'luxury', 'minimal']
  },
  // Transportation preferences
  walkingDistanceKm: {
    type: DataTypes.FLOAT,
    defaultValue: 2.0,
  },
  transportationModes: {
    type: DataTypes.JSON,
    defaultValue: ['walk', 'public_transport'],
    // Example: ['walk', 'uber', 'public_transport', 'bike']
  },
  // Activity preferences
  preferredActivities: {
    type: DataTypes.JSON,
    defaultValue: [],
    // Example: ['study', 'work', 'chill', 'date', 'nightlife', 'culture']
  },
  // Cuisine preferences
  cuisinePreferences: {
    type: DataTypes.JSON,
    defaultValue: [],
    // Example: ['italian', 'japanese', 'moroccan', 'mexican', 'indian']
  },
  // Notification settings
  enableDailyBriefing: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  dailyBriefingTime: {
    type: DataTypes.STRING,
    defaultValue: '09:00',
  },
  enablePushNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  enableEmailNotifications: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  // Privacy settings
  shareLocationWithFriends: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  showInSearchResults: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  allowFriendRequests: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'user_preferences',
  timestamps: true,
});

module.exports = UserPreference;
