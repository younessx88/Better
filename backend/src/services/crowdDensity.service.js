const axios = require('axios');
const logger = require('../config/logger');
const { cache } = require('../config/redis');
const { Place } = require('../models');

class CrowdDensityService {
  /**
   * Get real-time crowd prediction for a place
   */
  async getCrowdPrediction(placeId) {
    try {
      const cacheKey = `crowd:prediction:${placeId}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        return cached;
      }

      const place = await Place.findByPk(placeId);
      if (!place) {
        throw new Error('Place not found');
      }

      // Get current hour and day
      const now = new Date();
      const hour = now.getHours();
      const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday

      // Calculate crowd level based on multiple factors
      const crowdData = await this.calculateCrowdLevel(place, hour, dayOfWeek);

      // Cache for 15 minutes
      await cache.set(cacheKey, crowdData, 900);

      // Update place record
      await Place.update(
        {
          currentCrowdLevel: crowdData.level,
          lastCrowdUpdate: new Date(),
        },
        { where: { id: placeId } }
      );

      return crowdData;
    } catch (error) {
      logger.error('Get crowd prediction error:', error);
      throw error;
    }
  }

  /**
   * Calculate crowd level using AI and patterns
   */
  async calculateCrowdLevel(place, hour, dayOfWeek) {
    // Base crowd factors
    let crowdScore = 0;

    // 1. Time-based patterns
    const timePatterns = this.getTimePatterns(place.category, hour, dayOfWeek);
    crowdScore += timePatterns.score;

    // 2. Historical data (if available)
    const historicalScore = await this.getHistoricalCrowdScore(place.id, hour, dayOfWeek);
    crowdScore += historicalScore;

    // 3. Popularity factor
    const popularityScore = Math.min((place.viewCount / 1000) * 10, 20);
    crowdScore += popularityScore;

    // 4. Recent reviews mentioning crowd
    const recentCrowdMentions = await this.getRecentCrowdMentions(place.id);
    crowdScore += recentCrowdMentions;

    // Normalize to 0-100
    crowdScore = Math.min(Math.max(crowdScore, 0), 100);

    // Convert to level
    let level, percentage;
    if (crowdScore < 25) {
      level = 'low';
      percentage = crowdScore;
    } else if (crowdScore < 50) {
      level = 'medium';
      percentage = crowdScore;
    } else if (crowdScore < 75) {
      level = 'high';
      percentage = crowdScore;
    } else {
      level = 'very_high';
      percentage = crowdScore;
    }

    // Get next 4 hours forecast
    const forecast = await this.getForecast(place, hour, dayOfWeek);

    return {
      level,
      percentage: Math.round(percentage),
      confidence: this.calculateConfidence(place),
      lastUpdated: new Date(),
      factors: {
        timePattern: timePatterns.score,
        historical: historicalScore,
        popularity: popularityScore,
        recentReports: recentCrowdMentions,
      },
      forecast,
      recommendation: this.getRecommendation(level, forecast),
    };
  }

  /**
   * Get time-based crowd patterns for different place types
   */
  getTimePatterns(category, hour, dayOfWeek) {
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const patterns = {
      cafe: {
        weekday: {
          7: 15, 8: 35, 9: 25, 10: 20, 11: 25, 12: 40, 13: 35, 14: 25,
          15: 20, 16: 25, 17: 30, 18: 20, 19: 15, 20: 10, 21: 5,
        },
        weekend: {
          8: 20, 9: 35, 10: 45, 11: 50, 12: 55, 13: 50, 14: 40,
          15: 35, 16: 30, 17: 25, 18: 20, 19: 15, 20: 10,
        },
      },
      restaurant: {
        weekday: {
          11: 20, 12: 60, 13: 70, 14: 40, 17: 25, 18: 50, 19: 80,
          20: 75, 21: 50, 22: 30,
        },
        weekend: {
          10: 30, 11: 40, 12: 65, 13: 70, 14: 50, 17: 30, 18: 60,
          19: 85, 20: 85, 21: 65, 22: 40,
        },
      },
      bar: {
        weekday: {
          17: 20, 18: 35, 19: 50, 20: 65, 21: 75, 22: 80, 23: 70, 0: 50,
        },
        weekend: {
          17: 30, 18: 50, 19: 70, 20: 80, 21: 90, 22: 95, 23: 90,
          0: 80, 1: 60,
        },
      },
      museum: {
        weekday: {
          10: 30, 11: 45, 12: 50, 13: 55, 14: 60, 15: 55, 16: 45, 17: 30,
        },
        weekend: {
          10: 50, 11: 70, 12: 80, 13: 85, 14: 80, 15: 70, 16: 60, 17: 40,
        },
      },
      park: {
        weekday: {
          6: 20, 7: 30, 8: 25, 12: 30, 13: 25, 17: 35, 18: 40, 19: 30,
        },
        weekend: {
          8: 40, 9: 50, 10: 60, 11: 65, 12: 70, 13: 70, 14: 65,
          15: 60, 16: 55, 17: 45, 18: 35,
        },
      },
    };

    const categoryPattern = patterns[category] || patterns.cafe;
    const timePattern = isWeekend ? categoryPattern.weekend : categoryPattern.weekday;
    const score = timePattern[hour] || 10;

    return {
      score,
      description: this.getTimeDescription(hour, isWeekend),
    };
  }

  /**
   * Get historical crowd score from database
   */
  async getHistoricalCrowdScore(placeId, hour, dayOfWeek) {
    try {
      // TODO: Query historical crowd reports from database
      // For now, return a baseline
      return 10;
    } catch (error) {
      logger.error('Get historical crowd score error:', error);
      return 0;
    }
  }

  /**
   * Analyze recent reviews for crowd mentions
   */
  async getRecentCrowdMentions(placeId) {
    try {
      const { Review } = require('../models');

      const recentReviews = await Review.findAll({
        where: { placeId },
        order: [['createdAt', 'DESC']],
        limit: 20,
      });

      let crowdScore = 0;
      const crowdKeywords = {
        high: ['packed', 'crowded', 'busy', 'full', 'waiting', 'line'],
        low: ['empty', 'quiet', 'peaceful', 'few people', 'not busy'],
      };

      recentReviews.forEach((review) => {
        const content = (review.content || '').toLowerCase();

        crowdKeywords.high.forEach((keyword) => {
          if (content.includes(keyword)) crowdScore += 5;
        });

        crowdKeywords.low.forEach((keyword) => {
          if (content.includes(keyword)) crowdScore -= 5;
        });

        // Use explicit crowd level from review
        if (review.crowdLevel === 'packed') crowdScore += 10;
        else if (review.crowdLevel === 'high') crowdScore += 5;
        else if (review.crowdLevel === 'low') crowdScore -= 5;
        else if (review.crowdLevel === 'empty') crowdScore -= 10;
      });

      return Math.min(Math.max(crowdScore, -20), 20);
    } catch (error) {
      logger.error('Get recent crowd mentions error:', error);
      return 0;
    }
  }

  /**
   * Get 4-hour forecast
   */
  async getForecast(place, currentHour, dayOfWeek) {
    const forecast = [];

    for (let i = 1; i <= 4; i++) {
      const futureHour = (currentHour + i) % 24;
      const patterns = this.getTimePatterns(place.category, futureHour, dayOfWeek);

      let level;
      if (patterns.score < 25) level = 'low';
      else if (patterns.score < 50) level = 'medium';
      else if (patterns.score < 75) level = 'high';
      else level = 'very_high';

      forecast.push({
        hour: futureHour,
        level,
        percentage: patterns.score,
      });
    }

    return forecast;
  }

  /**
   * Calculate confidence score
   */
  calculateConfidence(place) {
    let confidence = 50; // Base confidence

    // More reviews = higher confidence
    if (place.totalReviews > 100) confidence += 20;
    else if (place.totalReviews > 50) confidence += 15;
    else if (place.totalReviews > 20) confidence += 10;

    // Recent data update
    if (place.lastCrowdUpdate) {
      const hoursSinceUpdate = (Date.now() - new Date(place.lastCrowdUpdate)) / 3600000;
      if (hoursSinceUpdate < 1) confidence += 20;
      else if (hoursSinceUpdate < 6) confidence += 10;
    }

    // Popular places have more data
    if (place.viewCount > 500) confidence += 10;

    return Math.min(confidence, 95);
  }

  /**
   * Get recommendation based on crowd level
   */
  getRecommendation(level, forecast) {
    if (level === 'very_high') {
      const nextLowHour = forecast.find((f) => f.level === 'low' || f.level === 'medium');
      if (nextLowHour) {
        return `Very busy right now. Consider visiting around ${nextLowHour.hour}:00 when it's less crowded.`;
      }
      return 'Very busy right now. Consider visiting at a different time.';
    } else if (level === 'high') {
      return 'Quite busy. You might experience some waiting time.';
    } else if (level === 'medium') {
      return 'Moderate crowd. Good time to visit!';
    } else {
      return 'Not busy right now. Great time to visit!';
    }
  }

  /**
   * Get time description
   */
  getTimeDescription(hour, isWeekend) {
    const dayType = isWeekend ? 'weekend' : 'weekday';

    if (hour >= 6 && hour < 9) return `Early morning ${dayType}`;
    if (hour >= 9 && hour < 12) return `Late morning ${dayType}`;
    if (hour >= 12 && hour < 14) return `Lunch hour ${dayType}`;
    if (hour >= 14 && hour < 17) return `Afternoon ${dayType}`;
    if (hour >= 17 && hour < 20) return `Evening ${dayType}`;
    if (hour >= 20 && hour < 23) return `Night ${dayType}`;
    return `Late night ${dayType}`;
  }

  /**
   * Submit user crowd report
   */
  async submitCrowdReport(placeId, userId, crowdLevel, noiseLevel) {
    try {
      const { CrowdReport } = require('../models');

      const report = await CrowdReport.create({
        placeId,
        userId,
        crowdLevel,
        noiseLevel,
        timestamp: new Date(),
      });

      // Invalidate cache
      await cache.del(`crowd:prediction:${placeId}`);

      logger.info(`Crowd report submitted for place ${placeId}: ${crowdLevel}`);

      return report;
    } catch (error) {
      logger.error('Submit crowd report error:', error);
      throw error;
    }
  }
}

module.exports = new CrowdDensityService();
