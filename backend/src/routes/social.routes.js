const express = require('express');
const router = express.Router();
const socialController = require('../controllers/social.controller');
const { protect } = require('../middleware/auth.middleware');

// @route   GET /api/v1/social/friends
// @desc    Get user's friends
// @access  Private
router.get('/friends', protect, socialController.getFriends);

// @route   POST /api/v1/social/friends/:userId
// @desc    Send friend request
// @access  Private
router.post('/friends/:userId', protect, socialController.sendFriendRequest);

// @route   PUT /api/v1/social/friends/:userId/accept
// @desc    Accept friend request
// @access  Private
router.put('/friends/:userId/accept', protect, socialController.acceptFriendRequest);

// @route   DELETE /api/v1/social/friends/:userId
// @desc    Remove friend
// @access  Private
router.delete('/friends/:userId', protect, socialController.removeFriend);

// @route   GET /api/v1/social/feed
// @desc    Get friends' activity feed
// @access  Private
router.get('/feed', protect, socialController.getActivityFeed);

// @route   GET /api/v1/social/friends/recommendations/:placeId
// @desc    Get friends' opinions on a place
// @access  Private
router.get('/friends/recommendations/:placeId', protect, socialController.getFriendsRecommendations);

// @route   GET /api/v1/social/search
// @desc    Search for users
// @access  Private
router.get('/search', protect, socialController.searchUsers);

module.exports = router;
