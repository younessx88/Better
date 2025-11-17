const express = require('express');
const router = express.Router();
const placeController = require('../controllers/place.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

// @route   GET /api/v1/places
// @desc    Get all places with filters
// @access  Public
router.get('/', optionalAuth, placeController.getPlaces);

// @route   GET /api/v1/places/:id
// @desc    Get place by ID
// @access  Public
router.get('/:id', optionalAuth, placeController.getPlaceById);

// @route   GET /api/v1/places/:id/reviews
// @desc    Get reviews for a place
// @access  Public
router.get('/:id/reviews', placeController.getPlaceReviews);

// @route   GET /api/v1/places/:id/crowd
// @desc    Get real-time crowd data
// @access  Public/Premium
router.get('/:id/crowd', optionalAuth, placeController.getCrowdData);

// @route   POST /api/v1/places/search
// @desc    Search places
// @access  Public
router.post('/search', optionalAuth, placeController.searchPlaces);

module.exports = router;
