const cron = require('node-cron');
const logger = require('../config/logger');
const dailyBriefingService = require('./dailyBriefing.service');
const placeScoringService = require('./placeScoring.service');
const sentimentAnalysisService = require('./sentimentAnalysis.service');
const { Place } = require('../models');

class BackgroundJobsService {
  constructor() {
    this.jobs = [];
  }

  /**
   * Initialize all background jobs
   */
  initializeJobs() {
    logger.info('🚀 Initializing background jobs...');

    // Daily Briefings - Run every minute to check for scheduled briefings
    this.jobs.push(
      cron.schedule('* * * * *', async () => {
        try {
          await dailyBriefingService.sendDailyBriefingsToAll();
        } catch (error) {
          logger.error('Daily briefing job error:', error);
        }
      })
    );
    logger.info('✅ Daily Briefings job scheduled (runs every minute)');

    // Update Place Scores - Run daily at 2 AM
    this.jobs.push(
      cron.schedule('0 2 * * *', async () => {
        try {
          logger.info('Running place scores update job...');
          await placeScoringService.updateAllPlaceScores();
          logger.info('Place scores update completed');
        } catch (error) {
          logger.error('Place scores update job error:', error);
        }
      })
    );
    logger.info('✅ Place Scores Update job scheduled (daily at 2 AM)');

    // Refresh Sentiment Analysis - Run daily at 3 AM
    this.jobs.push(
      cron.schedule('0 3 * * *', async () => {
        try {
          logger.info('Running sentiment analysis update job...');
          await this.updateAllPlaceSentiments();
          logger.info('Sentiment analysis update completed');
        } catch (error) {
          logger.error('Sentiment analysis update job error:', error);
        }
      })
    );
    logger.info('✅ Sentiment Analysis Update job scheduled (daily at 3 AM)');

    // Generate Smart Lists - Run daily at 4 AM
    this.jobs.push(
      cron.schedule('0 4 * * *', async () => {
        try {
          logger.info('Running smart lists generation job...');
          await this.generateSmartLists();
          logger.info('Smart lists generation completed');
        } catch (error) {
          logger.error('Smart lists generation job error:', error);
        }
      })
    );
    logger.info('✅ Smart Lists Generation job scheduled (daily at 4 AM)');

    // Clean old crowd reports - Run weekly on Sunday at 1 AM
    this.jobs.push(
      cron.schedule('0 1 * * 0', async () => {
        try {
          logger.info('Running old data cleanup job...');
          await this.cleanupOldData();
          logger.info('Data cleanup completed');
        } catch (error) {
          logger.error('Data cleanup job error:', error);
        }
      })
    );
    logger.info('✅ Data Cleanup job scheduled (weekly on Sunday at 1 AM)');

    // Cache warming - Run every 6 hours
    this.jobs.push(
      cron.schedule('0 */6 * * *', async () => {
        try {
          logger.info('Running cache warming job...');
          await this.warmCache();
          logger.info('Cache warming completed');
        } catch (error) {
          logger.error('Cache warming job error:', error);
        }
      })
    );
    logger.info('✅ Cache Warming job scheduled (every 6 hours)');

    logger.info(`🎯 Total ${this.jobs.length} background jobs initialized`);
  }

  /**
   * Update sentiment analysis for all places
   */
  async updateAllPlaceSentiments() {
    try {
      const places = await Place.findAll({
        where: { isActive: true },
      });

      logger.info(`Updating sentiment for ${places.length} places...`);

      let updated = 0;
      for (const place of places) {
        try {
          await sentimentAnalysisService.analyzePlaceReviews(place.id);
          updated++;

          // Small delay to avoid rate limits
          await new Promise((resolve) => setTimeout(resolve, 500));
        } catch (error) {
          logger.error(`Error updating sentiment for place ${place.id}:`, error);
        }
      }

      logger.info(`Updated sentiment for ${updated} places`);
    } catch (error) {
      logger.error('Update all place sentiments error:', error);
      throw error;
    }
  }

