const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const List = sequelize.define('List', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: true, // Null for system-generated lists
    references: {
      model: 'users',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  type: {
    type: DataTypes.ENUM('user', 'system', 'curated'),
    defaultValue: 'user',
  },
  category: {
    type: DataTypes.STRING,
    allowNull: true,
    // Example: 'study', 'date', 'brunch', 'nightlife', 'hidden-gems'
  },
  city: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Places in this list (stored as array of place IDs)
  placeIds: {
    type: DataTypes.JSON,
    defaultValue: [],
  },
  // Visibility
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  // Cover image
  coverImage: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  // Auto-update for system lists
  autoUpdate: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  lastUpdated: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  // Engagement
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
  // Status
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'lists',
  timestamps: true,
  indexes: [
    {
      fields: ['userId'],
    },
    {
      fields: ['type'],
    },
    {
      fields: ['category'],
    },
    {
      fields: ['city'],
    },
  ],
});

module.exports = List;
