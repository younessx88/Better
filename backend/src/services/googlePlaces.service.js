const axios = require('axios');
const logger = require('../config/logger');
const { cache } = require('../config/redis');

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const GOOGLE_PLACES_BASE_URL = 'https://maps.googleapis.com/maps/api/place';

class GooglePlacesService {
  /**
   * Search for nearby places
   */
  async searchNearby(latitude, longitude, radius = 5000, type = null) {
    try {
      const cacheKey = `google:nearby:${latitude}:${longitude}:${radius}:${type}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        logger.info('Returning cached Google Places data');
        return cached;
      }

      const params = {
        location: `${latitude},${longitude}`,
        radius,
        key: GOOGLE_PLACES_API_KEY,
      };

      if (type) {
        params.type = type;
      }

      const response = await axios.get(`${GOOGLE_PLACES_BASE_URL}/nearbysearch/json`, {
        params,
      });

      if (response.data.status === 'OK') {
        const places = response.data.results;
        await cache.set(cacheKey, places, 3600); // Cache for 1 hour
        return places;
      }

      logger.error('Google Places API error:', response.data.status);
      return [];
    } catch (error) {
      logger.error('Google Places searchNearby error:', error.message);
      throw error;
    }
  }

  /**
   * Get place details by Google Place ID
   */
  async getPlaceDetails(placeId) {
    try {
      const cacheKey = `google:details:${placeId}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        return cached;
      }

      const response = await axios.get(`${GOOGLE_PLACES_BASE_URL}/details/json`, {
        params: {
          place_id: placeId,
          fields: 'name,rating,formatted_address,formatted_phone_number,opening_hours,price_level,photos,reviews,website,geometry,types,user_ratings_total',
          key: GOOGLE_PLACES_API_KEY,
        },
      });

      if (response.data.status === 'OK') {
        const place = response.data.result;
        await cache.set(cacheKey, place, 3600); // Cache for 1 hour
        return place;
      }

      logger.error('Google Places API error:', response.data.status);
      return null;
    } catch (error) {
      logger.error('Google Places getPlaceDetails error:', error.message);
      throw error;
    }
  }

  /**
   * Text search for places
   */
  async textSearch(query, location = null) {
    try {
      const params = {
        query,
        key: GOOGLE_PLACES_API_KEY,
      };

      if (location) {
        params.location = `${location.latitude},${location.longitude}`;
        params.radius = 5000;
      }

      const response = await axios.get(`${GOOGLE_PLACES_BASE_URL}/textsearch/json`, {
        params,
      });

      if (response.data.status === 'OK') {
        return response.data.results;
      }

      logger.error('Google Places API error:', response.data.status);
      return [];
    } catch (error) {
      logger.error('Google Places textSearch error:', error.message);
      throw error;
    }
  }

  /**
   * Get popular times data (crowd level)
   */
  async getPopularTimes(placeId) {
    try {
      // Note: Google doesn't provide direct API for popular times
      // This would require using third-party services or web scraping
      // For now, return placeholder data

      const hour = new Date().getHours();
      let crowdLevel = 'low';

      // Simple heuristic based on time of day
      if (hour >= 11 && hour <= 14) {
        crowdLevel = 'high'; // Lunch time
      } else if (hour >= 18 && hour <= 21) {
        crowdLevel = 'high'; // Dinner time
      } else if (hour >= 7 && hour <= 10) {
        crowdLevel = 'medium'; // Breakfast/morning
      }

      return {
        currentCrowdLevel: crowdLevel,
        lastUpdated: new Date(),
      };
    } catch (error) {
      logger.error('Get popular times error:', error.message);
      return {
        currentCrowdLevel: 'low',
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Get photo URL from photo reference
   */
  getPhotoUrl(photoReference, maxWidth = 400) {
    return `${GOOGLE_PLACES_BASE_URL}/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${GOOGLE_PLACES_API_KEY}`;
  }
}

module.exports = new GooglePlacesService();
