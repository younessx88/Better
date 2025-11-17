const axios = require('axios');
const logger = require('../config/logger');
const { cache } = require('../config/redis');

const YELP_API_KEY = process.env.YELP_API_KEY;
const YELP_BASE_URL = 'https://api.yelp.com/v3';

class YelpService {
  /**
   * Search for businesses
   */
  async searchBusinesses(latitude, longitude, term = '', categories = '', radius = 5000, limit = 20) {
    try {
      const cacheKey = `yelp:search:${latitude}:${longitude}:${term}:${categories}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        logger.info('Returning cached Yelp data');
        return cached;
      }

      const response = await axios.get(`${YELP_BASE_URL}/businesses/search`, {
        headers: {
          Authorization: `Bearer ${YELP_API_KEY}`,
        },
        params: {
          latitude,
          longitude,
          term,
          categories,
          radius,
          limit,
        },
      });

      const businesses = response.data.businesses;
      await cache.set(cacheKey, businesses, 3600); // Cache for 1 hour
      return businesses;
    } catch (error) {
      logger.error('Yelp searchBusinesses error:', error.message);
      throw error;
    }
  }

  /**
   * Get business details by Yelp ID
   */
  async getBusinessDetails(yelpId) {
    try {
      const cacheKey = `yelp:business:${yelpId}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        return cached;
      }

      const response = await axios.get(`${YELP_BASE_URL}/businesses/${yelpId}`, {
        headers: {
          Authorization: `Bearer ${YELP_API_KEY}`,
        },
      });

      const business = response.data;
      await cache.set(cacheKey, business, 3600);
      return business;
    } catch (error) {
      logger.error('Yelp getBusinessDetails error:', error.message);
      throw error;
    }
  }

  /**
   * Get business reviews
   */
  async getBusinessReviews(yelpId) {
    try {
      const cacheKey = `yelp:reviews:${yelpId}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        return cached;
      }

      const response = await axios.get(`${YELP_BASE_URL}/businesses/${yelpId}/reviews`, {
        headers: {
          Authorization: `Bearer ${YELP_API_KEY}`,
        },
      });

      const reviews = response.data.reviews;
      await cache.set(cacheKey, reviews, 1800); // Cache for 30 minutes
      return reviews;
    } catch (error) {
      logger.error('Yelp getBusinessReviews error:', error.message);
      throw error;
    }
  }

  /**
   * Match Yelp business with our place data
   */
  async matchBusiness(name, address, city) {
    try {
      const response = await axios.get(`${YELP_BASE_URL}/businesses/matches`, {
        headers: {
          Authorization: `Bearer ${YELP_API_KEY}`,
        },
        params: {
          name,
          address1: address,
          city,
          country: 'US',
          match_threshold: 'default',
        },
      });

      return response.data.businesses && response.data.businesses.length > 0
        ? response.data.businesses[0]
        : null;
    } catch (error) {
      logger.error('Yelp matchBusiness error:', error.message);
      return null;
    }
  }
}

module.exports = new YelpService();
