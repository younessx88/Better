const recommendationService = require('../services/recommendation.service');
const logger = require('../config/logger');
const { Place } = require('../models');

// @desc    Get AI-powered recommendations
// @route   POST /api/v1/recommendations
// @access  Private
exports.getRecommendations = async (req, res) => {
  try {
    const {
      latitude,
      longitude,
      activityMode,
      mood,
      budget,
      radius,
      limit,
    } = req.body;

    // Validation
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required',
      });
    }

    const recommendations = await recommendationService.getRecommendations(
      req.user.id,
      {
        latitude,
        longitude,
        activityMode,
        mood,
        budget,
        radius,
        limit,
      }
    );

    res.status(200).json({
      success: true,
      data: recommendations,
    });
  } catch (error) {
    logger.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting recommendations',
      error: error.message,
    });
  }
};

// @desc    Get trending places
// @route   GET /api/v1/recommendations/trending
// @access  Public/Private
exports.getTrendingPlaces = async (req, res) => {
  try {
    const { city, limit = 10 } = req.query;

    const whereClause = { isActive: true };
    if (city) {
      whereClause.city = city;
    }

    const trendingPlaces = await Place.findAll({
      where: whereClause,
      order: [
        ['viewCount', 'DESC'],
        ['shareCount', 'DESC'],
        ['bookmarkCount', 'DESC'],
      ],
      limit: parseInt(limit),
    });

    res.status(200).json({
      success: true,
      data: trendingPlaces,
    });
  } catch (error) {
    logger.error('Get trending places error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting trending places',
      error: error.message,
    });
  }
};

// @desc    Get nearby places
// @route   GET /api/v1/recommendations/nearby
// @access  Public/Private
exports.getNearbyPlaces = async (req, res) => {
  try {
    const { latitude, longitude, radius = 5000 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required',
      });
    }

    const places = await recommendationService.getNearbyPlaces(
      parseFloat(latitude),
      parseFloat(longitude),
      parseInt(radius)
    );

    res.status(200).json({
      success: true,
      data: places,
    });
  } catch (error) {
    logger.error('Get nearby places error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting nearby places',
      error: error.message,
    });
  }
};

// @desc    Submit recommendation feedback
// @route   POST /api/v1/recommendations/feedback
// @access  Private
exports.submitFeedback = async (req, res) => {
  try {
    const { placeId, wasHelpful, feedback } = req.body;

    // TODO: Store feedback in database for ML improvement

    logger.info(`Recommendation feedback: Place ${placeId}, Helpful: ${wasHelpful}`);

    res.status(200).json({
      success: true,
      message: 'Thank you for your feedback!',
    });
  } catch (error) {
    logger.error('Submit feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting feedback',
      error: error.message,
    });
  }
};
