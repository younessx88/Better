const app = require('./app');
const { testConnection, sequelize } = require('./config/database');
const { connectRedis } = require('./config/redis');
const backgroundJobsService = require('./services/backgroundJobs.service');
const logger = require('./config/logger');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await testConnection();

    // Sync database models (use { force: false } in production)
    await sequelize.sync({
      force: process.env.NODE_ENV === 'development' ? false : false,
      alter: process.env.NODE_ENV === 'development' ? true : false,
    });
    logger.info('✅ Database models synchronized');

    // Connect to Redis
    await connectRedis();

    // Initialize background jobs
    backgroundJobsService.initializeJobs();

    // Start Express server
    app.listen(PORT, () => {
      logger.info(`🚀 CitySense Backend running on port ${PORT}`);
      logger.info(`🌍 Environment: ${process.env.NODE_ENV}`);
      logger.info(`📡 API: http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  backgroundJobsService.stopAllJobs();
  await sequelize.close();
  process.exit(0);
});

startServer();
