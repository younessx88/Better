const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { protect } = require('../middleware/auth.middleware');

// @route   POST /api/v1/reviews
// @desc    Create a review
// @access  Private
router.post('/', protect, reviewController.createReview);

// @route   GET /api/v1/reviews/:id
// @desc    Get review by ID
// @access  Public
router.get('/:id', reviewController.getReviewById);

// @route   PUT /api/v1/reviews/:id
// @desc    Update review
// @access  Private
router.put('/:id', protect, reviewController.updateReview);

// @route   DELETE /api/v1/reviews/:id
// @desc    Delete review
// @access  Private
router.delete('/:id', protect, reviewController.deleteReview);

// @route   POST /api/v1/reviews/:id/helpful
// @desc    Mark review as helpful
// @access  Private
router.post('/:id/helpful', protect, reviewController.markHelpful);

module.exports = router;
