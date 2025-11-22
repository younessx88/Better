const logger = require('../config/logger');
const { Review, Place } = require('../models');
const { Op } = require('sequelize');

class PlaceScoringService {
  /**
   * Calculate Study Productivity Score (0-10)
   */
  async calculateStudyScore(placeId) {
    try {
      const place = await Place.findByPk(placeId, {
        include: [
          {
            model: Review,
            as: 'reviews',
            where: { isActive: true },
            required: false,
          },
        ],
      });

      if (!place) {
        throw new Error('Place not found');
      }

      let score = 0;
      let maxScore = 100;

      // 1. WiFi availability (20 points)
      if (place.hasWifi) {
        score += 20;
        // Bonus for fast WiFi from reviews
        const wifiQuality = this.analyzeReviewsFor(place.reviews, ['fast wifi', 'good wifi', 'strong wifi']);
        score += Math.min(wifiQuality * 2, 5);
      }

      // 2. Noise level (25 points)
      const noiseScore = this.getNoiseScore(place.currentNoiseLevel);
      score += noiseScore * 25;

      // 3. Seating comfort (15 points)
      const seatingScore = this.analyzeReviewsFor(
        place.reviews,
        ['comfortable seats', 'good seating', 'cozy chairs', 'spacious']
      );
      score += Math.min(seatingScore * 3, 15);

      // 4. Power outlets (15 points)
      const outletScore = this.analyzeReviewsFor(
        place.reviews,
        ['outlets', 'power', 'charging', 'plugs']
      );
      score += Math.min(outletScore * 3, 15);

      // 5. Lighting (10 points)
      const lightingScore = this.analyzeReviewsFor(
        place.reviews,
        ['good lighting', 'bright', 'natural light', 'well lit']
      );
      score += Math.min(lightingScore * 2, 10);

      // 6. Hours suitable for studying (10 points)
      if (this.hasStudentFriendlyHours(place.openingHours)) {
        score += 10;
      }

      // 7. Food/beverage quality for studying (5 points)
      if (place.category === 'cafe' || place.category === 'restaurant') {
        const coffeeScore = this.analyzeReviewsFor(place.reviews, ['good coffee', 'great coffee']);
        score += Math.min(coffeeScore, 5);
      }

      // Normalize to 0-10
      const finalScore = (score / maxScore) * 10;

      // Update place record
      await Place.update(
        { studyFriendlinessScore: finalScore },
        { where: { id: placeId } }
      );

      return {
        score: Math.round(finalScore * 10) / 10,
        breakdown: {
          wifi: place.hasWifi ? 'Yes' : 'No',
          noiseLevel: place.currentNoiseLevel || 'Unknown',
          seating: this.getScoreLabel(seatingScore * 3),
          powerOutlets: this.getScoreLabel(outletScore * 3),
          lighting: this.getScoreLabel(lightingScore * 2),
          hours: this.hasStudentFriendlyHours(place.openingHours) ? 'Student-friendly' : 'Limited',
        },
        recommendation: this.getStudyRecommendation(finalScore),
      };
    } catch (error) {
      logger.error('Calculate study score error:', error);
      throw error;
    }
  }

  /**
   * Calculate Date Vibe Score (0-10)
   */
  async calculateDateScore(placeId) {
    try {
      const place = await Place.findByPk(placeId, {
        include: [
          {
            model: Review,
            as: 'reviews',
            where: { isActive: true },
            required: false,
          },
        ],
      });

      if (!place) {
        throw new Error('Place not found');
      }

      let score = 0;
      let maxScore = 100;

      // 1. Romantic ambiance (25 points)
      const ambianceScore = this.analyzeReviewsFor(
        place.reviews,
        ['romantic', 'intimate', 'cozy', 'dim lighting', 'candlelit', 'perfect for dates']
      );
      score += Math.min(ambianceScore * 5, 25);

      // 2. Noise level - not too loud (20 points)
      const noiseFactor = {
        quiet: 20,
        moderate: 15,
        loud: 5,
        very_loud: 0,
      };
      score += noiseFactor[place.currentNoiseLevel] || 10;

      // 3. Atmosphere/decor (15 points)
      score += Math.min((place.atmosphereScore / 5) * 15, 15);

      // 4. Privacy (15 points)
      const privacyScore = this.analyzeReviewsFor(
        place.reviews,
        ['private', 'booths', 'intimate seating', 'secluded']
      );
      score += Math.min(privacyScore * 3, 15);

      // 5. Service quality (10 points)
      score += Math.min((place.serviceScore / 5) * 10, 10);

      // 6. Menu variety/quality (10 points)
      score += Math.min((place.foodQualityScore / 5) * 10, 10);

      // 7. Special features (5 points)
      const specialScore = this.analyzeReviewsFor(
        place.reviews,
        ['view', 'rooftop', 'fireplace', 'live music', 'wine selection']
      );
      score += Math.min(specialScore, 5);

      // Normalize to 0-10
      const finalScore = (score / maxScore) * 10;

      // Update place record
      await Place.update(
        { dateVibeScore: finalScore },
        { where: { id: placeId } }
      );

      return {
        score: Math.round(finalScore * 10) / 10,
        breakdown: {
          ambiance: this.getScoreLabel(ambianceScore * 5),
          noiseLevel: place.currentNoiseLevel || 'Unknown',
          atmosphere: this.getScoreLabel(place.atmosphereScore),
          privacy: this.getScoreLabel(privacyScore * 3),
          service: this.getScoreLabel(place.serviceScore),
          foodQuality: this.getScoreLabel(place.foodQualityScore),
        },
        recommendation: this.getDateRecommendation(finalScore),
        bestFor: this.getBestDateType(finalScore, ambianceScore),
      };
    } catch (error) {
      logger.error('Calculate date score error:', error);
      throw error;
    }
  }

