const { Place, Review } = require('../models');
const logger = require('../config/logger');
const { Op } = require('sequelize');

// @desc    Get all places with filters
// @route   GET /api/v1/places
// @access  Public
exports.getPlaces = async (req, res) => {
  try {
    const { category, city, minRating, limit = 20, offset = 0 } = req.query;

    const whereClause = { isActive: true };

    if (category) whereClause.category = category;
    if (city) whereClause.city = city;
    if (minRating) whereClause.averageRating = { [Op.gte]: parseFloat(minRating) };

    const places = await Place.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['averageRating', 'DESC']],
    });

    res.status(200).json({
      success: true,
      data: places.rows,
      total: places.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
  } catch (error) {
    logger.error('Get places error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching places',
      error: error.message,
    });
  }
};

// @desc    Get place by ID
// @route   GET /api/v1/places/:id
// @access  Public
exports.getPlaceById = async (req, res) => {
  try {
    const { id } = req.params;

    const place = await Place.findByPk(id, {
      include: [
        {
          model: Review,
          as: 'reviews',
          limit: 10,
          order: [['createdAt', 'DESC']],
        },
      ],
    });

    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found',
      });
    }

    // Increment view count
    place.viewCount += 1;
    await place.save();

    res.status(200).json({
      success: true,
      data: place,
    });
  } catch (error) {
    logger.error('Get place by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching place',
      error: error.message,
    });
  }
};

// @desc    Get reviews for a place
// @route   GET /api/v1/places/:id/reviews
// @access  Public
exports.getPlaceReviews = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 20, offset = 0 } = req.query;

    const reviews = await Review.findAndCountAll({
      where: { placeId: id, isActive: true },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      data: reviews.rows,
      total: reviews.count,
    });
  } catch (error) {
    logger.error('Get place reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews',
      error: error.message,
    });
  }
};

// @desc    Get real-time crowd data
// @route   GET /api/v1/places/:id/crowd
// @access  Public/Premium
exports.getCrowdData = async (req, res) => {
  try {
    const { id } = req.params;

    const place = await Place.findByPk(id);

    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        crowdLevel: place.currentCrowdLevel,
        noiseLevel: place.currentNoiseLevel,
        lastUpdated: place.lastCrowdUpdate,
      },
    });
  } catch (error) {
    logger.error('Get crowd data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching crowd data',
      error: error.message,
    });
  }
};

// @desc    Search places
// @route   POST /api/v1/places/search
// @access  Public
exports.searchPlaces = async (req, res) => {
  try {
    const { query, latitude, longitude, radius } = req.body;

    const places = await Place.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.iLike]: `%${query}%` } },
          { description: { [Op.iLike]: `%${query}%` } },
        ],
        isActive: true,
      },
      limit: 20,
    });

    res.status(200).json({
      success: true,
      data: places,
    });
  } catch (error) {
    logger.error('Search places error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching places',
      error: error.message,
    });
  }
};
