const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Review = sequelize.define('Review', {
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
  placeId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'places',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  // Rating (1-5 stars)
  rating: {
    type: DataTypes.FLOAT,
    allowNull: false,
    validate: {
      min: 1,
      max: 5,
    },
  },
  // Review content
  title: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // AI-enhanced review
  aiEnhancedContent: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  // Quick tags
  tags: {
    type: DataTypes.JSON,
    defaultValue: [],
    // Example: ['quiet', 'cozy', 'crowded', 'expensive', 'good-wifi']
  },
  // Specific scores
  cleanlinessRating: {
    type: DataTypes.FLOAT,
    allowNull: true,
    validate: {
      min: 1,
      max: 5,
    },
  },
  foodQualityRating: {
    type: DataTypes.FLOAT,
    allowNull: true,
    validate: {
      min: 1,
      max: 5,
    },
  },
  serviceRating: {
    type: DataTypes.FLOAT,
    allowNull: true,
    validate: {
      min: 1,
      max: 5,
    },
  },
  atmosphereRating: {
    type: DataTypes.FLOAT,
    allowNull: true,
    validate: {
      min: 1,
      max: 5,
    },
  },
  valueRating: {
    type: DataTypes.FLOAT,
    allowNull: true,
    validate: {
      min: 1,
      max: 5,
    },
  },
  // Visit details
  visitDate: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  visitedFor: {
    type: DataTypes.ENUM('study', 'work', 'date', 'friends', 'family', 'solo', 'other'),
    allowNull: true,
  },
  crowdLevel: {
    type: DataTypes.ENUM('empty', 'low', 'medium', 'high', 'packed'),
    allowNull: true,
  },
  noiseLevel: {
    type: DataTypes.ENUM('silent', 'quiet', 'moderate', 'loud', 'very_loud'),
    allowNull: true,
  },
  // Photos
  photos: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  // Engagement
  helpfulCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  reportCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  // Settings
  isAnonymous: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'reviews',
  timestamps: true,
  indexes: [
    {
      fields: ['userId'],
    },
    {
      fields: ['placeId'],
    },
    {
      fields: ['rating'],
    },
  ],
});

module.exports = Review;
