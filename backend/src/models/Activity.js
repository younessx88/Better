const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Activity = sequelize.define('Activity', {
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
  type: {
    type: DataTypes.ENUM(
      'review',
      'bookmark',
      'check_in',
      'list_created',
      'friend_added'
    ),
    allowNull: false,
  },
  placeId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'places',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  reviewId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'reviews',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  listId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'lists',
      key: 'id',
    },
    onDelete: 'CASCADE',
  },
  // Generic metadata for different activity types
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {},
  },
  // Visibility
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'activities',
  timestamps: true,
  indexes: [
    {
      fields: ['userId', 'createdAt'],
    },
    {
      fields: ['type'],
    },
    {
      fields: ['placeId'],
    },
  ],
});

module.exports = Activity;
