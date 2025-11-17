const { Review, Place } = require('../models');
const logger = require('../config/logger');

// @desc    Create a review
// @route   POST /api/v1/reviews
// @access  Private
exports.createReview = async (req, res) => {
  try {
    const {
      placeId,
      rating,
      title,
      content,
      tags,
      cleanlinessRating,
      foodQualityRating,
      serviceRating,
      atmosphereRating,
      valueRating,
      visitDate,
      visitedFor,
      crowdLevel,
      noiseLevel,
      isAnonymous,
    } = req.body;

    // Validation
    if (!placeId || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Place ID and rating are required',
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

    // Create review
    const review = await Review.create({
      userId: req.user.id,
      placeId,
      rating,
      title,
      content,
      tags,
      cleanlinessRating,
      foodQualityRating,
      serviceRating,
      atmosphereRating,
      valueRating,
      visitDate,
      visitedFor,
      crowdLevel,
      noiseLevel,
      isAnonymous: isAnonymous || false,
    });

    // Update place ratings
    await this.updatePlaceRatings(placeId);

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review,
    });
  } catch (error) {
    logger.error('Create review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating review',
      error: error.message,
    });
  }
};

// Helper function to update place ratings
exports.updatePlaceRatings = async (placeId) => {
  try {
    const reviews = await Review.findAll({
      where: { placeId, isActive: true },
    });

    if (reviews.length === 0) return;

    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRating / reviews.length;

    const cleanlinessScore =
      reviews
        .filter((r) => r.cleanlinessRating)
        .reduce((sum, r) => sum + r.cleanlinessRating, 0) /
      reviews.filter((r) => r.cleanlinessRating).length || 0;

    const foodQualityScore =
      reviews
        .filter((r) => r.foodQualityRating)
        .reduce((sum, r) => sum + r.foodQualityRating, 0) /
      reviews.filter((r) => r.foodQualityRating).length || 0;

    const serviceScore =
      reviews
        .filter((r) => r.serviceRating)
        .reduce((sum, r) => sum + r.serviceRating, 0) /
      reviews.filter((r) => r.serviceRating).length || 0;

    const atmosphereScore =
      reviews
        .filter((r) => r.atmosphereRating)
        .reduce((sum, r) => sum + r.atmosphereRating, 0) /
      reviews.filter((r) => r.atmosphereRating).length || 0;

    await Place.update(
      {
        averageRating,
        totalReviews: reviews.length,
        cleanlinessScore,
        foodQualityScore,
        serviceScore,
        atmosphereScore,
      },
      { where: { id: placeId } }
    );
  } catch (error) {
    logger.error('Update place ratings error:', error);
  }
};

// @desc    Get review by ID
// @route   GET /api/v1/reviews/:id
// @access  Public
exports.getReviewById = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findByPk(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    res.status(200).json({
      success: true,
      data: review,
    });
  } catch (error) {
    logger.error('Get review by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching review',
      error: error.message,
    });
  }
};

// @desc    Update review
// @route   PUT /api/v1/reviews/:id
// @access  Private
exports.updateReview = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findByPk(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    // Check ownership
    if (review.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review',
      });
    }

    // Update review
    await review.update(req.body);

    // Update place ratings
    await this.updatePlaceRatings(review.placeId);

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: review,
    });
  } catch (error) {
    logger.error('Update review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating review',
      error: error.message,
    });
  }
};

// @desc    Delete review
// @route   DELETE /api/v1/reviews/:id
// @access  Private
exports.deleteReview = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findByPk(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    // Check ownership
    if (review.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review',
      });
    }

    const placeId = review.placeId;

    await review.destroy();

    // Update place ratings
    await this.updatePlaceRatings(placeId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    logger.error('Delete review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting review',
      error: error.message,
    });
  }
};

// @desc    Mark review as helpful
// @route   POST /api/v1/reviews/:id/helpful
// @access  Private
exports.markHelpful = async (req, res) => {
  try {
    const { id } = req.params;

    const review = await Review.findByPk(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    review.helpfulCount += 1;
    await review.save();

    res.status(200).json({
      success: true,
      message: 'Thank you for your feedback!',
    });
  } catch (error) {
    logger.error('Mark helpful error:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking review as helpful',
      error: error.message,
    });
  }
};
