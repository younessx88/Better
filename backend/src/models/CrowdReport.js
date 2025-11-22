const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CrowdReport = sequelize.define('CrowdReport', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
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
  userId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id',
    },
    onDelete: 'SET NULL',
  },
  crowdLevel: {
    type: DataTypes.ENUM('empty', 'low', 'medium', 'high', 'packed'),
    allowNull: false,
  },
  noiseLevel: {
    type: DataTypes.ENUM('silent', 'quiet', 'moderate', 'loud', 'very_loud'),
    allowNull: true,
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  // Optional metadata
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {},
  },
}, {
  tableName: 'crowd_reports',
  timestamps: true,
  indexes: [
    {
      fields: ['placeId'],
    },
    {
      fields: ['timestamp'],
    },
    {
      fields: ['placeId', 'timestamp'],
    },
  ],
});

module.exports = CrowdReport;
