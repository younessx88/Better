const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');

// @route   GET /api/v1/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', protect, userController.getProfile);

// @route   PUT /api/v1/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, userController.updateProfile);

// @route   GET /api/v1/users/preferences
// @desc    Get user preferences
// @access  Private
router.get('/preferences', protect, userController.getPreferences);

// @route   PUT /api/v1/users/preferences
// @desc    Update user preferences
// @access  Private
router.put('/preferences', protect, userController.updatePreferences);

// @route   GET /api/v1/users/bookmarks
// @desc    Get user bookmarked places
// @access  Private
router.get('/bookmarks', protect, userController.getBookmarks);

// @route   POST /api/v1/users/bookmarks/:placeId
// @desc    Bookmark a place
// @access  Private
router.post('/bookmarks/:placeId', protect, userController.addBookmark);

// @route   DELETE /api/v1/users/bookmarks/:placeId
// @desc    Remove bookmark
// @access  Private
router.delete('/bookmarks/:placeId', protect, userController.removeBookmark);

module.exports = router;
