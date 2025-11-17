const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendation.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

// @route   POST /api/v1/recommendations
// @desc    Get AI-powered recommendations
// @access  Private
router.post('/', protect, recommendationController.getRecommendations);

// @route   GET /api/v1/recommendations/trending
// @desc    Get trending places
// @access  Public/Private
router.get('/trending', optionalAuth, recommendationController.getTrendingPlaces);

// @route   GET /api/v1/recommendations/nearby
// @desc    Get nearby places
// @access  Public/Private
router.get('/nearby', optionalAuth, recommendationController.getNearbyPlaces);

// @route   POST /api/v1/recommendations/feedback
// @desc    Submit recommendation feedback
// @access  Private
router.post('/feedback', protect, recommendationController.submitFeedback);

module.exports = router;