  /**
   * Generate smart lists automatically
   */
  async generateSmartLists() {
    try {
      const { List } = require('../models');

      // Best study spots
      const studyPlaces = await Place.findAll({
        where: {
          isActive: true,
          studyFriendlinessScore: { [Op.gte]: 7 },
        },
        order: [['studyFriendlinessScore', 'DESC']],
        limit: 20,
      });

      await this.createOrUpdateSystemList({
        name: 'Best Study Spots',
        description: 'Top-rated places perfect for studying and focused work',
        category: 'study',
        placeIds: studyPlaces.map((p) => p.id),
      });

      // Best date spots
      const datePlaces = await Place.findAll({
        where: {
          isActive: true,
          dateVibeScore: { [Op.gte]: 7 },
        },
        order: [['dateVibeScore', 'DESC']],
        limit: 20,
      });

      await this.createOrUpdateSystemList({
        name: 'Perfect Date Spots',
        description: 'Romantic venues with great ambiance for dates',
        category: 'date',
        placeIds: datePlaces.map((p) => p.id),
      });

      // Trending now
      const trendingPlaces = await Place.findAll({
        where: { isActive: true },
        order: [['viewCount', 'DESC']],
        limit: 20,
      });

      await this.createOrUpdateSystemList({
        name: 'Trending Now',
        description: 'Most popular places right now',
        category: 'trending',
        placeIds: trendingPlaces.map((p) => p.id),
      });

      // Hidden gems (high rated, low review count)
      const hiddenGems = await Place.findAll({
        where: {
          isActive: true,
          averageRating: { [Op.gte]: 4.5 },
          totalReviews: { [Op.lte]: 30 },
        },
        order: [['averageRating', 'DESC']],
        limit: 15,
      });

      await this.createOrUpdateSystemList({
        name: 'Hidden Gems',
        description: 'Highly-rated spots that are still under the radar',
        category: 'hidden-gems',
        placeIds: hiddenGems.map((p) => p.id),
      });

      logger.info('Generated 4 smart lists');
    } catch (error) {
      logger.error('Generate smart lists error:', error);
      throw error;
    }
  }

  /**
   * Create or update a system list
   */
  async createOrUpdateSystemList(listData) {
    try {
      const { List } = require('../models');
      const { Op } = require('sequelize');

      const existing = await List.findOne({
        where: {
          type: 'system',
          name: listData.name,
        },
      });

      if (existing) {
        await existing.update({
          placeIds: listData.placeIds,
          description: listData.description,
          lastUpdated: new Date(),
        });
      } else {
        await List.create({
          ...listData,
          type: 'system',
          userId: null,
          isPublic: true,
          autoUpdate: true,
        });
      }
    } catch (error) {
      logger.error('Create or update system list error:', error);
    }
  }

  /**
   * Clean up old data
   */
  async cleanupOldData() {
    try {
      const { CrowdReport } = require('../models');
      const { Op } = require('sequelize');

      // Delete crowd reports older than 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const deleted = await CrowdReport.destroy({
        where: {
          timestamp: { [Op.lt]: thirtyDaysAgo },
        },
      });

      logger.info(`Deleted ${deleted} old crowd reports`);

      // Clean up old activities (older than 90 days)
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      const Activity = require('../models/Activity');
      const deletedActivities = await Activity.destroy({
        where: {
          createdAt: { [Op.lt]: ninetyDaysAgo },
        },
      });

      logger.info(`Deleted ${deletedActivities} old activities`);
    } catch (error) {
      logger.error('Cleanup old data error:', error);
      throw error;
    }
  }

  /**
   * Warm frequently accessed data in cache
   */
  async warmCache() {
    try {
      const { cache } = require('../config/redis');
      const googlePlacesService = require('./googlePlaces.service');

      // Warm cache for popular cities
      const popularCities = [
        { lat: 40.7128, lon: -74.006, name: 'New York' },
        { lat: 34.0522, lon: -118.2437, name: 'Los Angeles' },
        { lat: 41.8781, lon: -87.6298, name: 'Chicago' },
      ];

      for (const city of popularCities) {
        try {
          await googlePlacesService.searchNearby(city.lat, city.lon, 5000);
          logger.info(`Warmed cache for ${city.name}`);

          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (error) {
          logger.error(`Error warming cache for ${city.name}:`, error);
        }
      }

      logger.info('Cache warming completed');
    } catch (error) {
      logger.error('Warm cache error:', error);
      throw error;
    }
  }

  /**
   * Stop all background jobs
   */
  stopAllJobs() {
    logger.info('Stopping all background jobs...');
    this.jobs.forEach((job) => job.stop());
    logger.info('All background jobs stopped');
  }

  /**
   * Get job status
   */
  getJobStatus() {
    return {
      totalJobs: this.jobs.length,
      activeJobs: this.jobs.filter((job) => job.getStatus() === 'running').length,
      jobs: [
        { name: 'Daily Briefings', schedule: 'Every minute', status: 'active' },
        { name: 'Place Scores Update', schedule: 'Daily at 2 AM', status: 'active' },
        { name: 'Sentiment Analysis', schedule: 'Daily at 3 AM', status: 'active' },
        { name: 'Smart Lists Generation', schedule: 'Daily at 4 AM', status: 'active' },
        { name: 'Data Cleanup', schedule: 'Weekly on Sunday at 1 AM', status: 'active' },
        { name: 'Cache Warming', schedule: 'Every 6 hours', status: 'active' },
      ],
    };
  }
}

module.exports = new BackgroundJobsService();