  /**
   * Analyze reviews for specific keywords
   */
  analyzeReviewsFor(reviews, keywords) {
    if (!reviews || reviews.length === 0) return 0;

    let matches = 0;
    reviews.forEach((review) => {
      const content = ((review.content || '') + ' ' + (review.title || '')).toLowerCase();
      keywords.forEach((keyword) => {
        if (content.includes(keyword.toLowerCase())) {
          matches++;
        }
      });
    });

    // Normalize based on review count
    return Math.min(matches / reviews.length, 5);
  }

  /**
   * Get noise score for studying (0-1)
   */
  getNoiseScore(noiseLevel) {
    const scores = {
      silent: 1.0,
      quiet: 0.9,
      moderate: 0.6,
      loud: 0.3,
      very_loud: 0.1,
    };
    return scores[noiseLevel] || 0.5;
  }

  /**
   * Check if hours are student-friendly
   */
  hasStudentFriendlyHours(openingHours) {
    if (!openingHours) return false;

    // Student-friendly: open early (before 9am) and late (after 8pm)
    try {
      const hours = typeof openingHours === 'string' ? JSON.parse(openingHours) : openingHours;

      // Check weekday hours
      const weekdayHours = hours.monday || hours.tuesday || hours.wednesday;
      if (!weekdayHours) return false;

      const [open, close] = weekdayHours.split('-');
      const openHour = parseInt(open.split(':')[0]);
      const closeHour = parseInt(close.split(':')[0]);

      return openHour <= 9 && closeHour >= 20;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get score label
   */
  getScoreLabel(score) {
    if (score >= 4) return 'Excellent';
    if (score >= 3) return 'Good';
    if (score >= 2) return 'Fair';
    if (score >= 1) return 'Poor';
    return 'Unknown';
  }

  /**
   * Get study recommendation
   */
  getStudyRecommendation(score) {
    if (score >= 8) return 'Perfect for studying! Highly recommended.';
    if (score >= 6) return 'Good study spot with minor limitations.';
    if (score >= 4) return 'Decent for light studying or reading.';
    if (score >= 2) return 'Not ideal for focused work.';
    return 'Better suited for socializing than studying.';
  }

  /**
   * Get date recommendation
   */
  getDateRecommendation(score) {
    if (score >= 8) return 'Perfect date spot! Romantic and memorable.';
    if (score >= 6) return 'Great for a date, especially early in the relationship.';
    if (score >= 4) return 'Casual date option, good for daytime.';
    if (score >= 2) return 'Better for group hangouts than romantic dates.';
    return 'Not recommended for dates.';
  }

  /**
   * Get best date type
   */
  getBestDateType(score, ambianceScore) {
    if (score >= 8 && ambianceScore >= 4) return 'Anniversary or special occasion';
    if (score >= 7) return 'Romantic dinner date';
    if (score >= 5) return 'Casual date or 3rd+ date';
    if (score >= 3) return 'Coffee date or first meeting';
    return 'Group outing';
  }

  /**
   * Batch update scores for all places
   */
  async updateAllPlaceScores() {
    try {
      const places = await Place.findAll({
        where: { isActive: true },
      });

      logger.info(`Updating scores for ${places.length} places...`);

      for (const place of places) {
        try {
          await this.calculateStudyScore(place.id);
          await this.calculateDateScore(place.id);

          // Small delay to avoid overwhelming the system
          await new Promise((resolve) => setTimeout(resolve, 100));
        } catch (error) {
          logger.error(`Error updating scores for place ${place.id}:`, error);
        }
      }

      logger.info('Finished updating place scores');
    } catch (error) {
      logger.error('Update all place scores error:', error);
      throw error;
    }
  }
}

module.exports = new PlaceScoringService();
