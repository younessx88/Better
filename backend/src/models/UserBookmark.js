const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserBookmark = sequelize.define('UserBookmark', {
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
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'user_bookmarks',
  timestamps: true,
  indexes: [
    {
      unique: true,
      fields: ['userId', 'placeId'],
    },
  ],
});

module.exports = UserBookmark;
