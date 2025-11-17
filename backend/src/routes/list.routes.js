const express = require('express');
const router = express.Router();
const listController = require('../controllers/list.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

// @route   GET /api/v1/lists
// @desc    Get all lists (user + system)
// @access  Public/Private
router.get('/', optionalAuth, listController.getLists);

// @route   GET /api/v1/lists/:id
// @desc    Get list by ID
// @access  Public/Private
router.get('/:id', optionalAuth, listController.getListById);

// @route   POST /api/v1/lists
// @desc    Create a new list
// @access  Private
router.post('/', protect, listController.createList);

// @route   PUT /api/v1/lists/:id
// @desc    Update list
// @access  Private
router.put('/:id', protect, listController.updateList);

// @route   DELETE /api/v1/lists/:id
// @desc    Delete list
// @access  Private
router.delete('/:id', protect, listController.deleteList);

// @route   POST /api/v1/lists/:id/places/:placeId
// @desc    Add place to list
// @access  Private
router.post('/:id/places/:placeId', protect, listController.addPlaceToList);

// @route   DELETE /api/v1/lists/:id/places/:placeId
// @desc    Remove place from list
// @access  Private
router.delete('/:id/places/:placeId', protect, listController.removePlaceFromList);

module.exports = router;
