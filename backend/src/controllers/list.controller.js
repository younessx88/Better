const { List, Place } = require('../models');
const logger = require('../config/logger');
const { Op } = require('sequelize');

// @desc    Get all lists (user + system)
// @route   GET /api/v1/lists
// @access  Public/Private
exports.getLists = async (req, res) => {
  try {
    const { type, city, limit = 20 } = req.query;

    const whereClause = { isActive: true };

    if (type) whereClause.type = type;
    if (city) whereClause.city = city;

    // If user is authenticated, show their lists too
    if (req.user) {
      whereClause[Op.or] = [
        { isPublic: true },
        { userId: req.user.id },
      ];
    } else {
      whereClause.isPublic = true;
    }

    const lists = await List.findAll({
      where: whereClause,
      limit: parseInt(limit),
      order: [['viewCount', 'DESC']],
    });

    res.status(200).json({
      success: true,
      data: lists,
    });
  } catch (error) {
    logger.error('Get lists error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching lists',
      error: error.message,
    });
  }
};

// @desc    Get list by ID
// @route   GET /api/v1/lists/:id
// @access  Public/Private
exports.getListById = async (req, res) => {
  try {
    const { id } = req.params;

    const list = await List.findByPk(id);

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'List not found',
      });
    }

    // Check privacy
    if (!list.isPublic && (!req.user || list.userId !== req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'This list is private',
      });
    }

    // Get places in this list
    const places = await Place.findAll({
      where: {
        id: list.placeIds,
      },
    });

    // Increment view count
    list.viewCount += 1;
    await list.save();

    res.status(200).json({
      success: true,
      data: {
        ...list.toJSON(),
        places,
      },
    });
  } catch (error) {
    logger.error('Get list by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching list',
      error: error.message,
    });
  }
};

// @desc    Create a new list
// @route   POST /api/v1/lists
// @access  Private
exports.createList = async (req, res) => {
  try {
    const { name, description, category, city, isPublic } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'List name is required',
      });
    }

    const list = await List.create({
      userId: req.user.id,
      name,
      description,
      type: 'user',
      category,
      city,
      isPublic: isPublic || false,
    });

    res.status(201).json({
      success: true,
      message: 'List created successfully',
      data: list,
    });
  } catch (error) {
    logger.error('Create list error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating list',
      error: error.message,
    });
  }
};

// @desc    Update list
// @route   PUT /api/v1/lists/:id
// @access  Private
exports.updateList = async (req, res) => {
  try {
    const { id } = req.params;

    const list = await List.findByPk(id);

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'List not found',
      });
    }

    // Check ownership
    if (list.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this list',
      });
    }

    await list.update(req.body);

    res.status(200).json({
      success: true,
      message: 'List updated successfully',
      data: list,
    });
  } catch (error) {
    logger.error('Update list error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating list',
      error: error.message,
    });
  }
};

// @desc    Delete list
// @route   DELETE /api/v1/lists/:id
// @access  Private
exports.deleteList = async (req, res) => {
  try {
    const { id } = req.params;

    const list = await List.findByPk(id);

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'List not found',
      });
    }

    // Check ownership
    if (list.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this list',
      });
    }

    await list.destroy();

    res.status(200).json({
      success: true,
      message: 'List deleted successfully',
    });
  } catch (error) {
    logger.error('Delete list error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting list',
      error: error.message,
    });
  }
};

// @desc    Add place to list
// @route   POST /api/v1/lists/:id/places/:placeId
// @access  Private
exports.addPlaceToList = async (req, res) => {
  try {
    const { id, placeId } = req.params;

    const list = await List.findByPk(id);

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'List not found',
      });
    }

    // Check ownership
    if (list.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to modify this list',
      });
    }

    // Check if place exists
    const place = await Place.findByPk(placeId);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found',
      });
    }

    // Add place to list if not already there
    if (!list.placeIds.includes(placeId)) {
      list.placeIds = [...list.placeIds, placeId];
      list.lastUpdated = new Date();
      await list.save();
    }

    res.status(200).json({
      success: true,
      message: 'Place added to list',
      data: list,
    });
  } catch (error) {
    logger.error('Add place to list error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding place to list',
      error: error.message,
    });
  }
};

// @desc    Remove place from list
// @route   DELETE /api/v1/lists/:id/places/:placeId
// @access  Private
exports.removePlaceFromList = async (req, res) => {
  try {
    const { id, placeId } = req.params;

    const list = await List.findByPk(id);

    if (!list) {
      return res.status(404).json({
        success: false,
        message: 'List not found',
      });
    }

    // Check ownership
    if (list.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to modify this list',
      });
    }

    // Remove place from list
    list.placeIds = list.placeIds.filter((pid) => pid !== placeId);
    list.lastUpdated = new Date();
    await list.save();

    res.status(200).json({
      success: true,
      message: 'Place removed from list',
      data: list,
    });
  } catch (error) {
    logger.error('Remove place from list error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing place from list',
      error: error.message,
    });
  }
};
