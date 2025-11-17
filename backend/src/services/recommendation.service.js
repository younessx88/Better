const OpenAI = require('openai');
const logger = require('../config/logger');
const { Place, UserPreference, Review } = require('../models');
const googlePlacesService = require('./googlePlaces.service');
const yelpService = require('./yelp.service');
const weatherService = require('./weather.service');
const { Op } = require('sequelize');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class RecommendationService {
  /**
   * Get AI-powered recommendations for a user
   */
  async getRecommendations(userId, params) {
    try {
      const {
        latitude,
        longitude,
        activityMode, // 'study', 'work', 'chill', 'date', 'food', etc.
        mood,
        budget,
        radius = 5000,
        limit = 3,
      } = params;

      // Get user preferences
      const userPreferences = await UserPreference.findOne({
        where: { userId },
      });

      // Get current weather
      const weather = await weatherService.getCurrentWeather(latitude, longitude);

      // Get nearby places from database
      let places = await this.getNearbyPlaces(latitude, longitude, radius);

      // If not enough places in database, fetch from Google Places
      if (places.length < 10) {
        await this.syncPlacesFromGoogle(latitude, longitude, radius);
        places = await this.getNearbyPlaces(latitude, longitude, radius);
      }

      // Filter places based on activity mode
      places = this.filterByActivityMode(places, activityMode, userPreferences);

      // Score and rank places
      const scoredPlaces = await this.scorePlaces(
        places,
        userPreferences,
        activityMode,
        mood,
        budget,
        weather
      );

      // Get top recommendations
      const topRecommendations = scoredPlaces.slice(0, limit);

      // Generate AI explanations for each recommendation
      const recommendations = await Promise.all(
        topRecommendations.map(async (place) => {
          const explanation = await this.generateExplanation(
            place,
            activityMode,
            mood,
            weather,
            userPreferences
          );

          return {
            place: place.place,
            score: place.score,
            explanation,
            crowdLevel: place.place.currentCrowdLevel,
            noiseLevel: place.place.currentNoiseLevel,
            estimatedTravelTime: this.calculateTravelTime(latitude, longitude, place.place),
          };
        })
      );

      return recommendations;
    } catch (error) {
      logger.error('Get recommendations error:', error);
      throw error;
    }
  }

  /**
   * Get nearby places from database
   */
  async getNearbyPlaces(latitude, longitude, radius) {
    try {
      // Calculate bounding box for faster query
      const latDelta = radius / 111000; // 1 degree latitude ≈ 111km
      const lonDelta = radius / (111000 * Math.cos(latitude * Math.PI / 180));

      const places = await Place.findAll({
        where: {
          latitude: {
            [Op.between]: [latitude - latDelta, latitude + latDelta],
          },
          longitude: {
            [Op.between]: [longitude - lonDelta, longitude + lonDelta],
          },
          isActive: true,
        },
        include: [
          {
            model: Review,
            as: 'reviews',
            limit: 5,
            order: [['createdAt', 'DESC']],
          },
        ],
      });

      return places;
    } catch (error) {
      logger.error('Get nearby places error:', error);
      return [];
    }
  }

  /**
   * Sync places from Google Places API
   */
  async syncPlacesFromGoogle(latitude, longitude, radius) {
    try {
      const googlePlaces = await googlePlacesService.searchNearby(latitude, longitude, radius);

      for (const gPlace of googlePlaces) {
        // Check if place already exists
        const existing = await Place.findOne({
          where: { googlePlaceId: gPlace.place_id },
        });

        if (!existing) {
          // Create new place
          await Place.create({
            googlePlaceId: gPlace.place_id,
            name: gPlace.name,
            category: gPlace.types[0] || 'other',
            subcategories: gPlace.types,
            address: gPlace.vicinity || '',
            city: '', // Extract from address
            country: '', // Extract from address
            latitude: gPlace.geometry.location.lat,
            longitude: gPlace.geometry.location.lng,
            averageRating: gPlace.rating || 0,
            totalReviews: gPlace.user_ratings_total || 0,
            priceLevel: gPlace.price_level || null,
            photos: gPlace.photos ? gPlace.photos.map((p) => p.photo_reference) : [],
          });
        }
      }

      logger.info(`Synced ${googlePlaces.length} places from Google Places`);
    } catch (error) {
      logger.error('Sync places from Google error:', error);
    }
  }

  /**
   * Filter places by activity mode
   */
  filterByActivityMode(places, activityMode, userPreferences) {
    if (!activityMode) return places;

    const activityFilters = {
      study: (place) => {
        return (
          place.studyFriendlinessScore >= 3 &&
          place.hasWifi &&
          place.currentNoiseLevel !== 'very_loud'
        );
      },
      work: (place) => {
        return place.hasWifi && place.currentNoiseLevel !== 'very_loud';
      },
      date: (place) => {
        return (
          place.dateVibeScore >= 3.5 &&
          place.atmosphereScore >= 4 &&
          place.currentNoiseLevel !== 'very_loud'
        );
      },
      chill: (place) => {
        return place.atmosphereScore >= 3.5;
      },
      food: (place) => {
        return place.category === 'restaurant' || place.category === 'cafe';
      },
      nightlife: (place) => {
        return place.category === 'bar' || place.category === 'night_club';
      },
      culture: (place) => {
        return (
          place.category === 'museum' ||
          place.category === 'art_gallery' ||
          place.category === 'theater'
        );
      },
    };

    const filter = activityFilters[activityMode];
    return filter ? places.filter(filter) : places;
  }

  /**
   * Score and rank places based on multiple factors
   */
  async scorePlaces(places, userPreferences, activityMode, mood, budget, weather) {
    const scoredPlaces = places.map((place) => {
      let score = 0;

      // Base score from ratings (0-30 points)
      score += (place.averageRating / 5) * 30;

      // Activity mode score (0-25 points)
      if (activityMode === 'study') {
        score += (place.studyFriendlinessScore / 5) * 25;
      } else if (activityMode === 'date') {
        score += (place.dateVibeScore / 5) * 25;
      } else {
        score += (place.atmosphereScore / 5) * 25;
      }

      // Budget match (0-15 points)
      const budgetMap = { low: 1, medium: 2, high: 3, luxury: 4 };
      const userBudget = budgetMap[budget || userPreferences?.budget || 'medium'];
      const priceDiff = Math.abs((place.priceLevel || 2) - userBudget);
      score += (4 - priceDiff) * 3.75;

      // Weather compatibility (0-10 points)
      if (weather) {
        const weatherType = weatherService.getRecommendationType(weather);
        if (weatherType === 'indoor' && !place.hasOutdoorSeating) {
          score += 10;
        } else if (weatherType === 'outdoor' && place.hasOutdoorSeating) {
          score += 10;
        } else {
          score += 5;
        }
      }

      // Crowd level preference (0-10 points)
      if (userPreferences?.personality === 'introvert') {
        if (place.currentCrowdLevel === 'low') score += 10;
        else if (place.currentCrowdLevel === 'medium') score += 5;
      } else if (userPreferences?.personality === 'extrovert') {
        if (place.currentCrowdLevel === 'high') score += 10;
        else if (place.currentCrowdLevel === 'medium') score += 5;
      } else {
        score += 7;
      }

      // Popularity/trending (0-10 points)
      const popularityScore = Math.min((place.viewCount / 1000) * 10, 10);
      score += popularityScore;

      return {
        place,
        score: Math.round(score * 10) / 10,
      };
    });

    // Sort by score
    return scoredPlaces.sort((a, b) => b.score - a.score);
  }

  /**
   * Generate AI explanation for why a place was recommended
   */
  async generateExplanation(place, activityMode, mood, weather, userPreferences) {
    try {
      const prompt = `Generate a brief, engaging explanation (2-3 sentences) for why this place is recommended:

Place: ${place.place.name}
Activity: ${activityMode || 'general hangout'}
User Mood: ${mood || 'relaxed'}
Weather: ${weather?.description || 'pleasant'}
Rating: ${place.place.averageRating}/5 stars
Atmosphere: ${place.place.atmosphereScore}/5
Crowd Level: ${place.place.currentCrowdLevel}
Noise Level: ${place.place.currentNoiseLevel}

Write in a friendly, conversational tone. Focus on what makes this place perfect for the user right now.`;

      const completion = await openai.chat.completions.create({
        model: process.env.AI_MODEL || 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content:
              'You are a friendly city guide AI helping users discover perfect places. Be concise, enthusiastic, and personalized.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: parseFloat(process.env.AI_TEMPERATURE) || 0.7,
        max_tokens: parseInt(process.env.AI_MAX_TOKENS) || 150,
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      logger.error('Generate explanation error:', error);
      return `${place.place.name} is a great choice with a ${place.place.averageRating}/5 rating. It's currently ${place.place.currentCrowdLevel} crowd level and perfect for ${activityMode || 'hanging out'}.`;
    }
  }

  /**
   * Calculate estimated travel time
   */
  calculateTravelTime(fromLat, fromLon, place) {
    // Calculate distance using Haversine formula
    const R = 6371; // Earth radius in km
    const dLat = this.toRad(place.latitude - fromLat);
    const dLon = this.toRad(place.longitude - fromLon);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(fromLat)) *
        Math.cos(this.toRad(place.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    // Assume walking speed of 5 km/h
    const walkingTime = Math.round((distance / 5) * 60); // in minutes

    return {
      distance: Math.round(distance * 100) / 100,
      walkingTime,
      drivingTime: Math.round(walkingTime / 4), // Rough estimate
    };
  }

  toRad(degrees) {
    return (degrees * Math.PI) / 180;
  }
}

module.exports = new RecommendationService();
